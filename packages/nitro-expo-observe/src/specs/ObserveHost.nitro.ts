import { Android, iOS, type HybridObject } from 'nitro-core'

export * from '#nitro/ObserveHost'

export type CollectionState = 'waiting' | 'collecting' | 'stopped'
export type LaunchType = 'cold' | 'warm' | 'unmeasured'
export type Signal = 'metrics' | 'logs' | 'traces'

export interface Launch {
  type: LaunchType
  duration: number
  secondsSinceLaunch: number
}

export interface DeviceConditions {
  lowPowerMode?: boolean
  thermalState?: string
  batteryLevel?: number
  batteryCharging?: boolean
  networkConnected: boolean
  networkType: string
  networkIsExpensive?: boolean
  networkIsConstrained?: boolean
  dataSaverEnabled?: boolean
}

export interface ExportRequest {
  signal: Signal
  body: string
}

@Android({ language: 'kotlin', implementation: { className: 'HybridObserveHost' } })
@iOS({ language: 'swift', implementation: { className: 'HybridObserveHost' } })
export declare class ObserveHost extends HybridObject {
  public constructor()

  readonly clientId: string
  readonly sessionId: string
  readonly isDebugBuild: boolean
  readonly isFirstRuntime: boolean
  readonly collectionState: CollectionState
  readonly resource: Record<string, string>
  readonly deviceConditions: DeviceConditions

  getLaunch(): Launch | undefined
  setConsent(granted: boolean): Promise<CollectionState>
  setUncaughtErrorListener(listener: (description: string) => void): void

  appendToJournal(line: string): void
  takeJournal(): Promise<string>
  sendRequests(requests: ExportRequest[]): Promise<void>
}
