// src/pages/admin/AdminPhotoLink.jsx — one client's gallery: add pictures, then send it.
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { ArrowLeft, Copy, Edit2, Mail, MessageCircle, Trash2, Upload } from 'lucide-react'
import { apiErrorMessage, deliveryAPI } from '../../lib/api'
import { fileSize, formatBookingDate } from '../../lib/format'
import { PHOTO_TYPES, uploadPhoto } from '../../lib/uploadPhoto'
import { whatsappLink } from '../../lib/whatsapp'
import GalleryForm from '../../components/admin/GalleryForm'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import EmptyState from '../../components/ui/EmptyState'
import ErrorState from '../../components/ui/ErrorState'
import Modal from '../../components/ui/Modal'
import PageMeta from '../../components/ui/PageMeta'
import Spinner, { PageLoader } from '../../components/ui/Spinner'

const pictures = (count) => `${count} ${count === 1 ? 'picture' : 'pictures'}`

/** A file name the way the server stores it, to tell which pictures are already here. */
const plainName = (name) => name.replace(/\.[^.]*$/, '').replace(/[^\w-]+/g, '_').slice(0, 80)

const copy = (text, what) =>
  navigator.clipboard.writeText(text).then(
    () => toast.success(`${what} copied`),
    () => toast.error('Could not copy. Please select the text and copy it yourself.'),
  )

function Uploader({ delivery, onUploaded }) {
  const [progress, setProgress] = useState(null) // { total, added, smaller, failed: [{ file, reason }] }
  const [isDropTarget, setIsDropTarget] = useState(false)
  const inputRef = useRef(null)
  const isUploading = progress !== null && progress.added + progress.failed.length < progress.total

  useEffect(() => {
    if (!isUploading) return undefined
    const warn = (event) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [isUploading])

  const upload = async (files) => {
    const present = new Set(delivery.photos.map((photo) => plainName(photo.name)))
    const usable = files.filter((file) => PHOTO_TYPES.includes(file.type))
    const queue = usable.filter((file) => !present.has(plainName(file.name)))

    if (usable.length < files.length) {
      toast.error(`Skipped ${files.length - usable.length}: only JPEG, PNG and WebP pictures can be added.`)
    }
    if (queue.length < usable.length) {
      toast(`Skipped ${usable.length - queue.length} already in this gallery.`)
    }
    if (queue.length === 0) return setProgress(null)

    setProgress({ total: queue.length, added: 0, smaller: 0, failed: [] })
    const worker = async () => {
      for (let file = queue.shift(); file; file = queue.shift()) {
        try {
          const wasTooLarge = await uploadPhoto(delivery.id, file)
          setProgress((p) => ({ ...p, added: p.added + 1, smaller: p.smaller + Number(wasTooLarge) }))
        } catch (error) {
          const reason = error.isAxiosError ? apiErrorMessage(error) : error.message
          setProgress((p) => ({ ...p, failed: [...p.failed, { file, reason }] }))
        }
      }
    }
    await Promise.all([worker(), worker(), worker()])
    onUploaded()
  }

  return (
    <section
      onDragOver={(event) => {
        event.preventDefault()
        setIsDropTarget(true)
      }}
      onDragLeave={() => setIsDropTarget(false)}
      onDrop={(event) => {
        event.preventDefault()
        setIsDropTarget(false)
        if (!isUploading) upload([...event.dataTransfer.files])
      }}
      className={`mb-6 rounded-lg border-2 border-dashed p-6 text-center transition-colors ${
        isDropTarget ? 'border-gold bg-gold/6' : 'border-line'
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        multiple
        accept={PHOTO_TYPES.join()}
        aria-label="Pictures to add"
        className="hidden"
        onChange={(event) => {
          upload([...event.target.files])
          event.target.value = '' // so the same files can be chosen again
        }}
      />
      <button
        type="button"
        onClick={() => inputRef.current.click()}
        disabled={isUploading}
        className="btn btn-gold btn-sm min-h-11"
      >
        <Upload size={15} /> Add pictures
      </button>
      <p className="mt-3 text-[13px] text-subtle">
        Or drop them here. Any picture over 10 MB is saved a little smaller, at the same width and
        height.
      </p>

      {progress && (
        <div className="mx-auto mt-5 max-w-lg text-left text-sm">
          <progress
            value={progress.added + progress.failed.length}
            max={progress.total}
            aria-label="Pictures uploaded"
            className="h-1.5 w-full appearance-none overflow-hidden rounded-full bg-surface-3 [&::-moz-progress-bar]:bg-gold [&::-webkit-progress-bar]:bg-surface-3 [&::-webkit-progress-value]:bg-gold"
          />
          <p role="status" className="mt-2">
            {isUploading
              ? `Adding ${progress.added + progress.failed.length + 1} of ${progress.total}. Keep this page open.`
              : `${pictures(progress.added)} added.`}
            {progress.smaller > 0 && ` ${progress.smaller} saved smaller to fit under 10 MB.`}
          </p>
          {progress.failed.length > 0 && (
            <div className="mt-3">
              <ul className="max-h-40 overflow-y-auto text-danger">
                {progress.failed.map(({ file, reason }) => (
                  <li key={file.name + file.size}>
                    {file.name}: {reason}
                  </li>
                ))}
              </ul>
              {!isUploading && (
                <button
                  type="button"
                  onClick={() => upload(progress.failed.map(({ file }) => file))}
                  className="btn btn-outline btn-sm mt-3 min-h-11"
                >
                  Try {progress.failed.length === 1 ? 'it' : `these ${progress.failed.length}`} again
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  )
}

function SendPanel({ delivery }) {
  const { link, code, clientName, clientEmail, clientPhone, expiresAt, photoCount } = delivery

  const email = useMutation({
    mutationFn: () => deliveryAPI.email(delivery.id),
    onSuccess: ({ sent }) =>
      sent
        ? toast.success(`Emailed to ${clientEmail}`)
        : toast.error('The email did not go out. Send the link on WhatsApp instead.'),
    onError: (error) => toast.error(apiErrorMessage(error)),
  })

  const message = [
    `Hello ${clientName}, your pictures are ready.`,
    '',
    `Open your private gallery: ${link}`,
    `Access code: ${code}`,
    ...(expiresAt
      ? ['', `Please download them by ${formatBookingDate(expiresAt, 'd MMMM yyyy')}.`]
      : []),
  ].join('\n')

  return (
    <section className="panel mb-6 p-5 sm:p-6">
      <h2 className="text-xl">Send to {clientName}</h2>
      <dl className="mt-4 grid gap-3 text-sm">
        {[
          ['Link', link],
          ['Access code', code],
        ].map(([name, value]) => (
          <div key={name} className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <dt className="flex-1 text-subtle sm:w-24 sm:flex-none">{name}</dt>
            {/* On its own line on a phone, where the link would not fit between the other two. */}
            <dd className="order-last w-full break-all sm:order-none sm:w-auto sm:min-w-0 sm:flex-1">
              {value}
            </dd>
            <button
              type="button"
              onClick={() => copy(value, name)}
              className="inline-flex min-h-9 items-center gap-2 text-gold hover:underline"
            >
              <Copy size={14} aria-hidden="true" /> Copy {name.toLowerCase()}
            </button>
          </div>
        ))}
      </dl>
      {delivery.expired ? (
        <p className="mt-4 text-sm text-gold">
          This link has closed. Choose a later closing date under Edit to open it again.
        </p>
      ) : photoCount === 0 ? (
        <p className="mt-4 text-sm text-subtle">Add the pictures first, then send the link.</p>
      ) : (
        <div className="mt-5 flex flex-wrap gap-3">
          <a
            href={whatsappLink(clientPhone, message)}
            target="_blank"
            rel="noreferrer noopener"
            className="btn btn-gold btn-sm min-h-11"
          >
            <MessageCircle size={15} aria-hidden="true" /> Send on WhatsApp
          </a>
          {clientEmail && (
            <button
              type="button"
              onClick={() => email.mutate()}
              disabled={email.isPending}
              className="btn btn-outline btn-sm min-h-11"
            >
              {email.isPending ? <Spinner /> : <Mail size={15} aria-hidden="true" />} Send by email
            </button>
          )}
        </div>
      )}
    </section>
  )
}

export default function AdminPhotoLink() {
  const { id } = useParams()
  const [isEditing, setIsEditing] = useState(false)
  const [deleting, setDeleting] = useState(null) // 'gallery' or a photo
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const { data, isPending, error, refetch } = useQuery({
    queryKey: ['admin-delivery', id],
    queryFn: () => deliveryAPI.adminGet(id),
    staleTime: 30_000,
  })
  const delivery = data?.delivery

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-delivery', id] })
    queryClient.invalidateQueries({ queryKey: ['admin-deliveries'] })
  }
  const onError = (err) => toast.error(apiErrorMessage(err))

  const update = useMutation({
    mutationFn: (values) => deliveryAPI.update(id, values),
    onSuccess: () => {
      refresh()
      setIsEditing(false)
      toast.success('Gallery saved')
    },
    onError,
  })
  const remove = useMutation({
    mutationFn: () =>
      deleting === 'gallery' ? deliveryAPI.remove(id) : deliveryAPI.removePhoto(id, deleting.id),
    onSuccess: () => {
      if (deleting === 'gallery') {
        queryClient.invalidateQueries({ queryKey: ['admin-deliveries'] })
        navigate('/admin/photos')
        toast.success('Gallery deleted')
      } else {
        refresh()
        setDeleting(null)
        toast.success('Picture deleted')
      }
    },
    onError,
  })

  if (isPending) return <PageLoader label="Loading gallery…" />
  if (!delivery) return <ErrorState message={apiErrorMessage(error)} onRetry={refetch} />

  return (
    <div>
      <PageMeta title={`${delivery.title} — Admin`} />

      <Link to="/admin/photos" className="link-muted inline-flex min-h-9 items-center gap-2 text-[13px]">
        <ArrowLeft size={15} aria-hidden="true" /> All photo links
      </Link>
      <header className="mb-6 mt-2 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl">{delivery.title}</h1>
          <p className="mt-1 text-[13px] text-subtle">
            {pictures(delivery.photoCount)} ({fileSize(delivery.totalBytes)}).{' '}
            {delivery.expiresAt
              ? `The link ${delivery.expired ? 'closed' : 'closes'} after ${formatBookingDate(delivery.expiresAt, 'd MMMM yyyy')}.`
              : 'The link has no closing date.'}
          </p>
        </div>
        <div className="flex gap-3">
          <button type="button" onClick={() => setIsEditing(true)} className="btn btn-ghost btn-sm min-h-11">
            <Edit2 size={14} /> Edit
          </button>
          <button
            type="button"
            onClick={() => setDeleting('gallery')}
            className="btn btn-sm min-h-11 border border-danger/30 text-danger hover:bg-danger/10"
          >
            <Trash2 size={14} /> Delete
          </button>
        </div>
      </header>

      <SendPanel delivery={delivery} />
      <Uploader delivery={delivery} onUploaded={refresh} />

      {delivery.photos.length === 0 ? (
        <EmptyState title="No pictures yet" description="They appear here as soon as they are added." />
      ) : (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-3">
          {delivery.photos.map((photo) => (
            <li key={photo.id} className="panel relative overflow-hidden">
              <img
                src={photo.thumbUrl}
                alt=""
                loading="lazy"
                className="aspect-square w-full bg-surface-2 object-contain"
              />
              <p className="truncate px-3 py-2 text-[13px] text-subtle" title={photo.name}>
                {photo.name}
              </p>
              <button
                type="button"
                onClick={() => setDeleting(photo)}
                aria-label={`Delete ${photo.name}`}
                className="absolute right-1.5 top-1.5 flex size-10 items-center justify-center rounded-full bg-black/70 text-danger transition-colors hover:bg-black"
              >
                <Trash2 size={15} />
              </button>
            </li>
          ))}
        </ul>
      )}

      <Modal open={isEditing} onClose={() => setIsEditing(false)} title="Edit Gallery">
        <GalleryForm
          defaults={{ ...delivery, expiresOn: delivery.expiresAt?.slice(0, 10) }}
          busy={update.isPending}
          onSubmit={update.mutate}
          onCancel={() => setIsEditing(false)}
        />
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onCancel={() => setDeleting(null)}
        onConfirm={() => remove.mutate()}
        busy={remove.isPending}
        destructive
        title={deleting === 'gallery' ? 'Delete this gallery?' : 'Delete this picture?'}
        confirmLabel="Delete permanently"
        message={
          deleting === 'gallery'
            ? `The link stops working and ${pictures(delivery.photoCount)} will be deleted from your storage. This cannot be undone.`
            : `${deleting?.name} will be deleted from the gallery and from your storage. This cannot be undone.`
        }
      />
    </div>
  )
}
