// src/pages/admin/AdminPhotoLinks.jsx — every client's private gallery.
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Plus, Send } from 'lucide-react'
import { apiErrorMessage, deliveryAPI } from '../../lib/api'
import { fileSize, formatBookingDate, formatDateTime, studioToday } from '../../lib/format'
import GalleryForm from '../../components/admin/GalleryForm'
import EmptyState from '../../components/ui/EmptyState'
import ErrorState from '../../components/ui/ErrorState'
import Modal from '../../components/ui/Modal'
import PageMeta from '../../components/ui/PageMeta'
import { PageLoader } from '../../components/ui/Spinner'

export default function AdminPhotoLinks() {
  // A booking's "Make a photo link" button brings that client's details along.
  const { state: fromBooking } = useLocation()
  const [creating, setCreating] = useState(Boolean(fromBooking))
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const { data, isPending, error, refetch } = useQuery({
    queryKey: ['admin-deliveries'],
    queryFn: deliveryAPI.adminAll,
    staleTime: 30_000,
  })

  const create = useMutation({
    mutationFn: deliveryAPI.create,
    onSuccess: ({ delivery }) => {
      queryClient.invalidateQueries({ queryKey: ['admin-deliveries'] })
      // Replaced when it came from a booking, or going back would open this form again.
      navigate(`/admin/photos/${delivery.id}`, { replace: Boolean(fromBooking) })
    },
    onError: (err) => toast.error(apiErrorMessage(err)),
  })

  const deliveries = data?.deliveries ?? []
  const totalBytes = deliveries.reduce((sum, delivery) => sum + delivery.totalBytes, 0)
  const hasClosed = deliveries.some((delivery) => delivery.expired && delivery.photoCount > 0)

  return (
    <div>
      <PageMeta title="Photo links — Admin" />

      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl">Photo Links</h1>
          <p className="mt-1 max-w-xl text-[13px] text-subtle">
            A private gallery for each client’s edited pictures. They open it with a link and an
            access code.
            {totalBytes > 0 && ` All galleries together use ${fileSize(totalBytes)}.`}
            {hasClosed && ' Delete closed ones to free their space.'}
          </p>
        </div>
        <button type="button" onClick={() => setCreating(true)} className="btn btn-gold btn-sm min-h-11">
          <Plus size={16} /> New Gallery
        </button>
      </header>

      {isPending ? (
        <PageLoader label="Loading galleries…" />
      ) : error ? (
        <ErrorState message={apiErrorMessage(error)} onRetry={refetch} />
      ) : deliveries.length === 0 ? (
        <EmptyState
          icon={Send}
          title="No galleries yet"
          description="Make one for a client, add their pictures, then send them the link."
        />
      ) : (
        <ul className="panel">
          {deliveries.map((delivery) => (
            <li key={delivery.id} className="border-b border-line last:border-0">
              <Link
                to={`/admin/photos/${delivery.id}`}
                className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-4 text-[13px] transition-colors hover:bg-surface-2"
              >
                <span>
                  <span className="block text-[15px]">{delivery.title}</span>
                  <span className="block text-subtle">
                    {delivery.clientName}, {delivery.photoCount}{' '}
                    {delivery.photoCount === 1 ? 'picture' : 'pictures'} ({fileSize(delivery.totalBytes)})
                  </span>
                </span>
                <span className="sm:text-right">
                  <span className={`badge ${delivery.expired ? 'badge-grey' : 'badge-green'}`}>
                    {delivery.expired ? 'Closed' : 'Open'}
                  </span>
                  <span className="mt-1 block text-subtle">
                    {delivery.openedAt
                      ? `Last opened ${formatDateTime(delivery.openedAt)}`
                      : 'Not opened yet'}
                    {!delivery.expired &&
                      delivery.expiresAt &&
                      `, closes after ${formatBookingDate(delivery.expiresAt, 'd MMM yyyy')}`}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <Modal open={creating} onClose={() => setCreating(false)} title="New Gallery">
        <GalleryForm
          defaults={fromBooking ?? undefined}
          minDate={studioToday()}
          busy={create.isPending}
          onSubmit={create.mutate}
          onCancel={() => setCreating(false)}
        />
      </Modal>
    </div>
  )
}
