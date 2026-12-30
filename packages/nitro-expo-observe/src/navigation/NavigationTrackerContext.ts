import { createContext } from 'react'
import type { NavigationTracker } from './NavigationTracker'

export const NavigationTrackerContext = createContext<NavigationTracker | null>(null)
