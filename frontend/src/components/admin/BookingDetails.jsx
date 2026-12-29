// src/components/admin/BookingDetails.jsx — one booking: who, what, and what is paid.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { CalendarClock, ImagePlus, MessageCircle } from 'lucide-react'
import { apiErrorMessage, bookingAPI } from '../../lib/api'
import { STATUS_LABELS } from '../../lib/bookingStatus'
import { bookingTitle, formatBookingDate, naira, studioToday } from '../../lib/format'
import { whatsappLink } from '../../lib/whatsapp'
import Modal from '../ui/Modal'

const METHODS = { TRANSFER: 'Bank transfer', CASH: 'Cash', CARD: 'Card', OTHER: 'Other' }
const TEXT_LINK = 'inline-flex min-h-9 items-center gap-2 text-gold underline-offset-4 hover:underline'

/** `onChange` receives the booking as it is after each change made here. */
export default function BookingDetails({ booking, onChange, onClose }) {
  const [removing, setRemoving] = useState(null) // the payment waiting for a second click
  const queryClient = useQueryClient()

  // Every change on this dialog is one request that answers with the updated booking.
  const save = useMutation({
    mutationFn: (request) => request(),
    onSuccess: (result) => {
      onChange(result.booking)
      setRemoving(null)
    },
    onError: (error) => toast.error(apiErrorMessage(error)),
    onSettled: () => {
      for (const key of ['admin-bookings', 'admin-dashboard', 'admin-performance']) {
        queryClient.invalidateQueries({ queryKey: [key] })
      }
    },
  })

  const balance = Math.max(0, booking.totalPrice - booking.amountPaid)
  const date = formatBookingDate(booking.scheduledDate)
  const page = `/booking/confirmed/${booking.bookingRef}`

  const receipt = (payment) =>
    [
      `Hello ${booking.guestFirstName}, we have received your payment of ${naira(payment.amount)} on ${formatBookingDate(payment.paidAt, 'd MMMM yyyy')}. Thank you!`,
      '',
      `Booking: ${booking.bookingRef}`,
      `Service: ${bookingTitle(booking)}`,
      `Date: ${date}, ${booking.startTime}`,
      `Total: ${naira(booking.totalPrice)}`,
      `Paid so far: ${naira(booking.amountPaid)}`,
      `Left to pay: ${naira(balance)}`,
      '',
      window.location.origin + page,
    ].join('\n')

  const recordPayment = (event) => {
    event.preventDefault()
    const { sendReceipt, ...payment } = Object.fromEntries(new FormData(event.currentTarget))
    save.mutate(
      () => bookingAPI.addPayment(booking.id, { ...payment, sendReceipt: Boolean(sendReceipt) }),
      {
        onSuccess: ({ receiptSent }) =>
          receiptSent === false
            ? toast.error('Payment recorded, but the receipt email did not go out. Send it on WhatsApp.')
            : toast.success(receiptSent ? 'Payment recorded and receipt emailed' : 'Payment recorded'),
      },
    )
  }

  const saveTotal = (event) => {
    event.preventDefault()
    const totalPrice = new FormData(event.currentTarget).get('totalPrice')
    save.mutate(() => bookingAPI.adminUpdate(booking.id, { totalPrice }), {
      onSuccess: (result) => toast.success(`Total is now ${naira(result.booking.totalPrice)}`),
    })
  }

  const saveNotes = (event) => {
    event.preventDefault()
    const adminNotes = new FormData(event.currentTarget).get('adminNotes')
    save.mutate(() => bookingAPI.adminUpdate(booking.id, { adminNotes }), {
      onSuccess: () => toast.success('Notes saved'),
    })
  }

  return (
    <Modal open onClose={onClose} title={`Booking ${booking.bookingRef}`} size="lg">
      <div className="grid gap-8 text-sm md:grid-cols-2">
        <div>
          <h3 className="text-xl">
            {booking.guestFirstName} {booking.guestLastName}
          </h3>
          <p className="mt-1 grid justify-items-start">
            <a href={`tel:${booking.guestPhone}`} className={TEXT_LINK}>
              {booking.guestPhone}
            </a>
            <a href={`mailto:${booking.guestEmail}`} className={`${TEXT_LINK} break-all`}>
              {booking.guestEmail}
            </a>
            <a
              href={whatsappLink(booking.guestPhone, `Hello ${booking.guestFirstName}, this is about your booking ${booking.bookingRef}.`)}
              target="_blank"
              rel="noreferrer noopener"
              className={TEXT_LINK}
            >
              <MessageCircle size={15} aria-hidden="true" /> Message on WhatsApp
            </a>
          </p>

          <div className="mt-5 border-t border-line pt-5">
            <p className="font-medium">{bookingTitle(booking)}</p>
            <p className="mt-1">
              {date}, {booking.startTime} – {booking.endTime}
            </p>
            {booking.extras.map((extra) => (
              <p key={extra.name} className="mt-1 text-subtle">
                + {extra.name} × {extra.quantity} ({naira(extra.price * extra.quantity)})
              </p>
            ))}
            {booking.notes && (
              <p className="mt-3 whitespace-pre-line rounded-sm bg-surface-2 p-3 text-subtle">
                “{booking.notes}”
              </p>
            )}
          </div>

          <p className="mt-4 grid justify-items-start">
            <a href={page} target="_blank" rel="noreferrer" className={TEXT_LINK}>
              <CalendarClock size={15} aria-hidden="true" /> Open the client’s page, to move the session
            </a>
            <Link
              to="/admin/photos"
              state={{
                title: `${booking.guestFirstName}’s ${booking.service?.name ?? 'session'}`,
                clientName: booking.guestFirstName,
                clientEmail: booking.guestEmail,
                clientPhone: booking.guestPhone,
              }}
              className={TEXT_LINK}
            >
              <ImagePlus size={15} aria-hidden="true" /> Make a photo link for this client
            </Link>
          </p>

          <div className="mt-5 border-t border-line pt-5">
            <label className="input-label" htmlFor="status">
              Status
            </label>
            <select
              id="status"
              value={booking.status}
              disabled={save.isPending}
              onChange={(event) => {
                // Read now: React puts the old choice back until the change is saved.
                const status = event.target.value
                save.mutate(() => bookingAPI.adminUpdate(booking.id, { status }), {
                  onSuccess: () => toast.success('Status updated'),
                })
              }}
              className="input-field"
            >
              {Object.entries(STATUS_LABELS).map(([value, name]) => (
                <option key={value} value={value}>
                  {name}
                </option>
              ))}
            </select>
            <p className="mt-2 text-[13px] text-subtle">
              Clients are not told about a change here. If you cancel, message them.
            </p>
          </div>
        </div>

        <div>
          <h3 className="text-xl">Payments</h3>
          <dl className="mt-3 grid grid-cols-3 gap-2">
            {[
              ['Total', booking.totalPrice],
              ['Paid', booking.amountPaid],
              ['Left to pay', balance],
            ].map(([name, amount]) => (
              <div key={name} className="rounded-sm bg-surface-2 p-3">
                <dt className="text-xs text-subtle">{name}</dt>
                <dd className="mt-1 font-medium">{naira(amount)}</dd>
              </div>
            ))}
          </dl>

          <details className="mt-1">
            <summary className="inline-block cursor-pointer py-2 text-gold underline-offset-4 hover:underline">
              Change the total
            </summary>
            <form onSubmit={saveTotal} className="mt-2">
              <label className="input-label" htmlFor="totalPrice">
                New total (₦)
              </label>
              <div className="flex gap-3">
                <input
                  id="totalPrice"
                  name="totalPrice"
                  type="number"
                  min={0}
                  step="any"
                  required
                  defaultValue={booking.totalPrice}
                  aria-describedby="totalPrice-hint"
                  className="input-field"
                />
                <button type="submit" disabled={save.isPending} className="btn btn-ghost btn-sm min-h-11 shrink-0">
                  Save total
                </button>
              </div>
              <p id="totalPrice-hint" className="mt-2 text-[13px] text-subtle">
                For a discount, or something added after booking. The client’s page shows the new
                total, but they get no message about it.
              </p>
            </form>
          </details>

          <ul className="mt-3">
            {booking.payments.map((payment) => (
              <li key={payment.id} className="border-b border-line py-3">
                <p>
                  <span className="font-medium">{naira(payment.amount)}</span>{' '}
                  <span className="text-subtle">
                    {METHODS[payment.method]}, {formatBookingDate(payment.paidAt, 'd MMM yyyy')}
                    {payment.note && ` (${payment.note})`}
                  </span>
                </p>
                {removing === payment.id ? (
                  <p className="flex flex-wrap items-center gap-x-5 text-[13px]">
                    Remove this payment?
                    <button
                      type="button"
                      disabled={save.isPending}
                      onClick={() => save.mutate(() => bookingAPI.removePayment(booking.id, payment.id))}
                      className="min-h-9 text-danger hover:underline"
                    >
                      Yes, remove it
                    </button>
                    <button type="button" onClick={() => setRemoving(null)} className="min-h-9 hover:underline">
                      Keep it
                    </button>
                  </p>
                ) : (
                  <p className="flex flex-wrap gap-x-5 text-[13px]">
                    <a
                      href={whatsappLink(booking.guestPhone, receipt(payment))}
                      target="_blank"
                      rel="noreferrer noopener"
                      className={TEXT_LINK}
                    >
                      Send receipt on WhatsApp
                    </a>
                    <button
                      type="button"
                      onClick={() => setRemoving(payment.id)}
                      className="min-h-9 text-subtle hover:text-danger"
                    >
                      Remove
                    </button>
                  </p>
                )}
              </li>
            ))}
          </ul>

          {/* Keyed, so a recorded payment or a new total leaves a fresh form with what is left. */}
          <form
            key={`${booking.payments.length}-${booking.totalPrice}`}
            onSubmit={recordPayment}
            className="mt-5 grid gap-4"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="input-label" htmlFor="amount">
                  Amount received (₦)
                </label>
                <input
                  id="amount"
                  name="amount"
                  type="number"
                  min={1}
                  step="any"
                  required
                  defaultValue={balance || ''}
                  className="input-field"
                />
              </div>
              <div>
                <label className="input-label" htmlFor="paidAt">
                  Received on
                </label>
                <input
                  id="paidAt"
                  name="paidAt"
                  type="date"
                  required
                  max={studioToday()}
                  defaultValue={studioToday()}
                  className="input-field scheme-dark"
                />
              </div>
              <div>
                <label className="input-label" htmlFor="method">
                  Paid by
                </label>
                <select id="method" name="method" className="input-field">
                  {Object.entries(METHODS).map(([value, name]) => (
                    <option key={value} value={value}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="input-label" htmlFor="note">
                  Note (optional)
                </label>
                <input id="note" name="note" maxLength={200} className="input-field" />
              </div>
            </div>
            <label className="flex min-h-9 items-center gap-2">
              <input type="checkbox" name="sendReceipt" defaultChecked className="size-4 accent-gold" />
              Email the client a receipt
            </label>
            <button type="submit" disabled={save.isPending} className="btn btn-gold btn-sm min-h-11">
              Record payment
            </button>
          </form>

          <form onSubmit={saveNotes} className="mt-6 border-t border-line pt-5">
            <label className="input-label" htmlFor="adminNotes">
              Your notes (clients never see these)
            </label>
            <textarea
              id="adminNotes"
              name="adminNotes"
              rows={3}
              maxLength={2000}
              defaultValue={booking.adminNotes ?? ''}
              className="input-field resize-y"
            />
            <button type="submit" disabled={save.isPending} className="btn btn-ghost btn-sm mt-2 min-h-11">
              Save notes
            </button>
          </form>
        </div>
      </div>
    </Modal>
  )
}
