import { mergeAttributes, sanitizeAttributes, withGlobalAttributes } from './attributes'
import { writeRecord } from './journal'
import { encodeAttributes, nanoseconds, type OtlpAttribute } from './otlp'
import type { LogSeverity, ObserveAttributes } from './types'

export const maxTextLength = 4096

const severityNumbers: Record<LogSeverity, number> = { trace: 1, debug: 5, info: 9, warn: 13, error: 17, fatal: 21 }

interface LogInput {
  name: string
  severity: LogSeverity
  body?: string | null
  sdkAttributes: object
  attributes?: ObserveAttributes | null
  reservedKeys?: string[]
}

interface LogRecordInput {
  name: string
  severity: LogSeverity
  time: number
  body?: string | null
  attributes: OtlpAttribute[]
  droppedCount?: number
}

export function writeLog({ name, severity, body, sdkAttributes, attributes, reservedKeys }: LogInput): void {
  const { values, droppedCount } = sanitizeAttributes(attributes, name, reservedKeys)
  const merged = mergeAttributes(sdkAttributes, withGlobalAttributes(values))
  const record = createLogRecord({
    name,
    severity,
    time: Date.now(),
    body,
    attributes: merged.attributes,
    droppedCount: droppedCount + merged.overflow,
  })
  writeRecord('logs', name, record)
}

export function createLogRecord({ name, severity, time, body, attributes, droppedCount }: LogRecordInput) {
  return {
    timeUnixNano: nanoseconds(time),
    observedTimeUnixNano: nanoseconds(time),
    severityNumber: severityNumbers[severity],
    severityText: severity.toUpperCase(),
    body: { stringValue: body ?? '' },
    attributes: [...encodeAttributes({ 'event.name': name }), ...attributes],
    ...(droppedCount && { droppedAttributesCount: droppedCount }),
  }
}
