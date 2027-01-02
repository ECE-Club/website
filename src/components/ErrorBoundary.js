import React from 'react';
import { track } from '../lib/track';

// Without this, one mistake in any part leaves a blank page. Plain HTML, so that it cannot fail itself.
export default class ErrorBoundary extends React.Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    track('page_crashed');
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main style={{ maxWidth: 560, margin: '0 auto', padding: '64px 20px', color: '#ffffff', fontSize: 18, lineHeight: 1.5 }}>
        <h1>Something went wrong</h1>
        <p>Reload the page. If you were placing an order, look for our email before you order again.</p>
        <p>If it keeps happening, write to <a href="mailto:ece@skule.ca" style={{ color: '#38bdf8' }}>ece@skule.ca</a>.</p>
        <button type="button" onClick={() => window.location.reload()} style={{ font: 'inherit', padding: '10px 20px' }}>Reload</button>
      </main>
    );
  }
}
