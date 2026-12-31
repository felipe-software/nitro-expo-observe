import { isCollecting, onCollectionStart } from './collection'
import { host } from './host'
import { encodeAttributes, type OtlpAttribute } from './otlp'
import type { Signal } from './specs/ObserveHost.nitro'

export const sdkName = 'expo-observe'
export const sdkVersion = '58.1.2'
const expoSdkVersion = '58.0.0'

export interface SessionLine {
  kind: 'session'
  session: string
  isDebug: boolean
  resource: OtlpAttribute[]
}

export interface RecordLine {
  kind: Signal
  session: string
  name: string
  record: { attributes: OtlpAttribute[] }
}

export interface CrashLine {
  kind: 'crash'
  session?: string
  time: number
  type: string
  message: string
  stacktrace?: string
  details?: Record<string, unknown>
}

export type JournalLine = SessionLine | RecordLine | CrashLine

let environment: string = process.env.NODE_ENV ?? 'production'

export function currentSession(): SessionLine {
  const resource = {
    ...host.resource,
    'telemetry.sdk.name': sdkName,
    'telemetry.sdk.version': sdkVersion,
    'expo.sdk.version': expoSdkVersion,
    'expo.react_native.version': '0.0.0',
    'expo.eas_client.id': host.clientId,
    'expo.environment': environment,
  }
  return {
    kind: 'session',
    session: host.sessionId,
    isDebug: host.isDebugBuild || !!__DEV__,
    resource: encodeAttributes(resource),
  }
}

export function setEnvironment(value: string): void {
  environment = value
  writeSession()
}

export function writeSession(): void {
  if (isCollecting()) append(currentSession())
}

export function writeRecord<Record extends { attributes: OtlpAttribute[] }>(kind: Signal, name: string, record: Record): void {
  if (!isCollecting()) return
  const attributes = [...encodeAttributes({ 'session.id': host.sessionId }), ...record.attributes]
  append({ kind, session: host.sessionId, name, record: { ...record, attributes } })
}

export function parseJournal(text: string): JournalLine[] {
  return text.split('\n').flatMap((line) => {
    try {
      return line ? [JSON.parse(line) as JournalLine] : []
    } catch {
      return []
    }
  })
}

function append(line: JournalLine): void {
  host.appendToJournal(JSON.stringify(line))
}

onCollectionStart(writeSession)
