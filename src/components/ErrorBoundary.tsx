import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Unexpected application error.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('POS ErrorBoundary caught:', error, info);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#FAF8F5] p-4 text-[#1E293B]">
          <div className="w-full max-w-md rounded-2xl border border-red-200 bg-white p-6 text-center shadow-lg">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-700">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <h1 className="text-lg font-extrabold text-[#8B1E1E]">
              Something went wrong / பிழை ஏற்பட்டது
            </h1>
            <p className="mt-2 text-xs text-slate-600">
              Your saved bills in IndexedDB are safe. Click below to reload the POS billing screen.
            </p>
            {this.state.message && (
              <pre className="mt-3 max-h-24 overflow-auto rounded-lg bg-[#FAF8F5] p-2 text-left text-[11px] text-red-700">
                {this.state.message}
              </pre>
            )}
            <button
              type="button"
              onClick={this.handleReload}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#8B1E1E] px-5 py-2.5 text-sm font-extrabold text-white shadow-sm hover:bg-[#6D1515] cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              Reload App / மீண்டும் திற
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
