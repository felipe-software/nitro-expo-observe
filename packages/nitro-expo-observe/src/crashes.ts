import { mergeAttributes } from './attributes'
import { host } from './host'
import type { CrashLine, RecordLine } from './journal'
import { createLogRecord } from './logs'
import { encodeAttributes } from './otlp'

export function crashRecord({ session = host.sessionId, time, type, message, stacktrace, details }: CrashLine): RecordLine {
  const name = 'native.exception'
  const crashDetails = Object.entries(details ?? {}).map(([key, value]) => [`expo.crash.${key}`, value])
  const { attributes } = mergeAttributes(
    {
      'expo.error.source': 'nativeCrash',
      'expo.error.is_fatal': true,
      'exception.type': type,
      'exception.message': message,
      'exception.stacktrace': stacktrace,
      ...Object.fromEntries(crashDetails),
    },
    {},
  )
  const record = createLogRecord({ name, severity: 'fatal', time, attributes })
  return {
    kind: 'logs',
    session,
    name,
    record: { ...record, attributes: [...encodeAttributes({ 'session.id': session }), ...record.attributes] },
  }
}
