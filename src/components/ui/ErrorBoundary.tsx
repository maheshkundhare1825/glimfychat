import { Component, type ErrorInfo, type ReactNode } from 'react';
import { ErrorState } from './ErrorState';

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
    return {
      hasError: true,
      message: error.message || 'An unexpected interface error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('GlimfyChat ErrorBoundary caught:', error, info);
  }

  handleReset = () => {
    this.setState({ hasError: false, message: '' });
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      return (
        <main className="mx-auto flex min-h-[100dvh] max-w-md items-center justify-center bg-navy-950 p-5">
          <ErrorState
            title="Unable to render this screen"
            message={this.state.message}
            onRetry={this.handleReset}
            retryLabel="Reload GlimfyChat"
          />
        </main>
      );
    }
    return this.props.children;
  }
}
