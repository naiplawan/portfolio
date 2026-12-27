'use client';

import { usePathname } from 'next/navigation';
import ErrorPage from '@/app/_views/ErrorPage';
import { Component, ReactNode, ErrorInfo, ComponentType } from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
  errorInfo?: ErrorInfo;
}

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ComponentType<{ error?: Error; reset: () => void }> | ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    this.setState({ error, errorInfo });

    // Log error to console in development
    if (process.env.NODE_ENV === 'development') {
      console.error('ErrorBoundary caught an error:', error, errorInfo);
    }

    // Call custom error handler if provided
    this.props.onError?.(error, errorInfo);

    // Log to external error reporting service in production
    if (typeof window !== 'undefined' && process.env.NODE_ENV === 'production') {
      // You can integrate with services like Sentry here
      // Sentry.captureException(error, { contexts: { react: { componentStack: errorInfo.componentStack } } });
    }
  }

  reset = () => {
    this.setState({ hasError: false, error: undefined, errorInfo: undefined });
  };

  render() {
    if (this.state.hasError) {
      const { fallback } = this.props;

      // If fallback is a function (component), render it with props
      if (typeof fallback === 'function') {
        const FallbackComponent = fallback as ComponentType<{ error?: Error; reset: () => void }>;
        return <FallbackComponent error={this.state.error} reset={this.reset} />;
      }

      // Otherwise, if it's a ReactNode, render it directly
      if (fallback) {
        return <>{fallback}</>;
      }

      // Default fallback
      return <ErrorPage error={this.state.error ?? new Error()} reset={this.reset} />;
    }

    return this.props.children;
  }
}

// Client-side error boundary wrapper for Next.js app directory
export function ClientErrorBoundary({
  children,
  fallback,
  onError,
}: {
  children: ReactNode;
  fallback?: ComponentType<{ error?: Error; reset: () => void }>;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
}) {
  const pathname = usePathname();
  return (
    <ErrorBoundary key={pathname} fallback={fallback} onError={onError}>
      {children}
    </ErrorBoundary>
  );
}

export default ErrorBoundary;
