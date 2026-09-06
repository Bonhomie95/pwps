import { AlertTriangle } from 'lucide-react'

export default function ErrorState({ message = 'Something went wrong.', onRetry }) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-lg border border-danger/30 bg-danger/5 px-6 py-12 text-center"
    >
      <AlertTriangle className="mb-3 text-danger" size={26} aria-hidden="true" />
      <p className="text-sm text-cream">{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn btn-ghost btn-sm mt-5">
          Try again
        </button>
      )}
    </div>
  )
}
