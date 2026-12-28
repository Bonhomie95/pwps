import { useCallback, useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import Spinner from '../ui/Spinner'

/**
 * Fullscreen media viewer.
 *
 * Keyboard handling lives on `document`: the previous version attached onKeyDown
 * to a div that never held focus, so arrow keys and Escape did nothing.
 *
 * Mounted and unmounted directly rather than wrapped in AnimatePresence — an
 * exit that never resolves would leave an invisible full-screen overlay
 * swallowing every click on the page.
 *
 * `action`, if given, renders a control for the item on show, such as a download link.
 */
export default function Lightbox({ items, index, onClose, onIndexChange, title, action }) {
  const [arrived, setArrived] = useState(null) // the last picture that loaded, or failed to
  const open = index !== null && index >= 0 && items.length > 0

  const goPrev = useCallback(
    () => onIndexChange((index - 1 + items.length) % items.length),
    [index, items.length, onIndexChange],
  )
  const goNext = useCallback(
    () => onIndexChange((index + 1) % items.length),
    [index, items.length, onIndexChange],
  )

  useEffect(() => {
    if (!open) return undefined

    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
      if (event.key === 'ArrowLeft') goPrev()
      if (event.key === 'ArrowRight') goNext()
    }

    document.addEventListener('keydown', onKeyDown)
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'

    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = overflow
    }
  }, [open, onClose, goPrev, goNext])

  const current = open ? items[index] : null

  if (!open || !current) return null

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      role="dialog"
      aria-modal="true"
      aria-label={`${title ?? 'Media'} viewer`}
      className="fixed inset-0 z-[600] flex items-center justify-center bg-black/97"
      onClick={onClose}
    >
      <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between bg-linear-to-b from-black/50 to-transparent px-5 py-4">
        <div>
          {title && <p className="text-[13px] font-medium">{title}</p>}
          <p className="text-[11px] text-white/45">
            {index + 1} / {items.length}
          </p>
        </div>
        <div className="flex gap-3">
          {action?.(current)}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close viewer"
            className="flex size-11 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
          >
            <X size={18} />
          </button>
        </div>
      </div>

      {items.length > 1 && (
        <>
          <button
            type="button"
            aria-label="Previous"
            onClick={(event) => {
              event.stopPropagation()
              goPrev()
            }}
            className="absolute left-3 z-10 flex size-11 items-center justify-center rounded-full bg-white/8 text-white transition-colors hover:bg-white/20"
          >
            <ChevronLeft size={24} />
          </button>
          <button
            type="button"
            aria-label="Next"
            onClick={(event) => {
              event.stopPropagation()
              goNext()
            }}
            className="absolute right-3 z-10 flex size-11 items-center justify-center rounded-full bg-white/8 text-white transition-colors hover:bg-white/20"
          >
            <ChevronRight size={24} />
          </button>
        </>
      )}

      {current.type !== 'VIDEO' && arrived !== current.id && <Spinner className="absolute" />}

      <motion.div
        key={current.id}
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.2 }}
        className="z-10 max-h-[88vh] max-w-[88vw]"
        onClick={(event) => event.stopPropagation()}
      >
        {current.type === 'VIDEO' ? (
          // eslint-disable-next-line jsx-a11y/media-has-caption
          <video
            src={current.url}
            controls
            autoPlay
            playsInline
            className="max-h-[82vh] max-w-[88vw] rounded-md"
          />
        ) : (
          <img
            src={current.url}
            alt={current.altText || current.caption || ''}
            onLoad={() => setArrived(current.id)}
            onError={() => setArrived(current.id)}
            className="max-h-[82vh] max-w-[88vw] rounded-md object-contain"
          />
        )}
        {current.caption && (
          <p className="mt-2.5 text-center text-[13px] text-white/50">{current.caption}</p>
        )}
      </motion.div>
    </motion.div>
  )
}
