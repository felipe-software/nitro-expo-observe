import { host } from './host'
import type { JournalLine } from './journal'
import type { ObserveConfig } from './types'
import { warn } from './warn'

const errorEvents = ['js.exception', 'native.exception']
const mask64 = (1n << 64n) - 1n

let config: ObserveConfig = {}

export function setDispatchConfig(value: ObserveConfig): void {
  config = value
  const { sampleRate = 1, errorSampleRate = 1 } = value
  if (errorSampleRate < sampleRate) {
    warn('`errorSampleRate` is lower than `sampleRate`, so it has no effect. Every sampled device sends its errors.')
  }
}

export function isDispatchEnabled(isDebugSession: boolean): boolean {
  if (config.dispatchingEnabled === false) return false
  return !isDebugSession || config.dispatchInDebug === true
}

export function isInSample(): boolean {
  return isSampled(config.sampleRate)
}

export function shouldSend({ kind, name }: { kind: Exclude<JournalLine['kind'], 'session'>; name: string }): boolean {
  if (kind === 'metrics') return isInSample() && !config.ignoredMetrics?.some((ignored) => ignored === name)
  if (kind === 'traces') return isInSample()
  if (config.ignoredEvents?.includes(name)) return false
  const isError = errorEvents.includes(name) && config.errorSampleRate !== undefined && isSampled(config.errorSampleRate)
  return name === 'expo.feedback' || isError || isInSample()
}

function isSampled(rate = 1): boolean {
  return rate >= 1 || sampleValue() < rate
}

function sampleValue(): number {
  const hex = host.clientId.replaceAll('-', '')
  let value = BigInt(`0x${hex.slice(0, 16)}`) ^ BigInt(`0x${hex.slice(16)}`)
  value = ((value ^ (value >> 30n)) * 0xbf58476d1ce4e5b9n) & mask64
  value = ((value ^ (value >> 27n)) * 0x94d049bb133111ebn) & mask64
  value ^= value >> 31n
  return Number(value >> 11n) / 2 ** 53
}
