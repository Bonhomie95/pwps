// src/components/ui/StudioClip.jsx
import { useState } from 'react'
import Spinner from './Spinner'

const files = import.meta.glob('../../assets/studio/*', { eager: true, query: '?url', import: 'default' })

/**
 * A silent clip from src/assets/studio, shown as a still until someone presses play. Only
 * then is the video downloaded, because many visitors pay for their data.
 *
 * ponytail: the clips count towards the host's monthly traffic allowance, which a busy month
 * could use up. If that happens, serve them from Cloudinary like the gallery.
 */
export default function StudioClip({ name, label, className }) {
  const [isWaiting, setIsWaiting] = useState(false)

  // Chrome on a computer ignores a click on the picture until something has loaded. This waits
  // for the browser's own controls to act first, so it never undoes a press on their play button.
  const start = ({ currentTarget: video }) =>
    setTimeout(() => {
      const untouched = video.readyState === 0 && video.networkState === video.NETWORK_IDLE
      if (untouched && video.paused) video.play().catch(() => {}) // paused again while loading
    })

  return (
    <div className={`relative w-full ${className}`}>
      <video
        onClick={start}
        onWaiting={() => setIsWaiting(true)}
        onPlaying={() => setIsWaiting(false)}
        onPause={() => setIsWaiting(false)}
        onError={() => setIsWaiting(false)}
        src={files[`../../assets/studio/${name}.mp4`]}
        poster={files[`../../assets/studio/${name}.webp`]}
        aria-label={label}
        controls
        muted
        playsInline
        preload="none"
        className="size-full rounded-lg border border-line object-cover"
      />
      {/* An iPhone, and Chrome on a computer, show nothing while they fetch. No browser has a
          button of its own at the top in the middle. */}
      {isWaiting && (
        <span className="pointer-events-none absolute left-1/2 top-3 -translate-x-1/2 rounded-full bg-ink/70 p-2">
          <Spinner className="block" />
        </span>
      )}
    </div>
  )
}
