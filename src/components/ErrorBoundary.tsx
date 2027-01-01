import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let readable = error.message || 'An unexpected error occurred.';
    if (readable.startsWith('{')) {
      try {
        const parsed = JSON.parse(readable) as { error?: string; operationType?: string; path?: string };
        if (parsed.error) {
          readable = parsed.error.includes('permission') || parsed.error.includes('insufficient')
            ? `Access denied (${parsed.operationType ?? 'request'} on ${parsed.path ?? 'resource'}). Please sign in with an authorized account.`
            : parsed.error;
        }
      } catch {
        // Keep raw message if JSON parsing fails
      }
    }
    return { hasError: true, message: readable };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Unhandled application error:', error, info.componentStack);
  }

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F6F8FB] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-xl border border-[#E2E8F0] bg-white p-8 space-y-5">
            <div className="flex items-center gap-3 text-[#991B1B]">
              <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
              <h1 className="font-display text-lg font-bold text-[#091220]">
                Something went wrong
              </h1>
            </div>
            <p className="text-sm text-[#475569] leading-relaxed">
              {this.state.message}
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => window.location.assign('/')}
                className="inline-flex items-center gap-2 rounded-lg bg-[#091220] px-4 py-2 text-xs font-semibold text-white hover:bg-[#162944] transition-colors"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Return Home</span>
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-xs font-medium text-[#334155] hover:bg-[#EFF3F8] transition-colors"
              >
                Reload Page
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
