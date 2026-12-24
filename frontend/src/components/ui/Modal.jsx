import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'

/**
 * Dialog with the accessibility basics the hand-rolled modals were missing:
 * Escape to close, focus moved inside on open and restored on close, a locked
 * background scroll, and a labelled role.
 */
export default function Modal({ open, onClose, title, children, size = 'md' }) {
  const panelRef = useRef(null)
  const previouslyFocused = useRef(null)

  useEffect(() => {
    if (!open) return undefined

    previouslyFocused.current = document.activeElement
    panelRef.current?.focus()

    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = overflow
      previouslyFocused.current?.focus?.()
    }
  }, [open])

  // Apart from the effect above: callers pass a new onClose on every render, and
  // sharing one effect pulled focus out of the field being typed in each time.
  useEffect(() => {
    if (!open) return undefined

    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose?.()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  if (!open) return null

  const width = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl' }[size] ?? 'max-w-xl'

  return (
    <div className="fixed inset-0 z-[500] flex items-start justify-center overflow-y-auto p-4">
      <button
        type="button"
        aria-label="Close dialog"
        onClick={onClose}
        className="fixed inset-0 cursor-default bg-black/75 backdrop-blur-sm"
      />
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        // Centred by auto margins, not align-items: that pushes the top of a dialog
        // taller than the screen out of reach.
        className={`panel relative z-10 my-8 w-full sm:my-auto ${width} outline-none`}
      >
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <h2 className="font-display text-xl">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="text-subtle transition-colors hover:text-cream"
          >
            <X size={20} />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  )
}
