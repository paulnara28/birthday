import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="cotton-paper flex min-h-screen items-center justify-center px-6 text-center">
          <div className="max-w-sm rounded-[22px] border border-[#EFE0DC] bg-white p-7 shadow-sm">
            <h1 className="font-serif text-2xl font-semibold text-[#2D1F1D]">
              Halaman perlu dimuat ulang
            </h1>
            <p className="mt-2 text-sm text-[#66524F]">
              Terjadi kendala sementara. Silakan muat ulang halaman untuk melanjutkan.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 cursor-pointer rounded-full bg-[#BE4B6C] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#A23A58]"
            >
              Muat Ulang
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
