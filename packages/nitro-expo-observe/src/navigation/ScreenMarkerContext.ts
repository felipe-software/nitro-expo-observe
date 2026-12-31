import { createContext } from 'react'
import type { MetricAttributes } from '../types'

type UseScreenMarker = () => (attributes?: MetricAttributes) => void

export const ScreenMarkerContext = createContext<UseScreenMarker | null>(null)
