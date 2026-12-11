import { Component } from 'react';

// Catches render errors so one broken tab does not blank the whole app.
export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('UI error:', error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="center-screen" role="alert">
        <div style={{ textAlign: 'center', maxWidth: 420 }}>
          <h2>Something went wrong</h2>
          <p className="muted">{this.state.error.message || 'An unexpected error occurred.'}</p>
          <button className="primary" onClick={() => window.location.reload()}>Reload page</button>
        </div>
      </div>
    );
  }
}
