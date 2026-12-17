import { Component } from 'react'

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }
  static getDerivedStateFromError(error) {
    return { error }
  }
  componentDidUpdate(prevProps) {
    if (this.state.error && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ error: null })
    }
  }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="flex min-h-[50vh] items-center justify-center p-4">
        <div className="card max-w-sm space-y-3 p-6 text-center text-sm">
          <h2 className="text-base font-bold text-rose-600">কিছু একটা ভুল হয়েছে</h2>
          <p className="text-xs text-gray-500">পৃষ্ঠাটি লোড করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।</p>
          <div className="flex gap-2">
            <button type="button" className="btn btn-primary flex-1" onClick={() => this.setState({ error: null })}>আবার চেষ্টা</button>
            <button type="button" className="btn btn-ghost flex-1" onClick={() => window.location.reload()}>রিলোড</button>
          </div>
        </div>
      </div>
    )
  }
}
