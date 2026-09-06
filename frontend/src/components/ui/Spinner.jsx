export default function Spinner({ className = '' }) {
  return <span className={`spinner ${className}`} role="status" aria-label="Loading" />
}

export function PageLoader({ label = 'Loading…' }) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4">
      <Spinner />
      <p className="text-sm text-subtle">{label}</p>
    </div>
  )
}
