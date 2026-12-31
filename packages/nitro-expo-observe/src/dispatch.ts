import { Application } from 'nitro-ui-core'
import { isCollecting } from './collection'
import { crashRecord } from './crashes'
import { host } from './host'
import {
  currentSession,
  parseJournal,
  sdkName,
  sdkVersion,
  writeSession,
  type JournalLine,
  type RecordLine,
  type SessionLine,
} from './journal'
import { isDispatchEnabled, isInSample, shouldSend } from './sampling'
import type { ExportRequest, Signal } from './specs/ObserveHost.nitro'
import { warn } from './warn'

const maxRecords = 512
const maxRequestLength = 512 * 1024
const schemaUrl = 'https://opentelemetry.io/schemas/1.27.0'
const scope = { name: sdkName, version: sdkVersion }

let dispatchQueue: Promise<unknown> = Promise.resolve()

export function dispatchEvents(): Promise<void> {
  const call = dispatchQueue.then(sendJournal)
  dispatchQueue = call.catch(() => {})
  return call
}

export function dispatchInBackground(): void {
  Application.addOnStateChangedListener((state) => {
    if (state !== 'background') return
    dispatchEvents().catch((error) => warn('Events were not sent.', error))
  })
}

async function sendJournal(): Promise<void> {
  if (!isCollecting()) return
  const lines = parseJournal(await host.takeJournal())
  writeSession()
  await host.sendRequests(createRequests(lines))
}

function createRequests(lines: JournalLine[]): ExportRequest[] {
  const sessions = new Map<string, SessionLine>()
  const batches = new Map<string, { session: SessionLine; signal: Signal; records: string[] }>()
  for (const line of lines) {
    if (line.kind === 'session') sessions.set(line.session, line)
  }
  for (const line of lines) {
    if (line.kind === 'session') continue
    const { kind, session: id, name, record } = line.kind === 'crash' ? crashRecord(line) : line
    const session = sessions.get(id) ?? currentSession()
    if (!isDispatchEnabled(session.isDebug) || !shouldSend({ kind, name })) continue
    const key = `${id} ${kind}`
    const batch = batches.get(key) ?? { session, signal: kind, records: [] }
    batch.records.push(JSON.stringify(wireRecord(kind, name, record)))
    batches.set(key, batch)
  }
  return [...batches.values()].flatMap(({ session, signal, records }) =>
    split(records).map((chunk) => ({ signal, body: requestBody(signal, session, chunk) })),
  )
}

function wireRecord(kind: Signal, name: string, record: RecordLine['record']): object {
  if (kind === 'metrics') return { unit: 's', name, gauge: { dataPoints: [record] } }
  if (kind === 'traces') return record
  const [sessionId, eventName, ...attributes] = record.attributes
  const sampleAttribute = { key: 'expo.in_sample_rate', value: { boolValue: isInSample() } }
  return { ...record, attributes: [sessionId, eventName, sampleAttribute, ...attributes] }
}

function split(records: string[]): string[][] {
  const chunks: string[][] = []
  let length = Infinity
  for (const record of records) {
    const chunk = chunks.at(-1)
    if (chunk && chunk.length < maxRecords && length + record.length <= maxRequestLength) {
      chunk.push(record)
      length += record.length
    } else {
      chunks.push([record])
      length = record.length
    }
  }
  return chunks
}

function requestBody(signal: Signal, { resource }: SessionLine, records: string[]): string {
  const [resourceKey, scopeKey, recordKey] = {
    metrics: ['resourceMetrics', 'scopeMetrics', 'metrics'],
    logs: ['resourceLogs', 'scopeLogs', 'logRecords'],
    traces: ['resourceSpans', 'scopeSpans', 'spans'],
  }[signal]
  const scoped = `{"scope":${JSON.stringify(scope)},"${recordKey}":[${records.join(',')}]}`
  return `{"${resourceKey}":[{"resource":${JSON.stringify({ attributes: resource })},"${scopeKey}":[${scoped}],"schemaUrl":"${schemaUrl}"}]}`
}
