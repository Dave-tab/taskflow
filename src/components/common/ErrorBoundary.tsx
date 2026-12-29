import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { getFriendlyDatabaseError } from '../../utils/errorMessages';
import { Button } from './Button';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return {
      hasError: true,
      message: getFriendlyDatabaseError(
        error,
        'An unexpected error occurred while rendering this page.'
      ),
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-stone-50 px-4">
          <div className="max-w-md w-full rounded-xl border border-stone-200 bg-white p-6 text-center space-y-4">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg bg-red-50 text-red-700">
              <AlertTriangle className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <h1 className="text-lg font-semibold text-stone-900">Something went wrong</h1>
              <p className="text-sm text-stone-600">{this.state.message}</p>
            </div>
            <Button
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.href = '/';
              }}
            >
              Return Home
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
