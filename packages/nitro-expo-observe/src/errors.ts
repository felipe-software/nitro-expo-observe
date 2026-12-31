import { host } from './host'
import { writeLog } from './logs'
import { parseUncaughtError, type ErrorDescription } from './parseUncaughtError'
import type { ObserveAttributes, ObserveReportErrorOptions } from './types'
import { attempt } from './warn'

export const exceptionKeys = ['exception.type', 'exception.message', 'exception.stacktrace']

interface ErrorContext {
  source: 'global' | 'errorBoundary' | 'reportedByUser'
  componentStack?: string
  attributes?: ObserveAttributes
}

let recordsUncaughtErrors = true

export function setErrorHandlingEnabled(isEnabled: boolean): void {
  recordsUncaughtErrors = isEnabled
}

export function reportError(error: unknown, options?: ObserveReportErrorOptions): void {
  attempt('reportError', () => {
    writeError(describeError(error), { source: 'reportedByUser', attributes: options?.attributes })
  })
}

export function reportRenderError(error: unknown, componentStack?: string | null): void {
  attempt('ObserveErrorBoundary', () => {
    writeError(describeError(error), { source: 'errorBoundary', componentStack: componentStack?.trim() || undefined })
  })
}

export function recordUncaughtErrors(): void {
  host.setUncaughtErrorListener((description) => {
    if (!recordsUncaughtErrors) return
    attempt('The uncaught error handler', () => writeError(parseUncaughtError(description), { source: 'global' }))
  })
}

function describeError(error: unknown): ErrorDescription {
  if (error instanceof Error) return { type: error.name, message: error.message, stacktrace: error.stack }
  return { message: String(error) }
}

function writeError({ type, message, stacktrace }: ErrorDescription, context: ErrorContext): void {
  writeLog({
    name: 'js.exception',
    severity: 'error',
    sdkAttributes: {
      'expo.error.source': context.source,
      'expo.error.is_fatal': false,
      'expo.error.component_stack': context.componentStack,
      'exception.type': type,
      'exception.message': message,
      'exception.stacktrace': stacktrace,
    },
    attributes: context.attributes,
    reservedKeys: exceptionKeys,
  })
}
