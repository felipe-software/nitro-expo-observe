import { writeSpan } from './spans'
import type { ObserveConfig, ObserveNetworkTracesConfig } from './types'
import { attempt } from './warn'

type Fetch = typeof fetch
type FetchInit = Parameters<Fetch>[1]

interface CompletedRequest {
  url: string
  method: string
  startTime: number
  statusCode?: number
  error?: unknown
  wasCanceled?: boolean
}

const numericMethods = ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']
const defaultPorts: Record<string, number> = { 'http:': 80, 'https:': 443 }
const secretParameters = new Set([
  'awsaccesskeyid',
  'signature',
  'sig',
  'x-amz-signature',
  'x-amz-credential',
  'x-amz-security-token',
  'x-goog-signature',
])

let config: ObserveNetworkTracesConfig = { enabled: false }
let isInstalled = false

export function setNetworkTraces(value: ObserveConfig['networkTraces']): void {
  config = typeof value === 'object' ? value : { enabled: value === true }
  if (config.enabled !== false) wrapFetch()
}

function wrapFetch(): void {
  if (isInstalled) return
  isInstalled = true
  const originalFetch = globalThis.fetch
  globalThis.fetch = async (input, init) => {
    const request = { url: typeof input === 'string' ? input : input.href, method: methodName(init), startTime: Date.now() }
    try {
      const response = await originalFetch(input, init)
      record({ ...request, statusCode: response.status })
      return response
    } catch (error) {
      record({ ...request, error, wasCanceled: init?.signal?.aborted })
      throw error
    }
  }
}

function record(request: CompletedRequest): void {
  attempt('networkTraces', () => {
    const url = new URL(request.url)
    if (!isRecorded(url, request.method)) return
    const isHttpError = (request.statusCode ?? 0) >= 400
    const hasFailed = isHttpError || (request.error !== undefined && !request.wasCanceled)
    writeSpan({
      name: request.method,
      kind: 'client',
      startTime: request.startTime,
      endTime: Date.now(),
      attributes: {
        'http.request.method': request.method,
        'url.full': withoutSecrets(url),
        'server.address': url.hostname,
        'server.port': url.port ? Number(url.port) : defaultPorts[url.protocol],
        'http.response.status_code': request.statusCode,
        'error.type': hasFailed ? errorType(request) : undefined,
      },
      status: hasFailed ? 'error' : undefined,
      message: errorMessage(request.error),
    })
  })
}

function isRecorded(url: URL, method: string): boolean {
  if (config.enabled === false) return false
  const { hosts, methods } = config.filter ?? {}
  const matches = (allowed: string[] | null | undefined, value: string) =>
    !allowed || allowed.some((item) => item.toLowerCase() === value.toLowerCase())
  return matches(hosts, url.hostname) && matches(methods, method)
}

function methodName(init: FetchInit): string {
  const method = init?.method ?? 'GET'
  return typeof method === 'number' ? (numericMethods[method] ?? 'GET') : method.toUpperCase()
}

function errorType({ statusCode, error }: CompletedRequest): string {
  if (statusCode !== undefined) return String(statusCode)
  return errorMessage(error)?.match(/net::ERR_\w+/)?.[0] ?? (error instanceof Error ? error.name : 'Error')
}

function errorMessage(error: unknown): string | undefined {
  return error instanceof Error ? error.message.split('\n', 1)[0] : undefined
}

function withoutSecrets(url: URL): string {
  const copy = new URL(url.href)
  if (copy.username || copy.password) {
    copy.username = 'REDACTED'
    copy.password = 'REDACTED'
  }
  for (const name of [...copy.searchParams.keys()]) {
    if (secretParameters.has(name.toLowerCase())) copy.searchParams.set(name, 'REDACTED')
  }
  return copy.href
}
