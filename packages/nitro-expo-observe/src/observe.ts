import { setGlobalAttributes } from './attributes'
import { setConsent } from './collection'
import { dispatchEvents } from './dispatch'
import { reportError, setErrorHandlingEnabled } from './errors'
import { logEvent, reportFeedback } from './events'
import { host } from './host'
import { getIntegrations, registerIntegration, setIntegrations } from './integrationRegistry'
import { setEnvironment } from './journal'
import { setNetworkTraces } from './networkTraces'
import { setDispatchConfig } from './sampling'
import { recordSpan, startSpan, withSpan } from './spans'
import { markFirstRender, markInteractive } from './startup'
import type { ObserveModule } from './types'

export const Observe: ObserveModule = {
  clientId: host.clientId.toLowerCase(),

  configure(config) {
    if (config.environment) setEnvironment(config.environment)
    setErrorHandlingEnabled(config.errorHandlingEnabled ?? true)
    setNetworkTraces(config.networkTraces)
    setDispatchConfig(config)
    setIntegrations(config.integrations ?? {})
  },

  setConsent,
  dispatchEvents,
  setGlobalAttributes,
  getIntegrations,
  registerIntegration,
  logEvent,
  reportError,
  reportFeedback,
  startSpan,
  withSpan,
  recordSpan,
  markFirstRender,
  markInteractive,
}
