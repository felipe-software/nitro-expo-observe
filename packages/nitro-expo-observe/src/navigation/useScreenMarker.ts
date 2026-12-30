import { use, useCallback } from 'react'
import { useNavigation, useRoute } from 'nitro-ui-navigation'
import type { MetricAttributes } from '../types'
import { NavigationTrackerContext } from './NavigationTrackerContext'
import { pathOf, type NavigationRoute, type NavigationState } from './NavigationState'

interface Navigation {
  getParent(): Navigation | undefined
  getState(): NavigationState | undefined
  isFocused(): boolean
}

function parentRoutes(navigation: Navigation): NavigationRoute[] {
  const parent = navigation.getParent()
  if (!parent) return []
  const childState = navigation.getState()
  const parentState = parent.getState()
  const route = parentState?.routes.find(({ state }) => state === childState) ?? parentState?.routes[parentState.index ?? 0]
  return [...parentRoutes(parent), ...(route ? [route] : [])]
}

export function useScreenMarker(): (attributes?: MetricAttributes) => void {
  const tracker = use(NavigationTrackerContext)
  const navigation = useNavigation() as unknown as Navigation
  const route = useRoute()
  return useCallback(
    (attributes) => {
      const routeName = pathOf([...parentRoutes(navigation), route])
      tracker?.markInteractive(route, routeName, navigation.isFocused(), attributes)
    },
    [tracker, navigation, route],
  )
}
