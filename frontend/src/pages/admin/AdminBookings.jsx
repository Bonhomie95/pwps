// src/pages/admin/AdminBookings.jsx
import { useState } from 'react'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { CalendarDays } from 'lucide-react'
import { apiErrorMessage, bookingAPI } from '../../lib/api'
import { bookingTitle, formatBookingDate, naira } from '../../lib/format'
import PageMeta from '../../components/ui/PageMeta'
import { PageLoader } from '../../components/ui/Spinner'
import EmptyState from '../../components/ui/EmptyState'

const STATUS_OPTIONS = ['CONFIRMED', 'COMPLETED', 'NO_SHOW', 'CANCELLED']
const STATUS_BADGE = {
  CONFIRMED: 'badge-green',
  COMPLETED: 'badge-gold',
  NO_SHOW: 'badge-grey',
  CANCELLED: 'badge-red',
}
const COLUMNS = ['Ref', 'Client', 'Phone', 'Service', 'Date', 'Time', 'Price', 'Status', 'Change']

const label = (status) => status.replace('_', ' ').toLowerCase()

export default function AdminBookings() {
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const queryClient = useQueryClient()

  const { data, isPending } = useQuery({
    queryKey: ['admin-bookings', status, page],
    queryFn: () => bookingAPI.adminGetAll({ status: status || undefined, page, limit: 20 }),
    placeholderData: keepPreviousData,
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, status: next }) => bookingAPI.adminUpdate(id, { status: next }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-bookings'] })
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] })
      toast.success('Status updated')
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'Update failed')),
  })

  const bookings = data?.bookings ?? []
  const totalPages = data?.totalPages ?? 1

  return (
    <div>
      <PageMeta title="Bookings — Admin" />

      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl">Bookings</h1>
          {data?.total != null && (
            <p className="mt-1 text-[13px] text-subtle">{data.total} total</p>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {['', ...STATUS_OPTIONS].map((option) => {
            const isActive = status === option
            return (
              <button
                key={option || 'all'}
                type="button"
                onClick={() => {
                  setStatus(option)
                  setPage(1)
                }}
                aria-pressed={isActive}
                className={`rounded-sm border px-4 py-2 text-xs capitalize transition-colors ${
                  isActive
                    ? 'border-gold bg-gold/15 text-gold'
                    : 'border-line text-subtle hover:border-line-strong hover:text-cream'
                }`}
              >
                {option ? label(option) : 'All'}
              </button>
            )
          })}
        </div>
      </header>

      {isPending ? (
        <PageLoader label="Loading bookings…" />
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="No bookings found"
          description={status ? `Nothing with the status "${label(status)}".` : 'New bookings will appear here.'}
        />
      ) : (
        <div className="panel overflow-x-auto">
          <table className="w-full min-w-[56rem] border-collapse">
            <thead>
              <tr className="border-b border-line">
                {COLUMNS.map((heading) => (
                  <th
                    key={heading}
                    scope="col"
                    className="whitespace-nowrap px-4 py-3 text-left text-[11px] uppercase tracking-[0.08em] text-muted"
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {bookings.map((booking) => (
                <tr key={booking.id} className="border-b border-line last:border-0">
                  <td className="px-4 py-3 text-[13px] font-medium text-gold">{booking.bookingRef}</td>
                  <td className="px-4 py-3 text-[13px]">
                    {booking.guestFirstName} {booking.guestLastName}
                  </td>
                  <td className="px-4 py-3 text-[13px] text-subtle">
                    <a href={`tel:${booking.guestPhone}`} className="hover:text-cream">
                      {booking.guestPhone}
                    </a>
                  </td>
                  <td className="max-w-48 px-4 py-3 text-[13px] text-subtle">
                    {bookingTitle(booking)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-[13px]">
                    {formatBookingDate(booking.scheduledDate, 'MMM d, yyyy')}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-[13px] text-subtle">
                    {booking.startTime}–{booking.endTime}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-[13px] text-gold">
                    {naira(booking.totalPrice)}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`badge ${STATUS_BADGE[booking.status] ?? 'badge-grey'}`}>
                      {label(booking.status)}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={booking.status}
                      aria-label={`Change status for booking ${booking.bookingRef}`}
                      disabled={updateMutation.isPending}
                      onChange={(event) =>
                        updateMutation.mutate({ id: booking.id, status: event.target.value })
                      }
                      className="rounded-sm border border-line bg-surface-3 px-2.5 py-1.5 text-xs text-cream disabled:opacity-50"
                    >
                      {STATUS_OPTIONS.map((option) => (
                        <option key={option} value={option}>
                          {option.replace('_', ' ')}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {totalPages > 1 && (
        <nav aria-label="Pagination" className="mt-6 flex justify-center gap-2">
          {Array.from({ length: totalPages }, (_, index) => {
            const pageNumber = index + 1
            const isActive = page === pageNumber
            return (
              <button
                key={pageNumber}
                type="button"
                onClick={() => setPage(pageNumber)}
                aria-current={isActive ? 'page' : undefined}
                className={`size-9 rounded-sm border text-[13px] transition-colors ${
                  isActive
                    ? 'border-gold bg-gold/15 text-gold'
                    : 'border-line text-subtle hover:border-line-strong hover:text-cream'
                }`}
              >
                {pageNumber}
              </button>
            )
          })}
        </nav>
      )}
    </div>
  )
}
