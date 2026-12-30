import { Observe } from 'nitro-expo-observe'

export function logEvent(): void {
  Observe.logEvent('cart.checkout_started', {
    displayName: 'Checkout started',
    body: 'The user opened checkout',
    severity: 'info',
    attributes: { items: 3, total: 42.5, coupon: true, tags: ['demo', 'nitro'] },
  })
}

export function reportCaughtError(): void {
  try {
    JSON.parse('not json')
  } catch (error) {
    Observe.reportError(error, { attributes: { 'api.operation': 'syncCart' } })
  }
}

export function throwInTimer(): void {
  setTimeout(() => {
    throw new RangeError('Uncaught in a timer')
  }, 0)
}

export function sendFeedback(): void {
  Observe.reportFeedback({
    id: 'example',
    message: 'The pay button is hard to find.',
    rating: 4,
    scale: { min: 1, max: 5 },
  })
}

export async function recordSpans(): Promise<void> {
  await Observe.withSpan('checkout', async (span) => {
    span.setAttributes({ items: 3 })
    span.addEvent('cart validated')
    const payment = Observe.startSpan('checkout.payment', { parent: span })
    await new Promise<void>((resolve) => setTimeout(resolve, 120))
    payment.end({ status: 'ok' })
  })
}

export async function fetchRequests(): Promise<void> {
  const urls = ['https://example.com/?token=secret', 'https://does-not-exist.invalid/']
  await Promise.allSettled(urls.map((url) => fetch(url).then((response) => response.text())))
}

export function revokeConsent(): void {
  Observe.setConsent('not-granted').catch(console.error)
}

export function grantConsent(): void {
  Observe.setConsent('granted').catch(console.error)
}
