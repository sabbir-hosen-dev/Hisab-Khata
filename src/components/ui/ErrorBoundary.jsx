import { Component } from 'react';

export default class ErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error(error);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="min-h-screen flex items-center justify-center p-6 text-center">
        <div className="space-y-3">
          <h2 className="text-lg font-bold">কিছু একটা সমস্যা হয়েছে</h2>
          <p className="text-sm text-gray-500">পেজটি রিলোড করে আবার চেষ্টা করুন।</p>
          <button className="btn-primary" onClick={() => window.location.reload()}>
            রিলোড করুন
          </button>
        </div>
      </div>
    );
  }
}
