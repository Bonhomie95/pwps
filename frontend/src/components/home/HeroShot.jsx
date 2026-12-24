// src/components/home/HeroShot.jsx
import { useEffect, useState } from 'react'
import photographer from '../../assets/photographer.svg?raw'
import model from '../../assets/model.svg'

// One object for the life of the page: React re-injects the markup whenever this changes identity,
// which would restart the photographer halfway through the scene.
const photographerHtml = { __html: photographer }

// The scene plays once per page load; coming back to the home page goes straight to the portrait.
let played = false

/**
 * The hero's opening scene: a photographer raises the camera, shuts one eye and shoots,
 * and the flash clears to a portrait. Purely decorative, so hidden from screen readers.
 * The motion is in globals.css under "HERO SHOT"; people who prefer reduced motion get
 * the portrait alone.
 *
 * `photo` is the studio's own work. A drawn portrait stands in until it has loaded, and
 * stays if there isn't one.
 */
export default function HeroShot({ photo }) {
  const [playing] = useState(() => !played)
  const [photoStatus, setPhotoStatus] = useState('loading')
  const [waitedEnough, setWaitedEnough] = useState(false)

  useEffect(() => {
    played = true
    const timer = setTimeout(() => setWaitedEnough(true), 2000)
    return () => clearTimeout(timer)
  }, [])

  // The photographer holds the opening pose until the photo is ready, so the flash reveals it
  // and not the stand-in. A sleeping API can take a minute, hence the limit.
  const rolling = waitedEnough || photoStatus !== 'loading'
  const scene = playing ? `hero-shot ${rolling ? 'is-rolling' : ''}` : ''

  return (
    <div aria-hidden="true" className={`pointer-events-none absolute inset-0 ${scene}`}>
      <div className="absolute inset-x-0 top-0 h-[50svh] min-h-80 mask-no-repeat mask-b-from-50% mask-b-to-96% sm:left-auto sm:w-3/4 sm:mask-l-from-60% lg:h-full lg:w-[56%] lg:mask-b-from-65% lg:mask-b-to-95%">
        <div className="hs-portrait absolute inset-0">
          {/* On later visits the photo is already cached, so don't show the stand-in first */}
          {(playing || !photo || photoStatus === 'failed') && (
            <img src={model} alt="" className="absolute size-full object-cover object-top" />
          )}
          {photo && (
            <img
              src={photo.url.replace('/upload/', '/upload/w_1200,c_limit,q_auto,f_auto/')}
              alt=""
              decoding="async"
              onLoad={() => setPhotoStatus('loaded')}
              onError={() => setPhotoStatus('failed')}
              className={`absolute size-full object-cover object-[50%_20%] transition-opacity duration-700 ${
                photoStatus === 'loaded' ? 'opacity-100' : 'opacity-0'
              }`}
            />
          )}
        </div>
        {playing && (
          <div
            className="hs-photographer absolute inset-0 opacity-0 *:size-full"
            dangerouslySetInnerHTML={photographerHtml}
          />
        )}
        {/* Keeps the navigation readable over a bright photo */}
        <div className="absolute inset-x-0 top-0 h-24 bg-linear-to-b from-ink/95 from-30% to-transparent lg:h-36" />
      </div>
      {playing && <div className="hs-flash absolute inset-0 opacity-0" />}
    </div>
  )
}
