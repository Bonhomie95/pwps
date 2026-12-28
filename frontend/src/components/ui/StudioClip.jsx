// src/components/ui/StudioClip.jsx

const files = import.meta.glob('../../assets/studio/*', { eager: true, query: '?url', import: 'default' })

/**
 * A silent clip from src/assets/studio, shown as a still until someone presses play. Only
 * then is the video downloaded, because many visitors pay for their data.
 *
 * ponytail: the clips count towards the host's monthly traffic allowance, which a busy month
 * could use up. If that happens, serve them from Cloudinary like the gallery.
 */
export default function StudioClip({ name, label, className }) {
  return (
    <video
      src={files[`../../assets/studio/${name}.mp4`]}
      poster={files[`../../assets/studio/${name}.webp`]}
      aria-label={label}
      controls
      muted
      playsInline
      preload="none"
      className={`w-full rounded-lg border border-line object-cover ${className}`}
    />
  )
}
