import { use } from 'react'
import { ScreenMarkerContext } from './navigation/ScreenMarkerContext'
import { markInteractive } from './startup'

/** Inside `ObserveNavigationContainer`, `markInteractive` also records the time to interactive of the screen. */
export function useObserve(): { markInteractive: typeof markInteractive } {
  const useScreenMarker = use(ScreenMarkerContext)
  return { markInteractive: useScreenMarker ? useScreenMarker() : markInteractive }
}
