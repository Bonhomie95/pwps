// src/pages/ClientPhotosPage.jsx — one client's private gallery, opened with the access
// code the studio sent along with the link.
import { useEffect, useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useParams } from 'react-router-dom'
import { Download, Lock, MessageCircle } from 'lucide-react'
import { apiErrorMessage, deliveryAPI } from '../lib/api'
import { formatBookingDate } from '../lib/format'
import { useStudio } from '../lib/useStudio'
import { whatsappLink } from '../lib/whatsapp'
import Lightbox from '../components/gallery/Lightbox'
import EmptyState from '../components/ui/EmptyState'
import ErrorState from '../components/ui/ErrorState'
import PageMeta from '../components/ui/PageMeta'
import Spinner, { PageLoader } from '../components/ui/Spinner'

// An iPhone or iPad puts a downloaded picture in Files. Only its share sheet offers "Save
// Image", which puts it in Photos, where people look. (An iPad calls itself a Mac.)
const isAppleTouch =
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1)
const usesShareSheet =
  isAppleTouch &&
  Boolean(navigator.canShare?.({ files: [new File(['x'], 'x.jpg', { type: 'image/jpeg' })] }))

// Full-size pictures are kept in memory until the share sheet has them.
const SHARE_AT_ONCE = 10

const fetchFile = async ({ downloadUrl, name }) => {
  const response = await fetch(downloadUrl)
  if (!response.ok) throw new Error(`Picture not available (${response.status})`)
  const blob = await response.blob()
  return new File([blob], name, { type: blob.type })
}

const saveFile = (file) => {
  const url = URL.createObjectURL(file)
  Object.assign(document.createElement('a'), { href: url, download: file.name }).click()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

/** Saves the given pictures to the device, showing how far it is. */
function SaveBar({ photos, onClose }) {
  const [done, setDone] = useState(0)
  const [ready, setReady] = useState(null) // files waiting for a tap on Save
  const [failed, setFailed] = useState(false)
  const total = photos.length
  const batch = photos.slice(done, done + (usesShareSheet ? SHARE_AT_ONCE : 1))

  // Each finished batch raises `done`, which fetches the next one.
  useEffect(() => {
    if (failed || ready || done >= total) return undefined
    let stopped = false
    Promise.all([
      Promise.all(photos.slice(done, done + (usesShareSheet ? SHARE_AT_ONCE : 1)).map(fetchFile)),
      // Chrome drops every download after the tenth in one second, and tells nobody.
      new Promise((resolve) => setTimeout(resolve, 120)),
    ]).then(
      ([files]) => {
        if (stopped) return
        // The share sheet only opens straight from a tap, so the files wait for one.
        if (usesShareSheet) {
          setReady(files)
        } else {
          files.forEach(saveFile)
          setDone((n) => n + files.length)
        }
      },
      () => !stopped && setFailed(true),
    )
    return () => {
      stopped = true
    }
  }, [photos, total, done, ready, failed])

  const share = () =>
    navigator.share({ files: ready }).then(
      () => {
        setDone((n) => n + ready.length)
        setReady(null)
      },
      () => {}, // closed without saving: the button stays, to try again
    )

  const finished = done >= total
  const range = batch.length > 1 ? `${done + 1}–${done + batch.length}` : `${done + 1}`
  const message = finished
    ? `${total === 1 ? 'Picture' : `All ${total} pictures`} saved${
        usesShareSheet ? '' : ' to your downloads'
      }`
    : failed
      ? `The connection dropped after ${done} of ${total}`
      : ready
        ? `${range} of ${total} ready. Tap Save, then “Save Image”`
        : `${usesShareSheet ? 'Getting' : 'Saving'} ${range} of ${total}…`

  return (
    <div className="fixed inset-x-0 bottom-0 z-[650] border-t border-gold/40 bg-surface-2 pb-[env(safe-area-inset-bottom)]">
      <div className="container-page flex min-h-18 flex-wrap items-center justify-between gap-x-6 gap-y-3 py-3">
        <p role="status" className="flex items-center gap-3 text-sm">
          {!finished && !failed && !ready && <Spinner className="!size-5 shrink-0" />}
          {message}
        </p>
        <div className="flex gap-3">
          {ready && (
            <button type="button" onClick={share} className="btn btn-gold btn-sm min-h-11">
              Save {ready.length === 1 ? 'picture' : `${ready.length} pictures`}
            </button>
          )}
          {failed && (
            <button type="button" onClick={() => setFailed(false)} className="btn btn-gold btn-sm min-h-11">
              Continue
            </button>
          )}
          <button type="button" onClick={onClose} className="btn btn-ghost btn-sm min-h-11">
            {finished ? 'Close' : 'Stop'}
          </button>
        </div>
      </div>
    </div>
  )
}

function Gallery({ delivery }) {
  const { title, clientName, expiresAt, photos } = delivery
  const [openIndex, setOpenIndex] = useState(null)
  const [saving, setSaving] = useState(null)

  const downloadLink = (photo, className) => (
    <a
      href={photo.downloadUrl}
      aria-label={`Download picture ${photos.indexOf(photo) + 1}`}
      onClick={(event) => {
        event.stopPropagation()
        if (!usesShareSheet) return
        event.preventDefault()
        setSaving([photo])
      }}
      className={className}
    >
      <Download size={17} />
    </a>
  )

  return (
    <div className={`container-page pb-24 ${saving ? 'mb-20' : ''}`}>
      <header className="mb-8 flex flex-wrap items-end justify-between gap-6 pt-10">
        <div>
          <p className="mb-2 text-sm text-gold">Hello {clientName}, your pictures are ready.</p>
          <h1 className="display text-[clamp(2.25rem,6vw,4rem)]">{title}</h1>
          <p className="mt-3 text-sm text-subtle">
            {photos.length} {photos.length === 1 ? 'picture' : 'pictures'}
            {expiresAt && `. Please download them by ${formatBookingDate(expiresAt, 'd MMMM yyyy')}.`}
          </p>
        </div>
        {photos.length > 0 && (
          <button
            type="button"
            onClick={() => setSaving([...photos])}
            disabled={Boolean(saving)}
            className="btn btn-gold"
          >
            <Download size={16} aria-hidden="true" /> Download all
          </button>
        )}
      </header>

      {photos.length === 0 ? (
        <EmptyState
          title="Your pictures are on their way"
          description="We are still adding them. Please open this link again later."
        />
      ) : (
        <ul className="columns-[clamp(10rem,25vw,17.5rem)] gap-2.5">
          {photos.map((photo, index) => (
            <li key={photo.id} className="relative mb-2.5 break-inside-avoid overflow-hidden rounded-sm">
              <button
                type="button"
                onClick={() => setOpenIndex(index)}
                aria-label={`Open picture ${index + 1}`}
                className="block w-full bg-surface-2"
              >
                <img
                  src={photo.thumbUrl}
                  width={photo.width}
                  height={photo.height}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="h-auto w-full"
                />
              </button>
              {downloadLink(
                photo,
                'absolute bottom-2 right-2 flex size-11 items-center justify-center rounded-full bg-black/65 text-cream transition-colors hover:bg-gold hover:text-ink',
              )}
            </li>
          ))}
        </ul>
      )}

      <Lightbox
        items={photos}
        index={openIndex}
        title={title}
        onClose={() => setOpenIndex(null)}
        onIndexChange={setOpenIndex}
        action={(photo) =>
          downloadLink(
            photo,
            'flex size-11 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20',
          )
        }
      />
      {saving && <SaveBar photos={saving} onClose={() => setSaving(null)} />}
    </div>
  )
}

export default function ClientPhotosPage() {
  const { token } = useParams()
  const { whatsapp } = useStudio()
  const [code, setCode] = useState('')

  const status = useQuery({
    queryKey: ['client-photos', token],
    queryFn: () => deliveryAPI.getStatus(token),
    staleTime: 0,
  })
  const opening = useMutation({ mutationFn: () => deliveryAPI.open(token, code) })

  const notFound = status.error?.response?.status === 404
  const askStudio = whatsapp && (
    <a
      href={whatsappLink(whatsapp, 'Hello, I need help opening my photo gallery.')}
      target="_blank"
      rel="noreferrer noopener"
      className="btn btn-gold btn-sm min-h-11"
    >
      <MessageCircle size={14} aria-hidden="true" /> Message the studio
    </a>
  )

  return (
    <div className="min-h-screen pt-25">
      <PageMeta title="Your Photos" />
      <meta name="robots" content="noindex" />

      {opening.data ? (
        <Gallery delivery={opening.data.delivery} />
      ) : status.isPending ? (
        <PageLoader label="Finding your gallery…" />
      ) : notFound || status.data?.expired ? (
        <div className="container-page max-w-xl py-20">
          <EmptyState
            icon={Lock}
            title={notFound ? 'This link does not open a gallery' : 'This gallery has closed'}
            description={
              notFound
                ? 'Please check that you copied the whole link, or ask us for a new one.'
                : 'Its closing date has passed. If you still need your pictures, please message us.'
            }
            action={askStudio}
          />
        </div>
      ) : status.isError ? (
        <div className="container-page max-w-xl py-20">
          <ErrorState message={apiErrorMessage(status.error)} onRetry={status.refetch} />
        </div>
      ) : (
        <form
          onSubmit={(event) => {
            event.preventDefault()
            opening.mutate()
          }}
          className="container-page max-w-md py-16 text-center"
        >
          <Lock size={28} className="mx-auto mb-5 text-gold" aria-hidden="true" />
          <h1 className="display mb-3 text-5xl">
            Your <em className="not-italic text-gold italic">Photos</em>
          </h1>
          <p className="mb-8 text-[15px] text-subtle">
            Enter the access code we sent you with this link.
          </p>

          <label className="input-label" htmlFor="code">
            Access code
          </label>
          <input
            id="code"
            value={code}
            onChange={(event) => setCode(event.target.value)}
            inputMode="numeric"
            autoComplete="off"
            required
            aria-invalid={opening.isError}
            aria-describedby={opening.isError ? 'code-error' : undefined}
            className="input-field text-center !text-2xl tracking-[0.3em]"
          />
          {opening.isError && (
            <p id="code-error" role="alert" className="input-error !text-sm">
              {apiErrorMessage(opening.error)}
            </p>
          )}
          <button type="submit" disabled={opening.isPending} className="btn btn-gold mt-5 w-full">
            {opening.isPending ? <Spinner /> : 'View My Photos'}
          </button>
        </form>
      )}
    </div>
  )
}
