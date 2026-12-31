import { getIntegrations } from '../integrationRegistry'
import { recordMetric } from '../metrics'
import { markInteractive } from '../startup'
import type { MetricAttributes } from '../types'
import { focusedRoutes, mountedRoutes, pathOf, type NavigationRoute, type NavigationState } from './NavigationState'

interface ScreenTimes {
  startedAt?: number
  interactiveAt?: number
}

export interface NavigationAction {
  data: { action: { type: string }; noop: boolean }
}

export class NavigationTracker {
  private readonly launchedAt = performance.now()
  private readonly screens = new Map<string, ScreenTimes>()
  private readonly renderedKeys = new Set<string>()
  private hasLaunched = false
  private actionAt?: number
  private focusedKey?: string

  readonly handleAction = ({ data }: NavigationAction): void => {
    if (data.noop || data.action.type === 'PRELOAD') return
    this.actionAt = performance.now()
  }

  handleState(state: NavigationState): void {
    const now = performance.now()
    const routes = focusedRoutes(state)
    const focused = routes.at(-1)
    if (!focused) return
    const isAppLaunch = !this.hasLaunched
    const startedAt = isAppLaunch ? this.launchedAt : this.actionAt
    const times = this.screens.get(focused.key)
    const isFirstRender = !this.renderedKeys.has(focused.key)
    const isWaitingForRender = times?.interactiveAt !== undefined && times.startedAt === undefined
    for (const { key } of mountedRoutes(state)) {
      const screen = this.screens.get(key)
      this.renderedKeys.add(key)
      this.screens.set(key, { ...screen, startedAt: screen?.startedAt ?? startedAt })
    }
    if (focused.key === this.focusedKey) return
    this.focusedKey = focused.key
    if (startedAt === undefined) return
    this.hasLaunched = true
    this.actionAt = undefined

    const routeName = pathOf(routes)
    const params = routeParams(focused)
    const seconds = (now - startedAt) / 1000
    const metric = isFirstRender ? 'expo.navigation.cold_ttr' : 'expo.navigation.warm_ttr'
    recordMetric(metric, seconds, { routeName, params: { isAppLaunch, ...params } })
    if (isWaitingForRender) {
      this.screens.set(focused.key, { startedAt, interactiveAt: now })
      recordMetric('expo.navigation.tti', seconds, { routeName, params })
    }
  }

  markInteractive(route: NavigationRoute, routeName: string, isFocused: boolean, attributes?: MetricAttributes): void {
    const now = performance.now()
    const { startedAt, interactiveAt } = this.screens.get(route.key) ?? {}
    this.screens.set(route.key, { startedAt, interactiveAt: interactiveAt ?? now })
    if (!isFocused) return
    markInteractive({ ...attributes, routeName })
    if (startedAt === undefined || interactiveAt !== undefined) return
    recordMetric('expo.navigation.tti', (now - startedAt) / 1000, { routeName, params: routeParams(route) })
  }
}

function routeParams({ params = {} }: NavigationRoute): Record<string, unknown> {
  const config = getIntegrations()['react-navigation']
  const filteredParams = typeof config === 'object' ? config.filteredParams : undefined
  const entries = Object.entries(params)
  const visibleEntries = entries.filter(([key]) => !filteredParams?.includes(key))
  const isFiltered = visibleEntries.length < entries.length
  return { routeParams: Object.fromEntries(visibleEntries), ...(isFiltered && { urlHidden: true }) }
}
