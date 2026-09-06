import { Component } from 'react'

/**
 * Catches render-time crashes so a single broken page doesn't leave the whole
 * app as a blank white screen.
 */
export default class ErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('Unhandled UI error:', error, info)
  }

  render() {
    if (!this.state.error) return this.props.children

    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-5 px-6 text-center">
        <p className="eyebrow">Something broke</p>
        <h1 className="display text-4xl">This page didn&apos;t load</h1>
        <p className="max-w-md text-sm text-subtle">
          Sorry about that. Reloading usually fixes it — if it keeps happening, please contact the
          studio directly.
        </p>
        <div className="mt-2 flex gap-3">
          <button type="button" onClick={() => window.location.reload()} className="btn btn-gold">
            Reload
          </button>
          <a href="/" className="btn btn-ghost">
            Go home
          </a>
        </div>
      </div>
    )
  }
}
