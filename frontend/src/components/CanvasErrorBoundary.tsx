import { Component, type ErrorInfo, type ReactNode } from 'react'

interface CanvasErrorBoundaryProps {
  children: ReactNode
  fallback?: ReactNode
}

interface CanvasErrorBoundaryState {
  hasError: boolean
}

/** Keeps a WebGL capability or driver error from blanking the surrounding route. */
export default class CanvasErrorBoundary extends Component<CanvasErrorBoundaryProps, CanvasErrorBoundaryState> {
  public state: CanvasErrorBoundaryState = { hasError: false }

  public static getDerivedStateFromError(): CanvasErrorBoundaryState {
    return { hasError: true }
  }

  public componentDidCatch(_error: Error, _errorInfo: ErrorInfo): void {
    // The visual fallback is intentional; application routes remain usable.
  }

  public render(): ReactNode {
    if (this.state.hasError) {
      return this.props.fallback ?? (
        <div aria-hidden="true" className="fixed inset-0 bg-blueprint-ink" />
      )
    }

    return this.props.children
  }
}
