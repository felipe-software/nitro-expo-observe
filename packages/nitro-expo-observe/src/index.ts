import 'nitro-ui-runtime'
import { dispatchInBackground } from './dispatch'
import { recordUncaughtErrors } from './errors'
import { Observe } from './observe'
import { measureStartup } from './startup'

export {
  ObserveErrorBoundary,
  type ObserveErrorBoundaryFallbackProps,
  type ObserveErrorBoundaryProps,
} from './ObserveErrorBoundary'
export { ObserveInteractiveMarker, type ObserveInteractiveMarkerProps } from './ObserveInteractiveMarker'
export { ObserveRoot, type ObserveRootProps } from './ObserveRoot'
export { useObserve } from './useObserve'
export type * from './types'

recordUncaughtErrors()
measureStartup()
dispatchInBackground()

export { Observe }
export default Observe
