import { useEffect, useState, type ReactNode } from 'react'
import { getIntegrations } from '../integrationRegistry'
import { NavigationTracker, type NavigationAction } from './NavigationTracker'
import type { NavigationState } from './NavigationState'
import { NavigationTrackerContext } from './NavigationTrackerContext'
import { ScreenMarkerContext } from './ScreenMarkerContext'
import { useScreenMarker } from './useScreenMarker'

export interface ObservedNavigation {
  addListener(event: 'state', listener: () => void): () => void
  addListener(event: '__unsafe_action__', listener: (action: NavigationAction) => void): () => void
  getRootState(): NavigationState | undefined
}

export interface ObserveNavigationProviderProps {
  /** The ref that is also passed to the navigation container inside this provider. */
  navigationRef: { readonly current: ObservedNavigation | null }
  children: ReactNode
}

/** Use it with your own navigation container. `ObserveNavigationContainer` already includes it. */
export function ObserveNavigationProvider({ navigationRef, children }: ObserveNavigationProviderProps) {
  const [tracker] = useState(() => (getIntegrations()['react-navigation'] ? new NavigationTracker() : null))
  useEffect(() => {
    const navigation = navigationRef.current
    if (!tracker || !navigation) return
    const handleState = () => {
      const state = navigation.getRootState()
      if (state) tracker.handleState(state)
    }
    const removeActionListener = navigation.addListener('__unsafe_action__', tracker.handleAction)
    const removeStateListener = navigation.addListener('state', handleState)
    handleState()
    return () => {
      removeActionListener()
      removeStateListener()
    }
  }, [tracker, navigationRef])
  return (
    <NavigationTrackerContext value={tracker}>
      <ScreenMarkerContext value={tracker && useScreenMarker}>{children}</ScreenMarkerContext>
    </NavigationTrackerContext>
  )
}
