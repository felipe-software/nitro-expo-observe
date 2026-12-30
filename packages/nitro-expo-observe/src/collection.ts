import { host } from './host'
import type { ObserveConsent } from './types'

let state = host.collectionState
let consentQueue: Promise<unknown> = Promise.resolve()
const startListeners: (() => void)[] = []

export function isCollecting(): boolean {
  return state === 'collecting'
}

export function onCollectionStart(listener: () => void): void {
  if (isCollecting()) {
    listener()
  } else if (state === 'waiting') {
    startListeners.push(listener)
  }
}

export function setConsent(consent: ObserveConsent): Promise<void> {
  const call = consentQueue.then(() => applyConsent(consent === 'granted'))
  consentQueue = call.catch(() => {})
  return call
}

async function applyConsent(granted: boolean): Promise<void> {
  if (!granted && isCollecting()) state = 'stopped'
  state = await host.setConsent(granted)
  if (isCollecting()) startListeners.splice(0).forEach((listener) => listener())
}
