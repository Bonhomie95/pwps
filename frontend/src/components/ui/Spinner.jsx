import { useEffect, useState } from 'react'

const STILL_WORKING = 'Still working on it. Please keep this page open, it can take a minute.'

/** 0 at first, 1 once a wait is long enough to need a sign, 2 once it needs a word more. */
function useWait(isWaiting = true) {
  const [stage, setStage] = useState(0)

  useEffect(() => {
    if (!isWaiting) return undefined
    const timers = [setTimeout(setStage, 200, 1), setTimeout(setStage, 8000, 2)]
    return () => {
      timers.forEach(clearTimeout)
      setStage(0)
    }
  }, [isWaiting])

  return stage
}

export default function Spinner({ className = '' }) {
  return <span className={`spinner ${className}`} role="status" aria-label="Loading" />
}

export function PageLoader({ label = 'Loading…' }) {
  const stage = useWait()

  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 px-5 text-center">
      <Spinner />
      <p className="text-sm text-subtle">{stage === 2 ? STILL_WORKING : label}</p>
    </div>
  )
}

/**
 * For a wait that has no place of its own on the page: a sign over what is on show, which
 * can still be used unless it `locks`. Above dialogs (500), the viewer (600) and the save
 * bar (650).
 */
export function BusySign({ on, locks = false, label = 'Loading…' }) {
  const stage = useWait(on)

  return (
    <div
      role="status"
      data-locks={locks || undefined}
      className={`pointer-events-none fixed inset-0 z-[700] grid place-items-center p-5 transition-colors duration-200 ${
        locks && stage ? 'bg-ink/60' : ''
      }`}
    >
      {stage > 0 && (
        <p className="panel flex items-center gap-4 border-gold/40 px-6 py-4 text-sm shadow-2xl">
          <span className="spinner shrink-0" aria-hidden="true" />
          {stage === 2 ? STILL_WORKING : label}
        </p>
      )}
    </div>
  )
}
