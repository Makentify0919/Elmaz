import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    errorMessage: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || 'Күтпеген қате орын алды.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('UI ErrorBoundary caught:', error, info.componentStack);
  }

  private handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#F4F3EE] dark:bg-[#0B0F10] text-slate-900 dark:text-slate-100">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#131A1C] border border-slate-200 dark:border-slate-800 p-6 sm:p-8 text-center shadow-sm">
            <h1 className="text-xl font-semibold tracking-tight mb-2">Қосымшада қате пайда болды</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">
              Бетті қайта жүктеп көріңіз. Сақталған деректеріңіз бұлтта және осы құрылғыда сақталады.
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="w-full min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium transition-colors"
            >
              Қайта жүктеу
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
