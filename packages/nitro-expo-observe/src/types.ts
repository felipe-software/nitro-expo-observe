export type ObserveAttribute = string | number | boolean | ObserveAttribute[] | { [key: string]: ObserveAttribute }

/** Keys that start with `expo.`, `session.id` and `event.name` are reserved and dropped with a warning. */
export type ObserveAttributes = Record<string, ObserveAttribute>

export type ObserveMetricName =
  | 'expo.app_startup.tti'
  | 'expo.app_startup.ttr'
  | 'expo.app_startup.cold_launch_time'
  | 'expo.app_startup.warm_launch_time'
  | 'expo.app_startup.bundle_load_time'
  | 'expo.navigation.cold_ttr'
  | 'expo.navigation.warm_ttr'
  | 'expo.navigation.tti'

export type ObserveEventName = 'js.exception' | 'native.exception' | 'expo.feedback' | (string & {})

export type ObserveConsent = 'granted' | 'not-granted'

export type LogSeverity = 'trace' | 'debug' | 'info' | 'warn' | 'error' | 'fatal'

export interface LogEventOptions {
  /** A label for dashboards. The event name stays the stable identifier. */
  displayName?: string | null
  body?: string | null
  attributes?: ObserveAttributes | null
  /** @default 'info' */
  severity?: LogSeverity | null
}

export interface MetricAttributes {
  routeName?: string | null
  params?: Record<string, unknown>
}

export interface ObserveReportErrorOptions {
  /** `exception.type`, `exception.message` and `exception.stacktrace` are reserved here too. */
  attributes?: ObserveAttributes
}

/** Set `message`, `rating`, or both. */
export interface ObserveFeedback {
  /** Where the feedback comes from, for example `checkout`. Many reports can share one id. */
  id: string
  /** Cut after 4096 characters. */
  message?: string
  /** A whole number within `scale`. */
  rating?: number
  /**
   * The range of `rating`, within 0 to 10.
   *
   * @default { min: 0, max: 10 }
   */
  scale?: { min: number; max: number }
  attributes?: ObserveAttributes
}

/** All times are Unix times in milliseconds, like `Date.now()`. */
export interface Span {
  readonly traceId: string
  readonly spanId: string
  setAttributes(attributes: ObserveAttributes): void
  /** Up to 32 events are kept. */
  addEvent(name: string, options?: SpanEventOptions): void
  /** Records the span. Only the first call has an effect. */
  end(options?: SpanEndOptions): void
}

export interface StartSpanOptions {
  attributes?: ObserveAttributes | null
  /** Puts the span in the same trace. Without a parent, a span starts a new trace. */
  parent?: Span | null
  startTime?: number | null
}

export interface SpanEventOptions {
  attributes?: ObserveAttributes | null
  time?: number | null
}

export interface SpanEndOptions {
  status?: 'ok' | 'error' | null
  /** Sent only with the `error` status. */
  message?: string | null
  endTime?: number | null
}

export interface RecordSpanOptions {
  startTime: number
  endTime: number
  attributes?: ObserveAttributes | null
  parent?: Span | null
}

export interface ObserveNetworkTracesConfig {
  /** @default true */
  enabled?: boolean
  /** A missing list matches every request. An empty list matches none. */
  filter?: { hosts?: string[] | null; methods?: string[] | null } | null
}

export interface ObserveNavigationIntegrationConfig {
  /** Route parameters to leave out of the metrics. */
  filteredParams?: string[]
}

export interface ObserveIntegrationsConfig {
  /** Records how long screens take to render and to become interactive. Needs `ObserveNavigationContainer`. */
  'react-navigation'?: boolean | ObserveNavigationIntegrationConfig
}

export interface ObserveConfig {
  /** @default process.env.NODE_ENV */
  environment?: string
  /**
   * When `false`, recorded events are deleted instead of sent.
   *
   * @default true
   */
  dispatchingEnabled?: boolean
  /**
   * Whether a debug build sends its events too.
   *
   * @default false
   */
  dispatchInDebug?: boolean
  /**
   * The share of devices that send events, from 0 to 1. A device is always in or always out.
   * Feedback is sent from every device.
   *
   * @default 1
   */
  sampleRate?: number
  /** A higher rate for errors and crashes. A rate below `sampleRate` has no effect. */
  errorSampleRate?: number
  ignoredMetrics?: ObserveMetricName[]
  ignoredEvents?: ObserveEventName[]
  /**
   * Whether uncaught JavaScript errors are recorded.
   *
   * @default true
   */
  errorHandlingEnabled?: boolean
  /**
   * Whether `fetch` requests are recorded as spans.
   *
   * @default false
   */
  networkTraces?: boolean | ObserveNetworkTracesConfig
  integrations?: ObserveIntegrationsConfig
}

export interface ObserveModule {
  /** A random ID for this installation. It is kept when consent is revoked, and Expo's EAS packages share it. */
  readonly clientId: string
  /** Call it once, before the app renders. Each call replaces the whole configuration. */
  configure(config: ObserveConfig): void
  /**
   * Saves the user's choice for this and later launches. A revoke stops collection and deletes what is
   * stored on the device. A grant that follows a revoke in the same launch takes effect at the next launch.
   */
  setConsent(consent: ObserveConsent): Promise<void>
  /** Sends the recorded events now. They are also sent each time the app goes to the background. */
  dispatchEvents(): Promise<void>
  logEvent(name: string, options?: LogEventOptions): void
  /** Reports an error that the app caught. */
  reportError(error: unknown, options?: ObserveReportErrorOptions): void
  reportFeedback(feedback: ObserveFeedback): void
  /** Starts a span. Nothing is recorded until its `end` is called. */
  startSpan(name: string, options?: StartSpanOptions): Span
  /** Runs the callback in a span that ends with it. An error ends the span with the `error` status and is thrown again. */
  withSpan<T>(name: string, callback: (span: Span) => T | Promise<T>, options?: StartSpanOptions): Promise<T>
  /** Records a span that was measured already. */
  recordSpan(name: string, options: RecordSpanOptions): void
  /** `ObserveRoot` calls it for you. */
  markFirstRender(): void
  /** Prefer `useObserve().markInteractive`, which also knows the current screen. */
  markInteractive(attributes?: MetricAttributes): void
  /** Added to every metric and event that follows. Pass `null` to clear them. */
  setGlobalAttributes(attributes?: ObserveAttributes | null): void
  getIntegrations(): ObserveIntegrationsConfig
  /** Runs the callback once the named integration is configured. */
  registerIntegration<Name extends keyof ObserveIntegrationsConfig>(
    name: Name,
    callback: (config: ObserveIntegrationsConfig[Name]) => void,
  ): void
}
