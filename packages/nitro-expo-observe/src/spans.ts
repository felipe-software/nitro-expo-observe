import { sanitizeAttributes } from './attributes'
import { writeRecord } from './journal'
import { maxTextLength } from './logs'
import { validName } from './names'
import { encodeAttributes, nanoseconds, type OtlpAttribute } from './otlp'
import type { ObserveAttributes, RecordSpanOptions, Span, SpanEndOptions, SpanEventOptions, StartSpanOptions } from './types'
import { attempt, warn } from './warn'

const maxEvents = 32
const spanKind = { internal: 1, client: 3 }
const statusCode = { ok: 1, error: 2 }
const invalidTraceId = '0'.repeat(32)
const invalidSpanId = '0'.repeat(16)

interface SpanRecordInput {
  name: string
  kind: keyof typeof spanKind
  traceId?: string
  spanId?: string
  parentSpanId?: string
  startTime: number
  endTime: number
  attributes: object
  events?: { timeUnixNano: number; name: string; attributes: OtlpAttribute[] }[]
  droppedEventsCount?: number
  status?: SpanEndOptions['status']
  message?: string | null
}

export function writeSpan(input: SpanRecordInput): void {
  const { name, kind, traceId, spanId, parentSpanId, startTime, endTime, attributes, status, message } = input
  writeRecord('traces', name, {
    traceId: traceId ?? randomHex(32),
    spanId: spanId ?? randomHex(16),
    ...(parentSpanId && { parentSpanId }),
    name,
    kind: spanKind[kind],
    startTimeUnixNano: nanoseconds(startTime),
    endTimeUnixNano: nanoseconds(Math.max(startTime, endTime)),
    attributes: encodeAttributes(attributes),
    events: input.events ?? [],
    droppedEventsCount: input.droppedEventsCount ?? 0,
    ...(status && {
      status: {
        code: statusCode[status],
        ...(status === 'error' && message && { message: message.slice(0, maxTextLength) }),
      },
    }),
  })
}

class RecordingSpan implements Span {
  readonly traceId: string
  readonly spanId: string
  private readonly parentSpanId?: string
  private readonly startTime: number
  private readonly events: NonNullable<SpanRecordInput['events']> = []
  private attributes: ObserveAttributes
  private droppedEventsCount = 0
  private hasEnded = false

  constructor(
    private readonly name: string | undefined,
    { parent, attributes, startTime }: StartSpanOptions,
  ) {
    const recordedParent = parent && parent.traceId !== invalidTraceId ? parent : undefined
    this.traceId = name ? (recordedParent?.traceId ?? randomHex(32)) : invalidTraceId
    this.spanId = name ? randomHex(16) : invalidSpanId
    this.parentSpanId = recordedParent?.spanId
    this.startTime = timeOrNow(startTime, 'startTime')
    this.attributes = sanitizeAttributes(attributes, 'startSpan').values
  }

  setAttributes(attributes: ObserveAttributes): void {
    if (this.hasEnded) return
    attempt('span.setAttributes', () => {
      this.attributes = { ...this.attributes, ...sanitizeAttributes(attributes, 'setAttributes').values }
    })
  }

  addEvent(name: string, options?: SpanEventOptions): void {
    if (this.hasEnded) return
    attempt('span.addEvent', () => {
      const eventName = validName(name, 'addEvent')
      if (!eventName) return
      if (this.events.length >= maxEvents) {
        this.droppedEventsCount += 1
        return
      }
      this.events.push({
        timeUnixNano: nanoseconds(timeOrNow(options?.time, 'time')),
        name: eventName,
        attributes: encodeAttributes(sanitizeAttributes(options?.attributes, 'addEvent').values),
      })
    })
  }

  end(options?: SpanEndOptions): void {
    if (this.hasEnded) {
      warn(`The span "${this.name}" has already ended.`)
      return
    }
    this.hasEnded = true
    const { name } = this
    if (!name) return
    attempt('span.end', () => {
      writeSpan({
        name,
        kind: 'internal',
        traceId: this.traceId,
        spanId: this.spanId,
        parentSpanId: this.parentSpanId,
        startTime: this.startTime,
        endTime: timeOrNow(options?.endTime, 'endTime'),
        attributes: this.attributes,
        events: this.events,
        droppedEventsCount: this.droppedEventsCount,
        status: options?.status,
        message: options?.message,
      })
    })
  }
}

export function startSpan(name: string, options?: StartSpanOptions): Span {
  return new RecordingSpan(validName(name, 'startSpan'), options ?? {})
}

export async function withSpan<T>(
  name: string,
  callback: (span: Span) => T | Promise<T>,
  options?: StartSpanOptions,
): Promise<T> {
  const span = startSpan(name, options)
  try {
    const result = await callback(span)
    span.end()
    return result
  } catch (error) {
    span.end({ status: 'error', message: error instanceof Error ? error.message : String(error) })
    throw error
  }
}

export function recordSpan(name: string, options: RecordSpanOptions): void {
  const { startTime, endTime, ...spanOptions } = options
  if (!isEpochTime(startTime) || !isEpochTime(endTime) || endTime < startTime) {
    warn(`\`recordSpan\` dropped "${name}": \`startTime\` and \`endTime\` must be Unix times in milliseconds, in order.`)
    return
  }
  startSpan(name, { ...spanOptions, startTime }).end({ endTime })
}

function randomHex(length: number): string {
  return Array.from({ length }, () => Math.floor(Math.random() * 16).toString(16)).join('')
}

function isEpochTime(time: unknown): time is number {
  return typeof time === 'number' && time > 1e11 && time < 1e14
}

function timeOrNow(time: number | null | undefined, field: string): number {
  if (time == null) return Date.now()
  if (isEpochTime(time)) return time
  warn(`\`${field}\` must be a Unix time in milliseconds. The current time is used instead.`)
  return Date.now()
}
