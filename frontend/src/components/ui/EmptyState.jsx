export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-line px-6 py-16 text-center">
      {Icon && <Icon className="mb-4 text-line-strong" size={32} aria-hidden="true" />}
      <p className="font-display text-xl text-cream">{title}</p>
      {description && <p className="mt-2 max-w-sm text-sm text-subtle">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}
