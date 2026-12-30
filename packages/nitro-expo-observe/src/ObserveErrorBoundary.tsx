import { Component, type ErrorInfo, type ReactElement, type ReactNode } from 'react'
import { reportRenderError } from './errors'

export interface ObserveErrorBoundaryFallbackProps {
  /** The value the children threw. Usually an `Error`, but any value can be thrown. */
  error: unknown
  /** Clears the error and mounts the children again. */
  resetError: () => void
}

export interface ObserveErrorBoundaryProps {
  children: ReactNode
  /** Shown instead of the children after an error: an element, `null`, or a render function. */
  fallback: ReactElement | null | ((props: ObserveErrorBoundaryFallbackProps) => ReactNode)
}

interface State {
  caught?: { error: unknown }
}

/** Reports errors thrown while rendering its children, and shows the fallback in their place. */
export class ObserveErrorBoundary extends Component<ObserveErrorBoundaryProps, State> {
  state: State = {}

  static getDerivedStateFromError(error: unknown): State {
    return { caught: { error } }
  }

  componentDidCatch(error: unknown, { componentStack }: ErrorInfo): void {
    reportRenderError(error, componentStack)
  }

  private readonly resetError = () => this.setState({ caught: undefined })

  render(): ReactNode {
    const { children, fallback } = this.props
    const { caught } = this.state
    if (!caught) return children
    return typeof fallback === 'function' ? fallback({ error: caught.error, resetError: this.resetError }) : fallback
  }
}
