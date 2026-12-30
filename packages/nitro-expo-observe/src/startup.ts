import { Application } from 'nitro-ui-core'
import { onCollectionStart } from './collection'
import { startFrameRecording, stopFrameRecording } from './frames'
import { host } from './host'
import { recordMetric } from './metrics'
import type { Launch } from './specs/ObserveHost.nitro'
import type { MetricAttributes } from './types'
import { attempt } from './warn'

const maxStartupSeconds = 180

interface MeasuredLaunch extends Launch {
  endedAt: number
}

let launch: MeasuredLaunch | undefined
let hasRendered = false
let isInteractive = false
const launchListeners: ((launch: MeasuredLaunch) => void)[] = []

function onLaunch(listener: (launch: MeasuredLaunch) => void): void {
  launchListeners.push(listener)
  deliverLaunch()
}

function deliverLaunch(): void {
  if (!launch) {
    const result = host.getLaunch()
    if (!result) return
    launch = { ...result, endedAt: performance.now() - result.secondsSinceLaunch * 1000 }
  }
  if (launch.type === 'unmeasured') return
  for (const listener of launchListeners.splice(0)) listener(launch)
}

function recordStartup(name: 'ttr' | 'tti', attributes?: MetricAttributes): void {
  const now = performance.now()
  const time = Date.now()
  onLaunch(({ endedAt }) => {
    const seconds = Math.max(0, now - endedAt) / 1000
    if (seconds > maxStartupSeconds) return
    onCollectionStart(() => recordMetric(`expo.app_startup.${name}`, seconds, attributes, time))
  })
}

export function measureStartup(): void {
  if (!host.isFirstRuntime) return
  startFrameRecording()
  Application.addOnStateChangedListener(() => deliverLaunch())
  const startTime = Date.now()
  queueMicrotask(() => {
    const bundleSeconds = performance.now() / 1000
    onLaunch(({ type, duration }) => {
      onCollectionStart(() => {
        if (type !== 'unmeasured') recordMetric(`expo.app_startup.${type}_launch_time`, duration, {}, startTime)
        recordMetric('expo.app_startup.bundle_load_time', bundleSeconds, {}, startTime)
      })
    })
  })
}

export function markFirstRender(): void {
  if (hasRendered || !host.isFirstRuntime) return
  hasRendered = true
  attempt('markFirstRender', () => recordStartup('ttr'))
}

export function markInteractive(attributes?: MetricAttributes): void {
  if (isInteractive || !host.isFirstRuntime) return
  isInteractive = true
  attempt('markInteractive', () => {
    const params = { ...attributes?.params, ...deviceParams(), ...stopFrameRecording() }
    recordStartup('tti', { ...attributes, params })
  })
}

function deviceParams(): Record<string, unknown> {
  const conditions = host.deviceConditions
  return {
    'expo.device.lowPowerMode': conditions.lowPowerMode,
    'expo.device.thermalState': conditions.thermalState,
    'expo.device.batteryLevel': conditions.batteryLevel,
    'expo.device.batteryCharging': conditions.batteryCharging,
    'expo.network.connected': conditions.networkConnected,
    'expo.network.type': conditions.networkType,
    'expo.network.isExpensive': conditions.networkIsExpensive,
    'expo.network.isConstrained': conditions.networkIsConstrained,
    'expo.network.dataSaverEnabled': conditions.dataSaverEnabled,
  }
}
