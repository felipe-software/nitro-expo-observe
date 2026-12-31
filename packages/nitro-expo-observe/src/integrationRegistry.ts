import type { ObserveIntegrationsConfig } from './types'

type Listener = (integrations: ObserveIntegrationsConfig) => void

const pendingListeners = new Set<Listener>()
let currentIntegrations: ObserveIntegrationsConfig | undefined

export function getIntegrations(): ObserveIntegrationsConfig {
  return currentIntegrations ?? {}
}

export function setIntegrations(integrations: ObserveIntegrationsConfig): void {
  currentIntegrations = integrations
  const listeners = [...pendingListeners]
  pendingListeners.clear()
  for (const listener of listeners) listener(integrations)
}

export function registerIntegration<Name extends keyof ObserveIntegrationsConfig>(
  name: Name,
  callback: (config: ObserveIntegrationsConfig[Name]) => void,
): void {
  const deliver: Listener = (integrations) => {
    if (integrations[name]) callback(integrations[name])
  }
  if (currentIntegrations) {
    deliver(currentIntegrations)
  } else {
    pendingListeners.add(deliver)
  }
}
