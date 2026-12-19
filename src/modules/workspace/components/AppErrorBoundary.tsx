import React from 'react';

interface AppErrorBoundaryProps {
  children: React.ReactNode;
}

interface AppErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class AppErrorBoundary extends React.Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  constructor(props: AppErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected workspace render error',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('[RON-SHO Workspace] Uncaught UI error:', error, info.componentStack);
  }

  private handleReset = (): void => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  private handleReload = (): void => {
    window.location.reload();
  };

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen w-full bg-[#0e1015] text-zinc-100 flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl border border-zinc-800 bg-[#151821] p-6 shadow-2xl space-y-4">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400 font-bold text-sm">
              !
            </div>
            <div>
              <h1 className="text-base font-semibold text-zinc-100">
                RON-SHO Workspace gặp lỗi hiển thị
              </h1>
              <p className="text-xs text-zinc-400">
                Dữ liệu phiên vẫn an toàn trên máy chủ cục bộ.
              </p>
            </div>
          </div>

          <pre className="text-xs text-rose-300/90 bg-black/40 border border-zinc-800 rounded-lg p-3 overflow-auto max-h-36 whitespace-pre-wrap break-words">
            {this.state.errorMessage}
          </pre>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={this.handleReset}
              className="px-3.5 py-2 rounded-lg text-xs font-medium bg-zinc-800 hover:bg-zinc-700 text-zinc-200 transition-colors cursor-pointer"
            >
              Thử khôi phục
            </button>
            <button
              type="button"
              onClick={this.handleReload}
              className="px-3.5 py-2 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white transition-colors cursor-pointer"
            >
              Tải lại Workspace
            </button>
          </div>
        </div>
      </div>
    );
  }
}
