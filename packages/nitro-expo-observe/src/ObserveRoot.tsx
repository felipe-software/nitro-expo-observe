import { useLayoutEffect, type ComponentType, type ReactNode } from 'react'
import { ObserveErrorBoundary, type ObserveErrorBoundaryProps } from './ObserveErrorBoundary'
import { markFirstRender } from './startup'

export interface ObserveRootProps {
  children: ReactNode
  /** Wraps the app in an `ObserveErrorBoundary` with this fallback. */
  errorBoundaryFallback?: ObserveErrorBoundaryProps['fallback']
}

/** Records the time to first render. Put it around the whole app. */
export function ObserveRoot({ children, errorBoundaryFallback }: ObserveRootProps) {
  useLayoutEffect(markFirstRender, [])
  if (errorBoundaryFallback === undefined) return children
  return <ObserveErrorBoundary fallback={errorBoundaryFallback}>{children}</ObserveErrorBoundary>
}

ObserveRoot.wrap = function wrap<Props extends object>(App: ComponentType<Props>): ComponentType<Props> {
  return function ObservedApp(props: Props) {
    return (
      <ObserveRoot>
        <App {...props} />
      </ObserveRoot>
    )
  }
}
