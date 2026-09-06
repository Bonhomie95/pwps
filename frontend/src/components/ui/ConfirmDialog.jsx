import Modal from './Modal'

export default function ConfirmDialog({
  open,
  onCancel,
  onConfirm,
  title = 'Are you sure?',
  message,
  confirmLabel = 'Confirm',
  destructive = false,
  busy = false,
}) {
  return (
    <Modal open={open} onClose={onCancel} title={title} size="sm">
      <p className="text-sm leading-relaxed text-subtle">{message}</p>
      <div className="mt-8 flex justify-end gap-3">
        <button type="button" className="btn btn-ghost btn-sm" onClick={onCancel} disabled={busy}>
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={busy}
          className={`btn btn-sm ${
            destructive
              ? 'border border-danger/40 bg-danger/15 text-danger hover:not-disabled:bg-danger/25'
              : 'btn-gold'
          }`}
        >
          {busy ? 'Working…' : confirmLabel}
        </button>
      </div>
    </Modal>
  )
}
