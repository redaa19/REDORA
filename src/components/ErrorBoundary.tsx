import { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Unexpected runtime error.' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Keep crash details out of remote services; visible locally for recovery.
    console.error('REDORA runtime error:', error, info);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#090a0d] text-[#f4f5f7]">
        <div className="max-w-md w-full rounded-2xl border border-white/15 bg-[#12141a] p-6 flex flex-col gap-4">
          <h1 className="text-lg font-bold">REDORA encountered an unexpected error</h1>
          <p className="text-xs text-[#a6acba] leading-relaxed">{this.state.message}</p>
          <div className="flex items-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-lg text-xs font-medium bg-[#e0483e] text-white cursor-pointer"
            >
              Reload REDORA
            </button>
            <button
              type="button"
              onClick={() => {
                localStorage.removeItem('redora-desktop-store-v1');
                window.location.reload();
              }}
              className="px-4 py-2 rounded-lg text-xs border border-white/20 text-[#f4f5f7] cursor-pointer"
            >
              Reset Local State
            </button>
          </div>
        </div>
      </div>
    );
  }
}

