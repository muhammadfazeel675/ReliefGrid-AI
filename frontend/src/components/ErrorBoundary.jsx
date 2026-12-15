import { Component } from 'react';

// Friendly error page instead of a blank screen when a page crashes (NFR-03, S1-21).
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('Page error', error, info?.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <section role="alert" className="max-w-md rounded-lg border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-xl font-semibold text-slate-900">Something went wrong</h1>
          <p className="mt-2 text-slate-600">
            This page hit an unexpected problem. Your data is safe. Try reloading the page; if it keeps happening,
            tell your system administrator.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <button type="button" className="btn-primary" onClick={() => window.location.reload()}>
              Reload page
            </button>
            <a href="/dashboard" className="btn-secondary">
              Go to dashboard
            </a>
          </div>
        </section>
      </main>
    );
  }
}
