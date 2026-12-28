import Spinner from '../ui/Spinner'

/** The details of a client's gallery, for making one and for changing one. */
export default function GalleryForm({ defaults = {}, minDate, busy, onSubmit, onCancel }) {
  const field = (name, label, props) => (
    <div>
      <label className="input-label" htmlFor={`gallery-${name}`}>
        {label}
      </label>
      <input
        id={`gallery-${name}`}
        name={name}
        defaultValue={defaults[name] ?? ''}
        className="input-field"
        {...props}
      />
    </div>
  )

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit(Object.fromEntries(new FormData(event.currentTarget)))
      }}
      className="grid gap-4"
    >
      {field('title', 'Gallery title (the client sees it)', { required: true, placeholder: 'e.g. Ada’s Birthday' })}
      {field('clientName', 'Client’s name', { required: true })}
      <div className="grid gap-4 sm:grid-cols-2">
        {field('clientPhone', 'WhatsApp number (optional)', { type: 'tel', maxLength: 40 })}
        {field('clientEmail', 'Email (optional)', { type: 'email' })}
      </div>
      <div>
        {field('expiresOn', 'Link closes after (optional)', {
          type: 'date',
          min: minDate,
          'aria-describedby': 'gallery-expiry-hint',
          className: 'input-field scheme-dark',
        })}
        <p id="gallery-expiry-hint" className="mt-2 text-[13px] text-subtle">
          The link stops working after this day. The pictures stay in your storage until you
          delete the gallery.
        </p>
      </div>
      <div className="flex justify-end gap-3">
        <button type="button" onClick={onCancel} className="btn btn-ghost btn-sm min-h-11">
          Cancel
        </button>
        <button type="submit" disabled={busy} className="btn btn-gold btn-sm min-h-11">
          {busy ? <Spinner /> : 'Save'}
        </button>
      </div>
    </form>
  )
}
