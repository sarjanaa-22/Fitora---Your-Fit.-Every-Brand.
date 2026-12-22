import React, { Component, type ErrorInfo, type ReactNode } from 'react';
import { reportClientError } from '../lib/monitoring';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    let display = error.message || 'An unexpected application error occurred.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string; operationType?: string; path?: string };
      if (parsed && parsed.error) {
        display = `Data access notice (${parsed.operationType ?? 'operation'}): ${parsed.error}`;
      }
    } catch {
      // keep raw message
    }
    return { hasError: true, message: display };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('FITORA ErrorBoundary caught:', error, errorInfo);
    reportClientError({
      errorType: 'react-boundary',
      message: error.message || 'React render boundary error',
    });
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF8F4] dark:bg-[#141210] text-[#1C1917] dark:text-[#F5EFE6] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white dark:bg-[#1E1A17] border border-[#E6DFD3] dark:border-[#3A322A] rounded-xl p-8 space-y-4">
            <p className="text-xs tracking-wider uppercase text-[#78563C] dark:text-[#C69B74] font-medium">FITORA</p>
            <h1 className="font-serif text-3xl font-semibold text-[#1C1917] dark:text-[#FAF8F4]">
              Something interrupted your session
            </h1>
            <p className="text-sm text-[#6B655E] dark:text-[#B5AAA0] leading-relaxed">{this.state.message}</p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="px-5 py-2.5 bg-[#1C1917] dark:bg-[#C69B74] text-[#FAF8F4] dark:text-[#141210] text-sm font-medium rounded-lg hover:bg-[#332E2A] dark:hover:bg-[#D5AE88] transition-colors"
            >
              Return to FITORA
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
