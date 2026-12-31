import { useEffect } from 'react'
import type { MetricAttributes } from './types'
import { useObserve } from './useObserve'

export interface ObserveInteractiveMarkerProps {
  /** Attached to the time to interactive metrics. Only the values of the first render are used. */
  params?: MetricAttributes['params']
}

/** Marks the screen as interactive when it mounts. Render it once the screen is ready to use. */
export function ObserveInteractiveMarker({ params }: ObserveInteractiveMarkerProps) {
  const { markInteractive } = useObserve()
  useEffect(() => markInteractive({ params }), [])
  return null
}
