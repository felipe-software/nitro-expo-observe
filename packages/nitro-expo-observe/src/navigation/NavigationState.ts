export interface NavigationRoute {
  key: string
  name: string
  params?: object
  state?: NavigationState
}

export interface NavigationState {
  type?: string
  index?: number
  routes: NavigationRoute[]
}

export function focusedRoutes(state: NavigationState | undefined): NavigationRoute[] {
  const route = state?.routes[state.index ?? 0]
  return route ? [route, ...focusedRoutes(route.state)] : []
}

export function mountedRoutes(state: NavigationState): NavigationRoute[] {
  const routes = state.type === 'tab' ? state.routes.slice(state.index ?? 0, (state.index ?? 0) + 1) : state.routes
  return routes.flatMap((route) => [route, ...(route.state ? mountedRoutes(route.state) : [])])
}

export function pathOf(routes: NavigationRoute[]): string {
  return `/${routes.map((route) => route.name).join('/')}`
}
