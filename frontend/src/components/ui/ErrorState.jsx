import { useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import Spinner from './Spinner'

export default function ErrorState({ message = 'Something went wrong.', onRetry }) {
  const [isRetrying, setIsRetrying] = useState(false)

  // `onRetry` is a query's refetch, which settles either way. A page that already has data
  // keeps this message up meanwhile, so the button has to say that it is trying.
  const retry = async () => {
    setIsRetrying(true)
    await onRetry()
    setIsRetrying(false)
  }

  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-lg border border-danger/30 bg-danger/5 px-6 py-12 text-center"
    >
      <AlertTriangle className="mb-3 text-danger" size={26} aria-hidden="true" />
      <p className="text-sm text-cream">{message}</p>
      {onRetry && (
        <button type="button" onClick={retry} disabled={isRetrying} className="btn btn-ghost btn-sm mt-5">
          {isRetrying ? <Spinner /> : 'Try again'}
        </button>
      )}
    </div>
  )
}
