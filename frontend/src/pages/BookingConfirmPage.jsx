// src/pages/BookingConfirmPage.jsx — a booking's own page: what was booked, how to pay for
// it, and moving it to another day. Every email about the booking links here.
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { CalendarClock, CheckCircle, MessageCircle } from 'lucide-react'
import { apiErrorMessage, bookingAPI } from '../lib/api'
import { bookingTitle, formatBookingDate, naira } from '../lib/format'
import { useStudio } from '../lib/useStudio'
import { whatsappLink } from '../lib/whatsapp'
import SlotPicker from '../components/booking/SlotPicker'
import PageMeta from '../components/ui/PageMeta'
import Spinner, { PageLoader } from '../components/ui/Spinner'
import EmptyState from '../components/ui/EmptyState'
import ErrorState from '../components/ui/ErrorState'

/** Title in two parts (the second in gold) and the line under it. */
const headline = ({ status, amountPaid }, balance) => {
  if (status === 'CANCELLED') return ['Booking', 'Cancelled', 'Message us if this is a mistake.']
  if (status === 'NO_SHOW') return ['Session', 'Missed', 'Message us to arrange another day.']
  if (status === 'COMPLETED') return ['Session', 'Completed', 'Thank you for shooting with us.']
  if (balance === 0) return ['Booking', 'Confirmed', 'Your session is fully paid. See you soon.']
  if (amountPaid > 0) return ['Booking', 'Confirmed', `There is ${naira(balance)} left to pay.`]
  return ['Session', 'Reserved', 'Your payment confirms the booking. Get our payment details on WhatsApp.']
}

function MoveBooking({ booking }) {
  const [open, setOpen] = useState(false)
  const [when, setWhen] = useState({ date: null, slot: null })
  const [email, setEmail] = useState('')
  const queryClient = useQueryClient()

  const mutation = useMutation({
    mutationFn: () =>
      bookingAPI.move(booking.bookingRef, {
        email: email || undefined,
        scheduledDate: when.date,
        startTime: when.slot.startTime,
      }),
    onSuccess: ({ message }) => {
      setOpen(false)
      window.scrollTo({ top: 0 })
      toast.success(message)
    },
    onError: (error) => {
      if (error?.response?.status === 409) setWhen(({ date }) => ({ date, slot: null }))
    },
    // Moved or refused, the booking or the calendar on screen is now out of date.
    onSettled: () => {
      queryClient.invalidateQueries() // not returned: the action would last until all is reloaded
    },
  })

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="btn btn-ghost w-full">
        <CalendarClock size={16} aria-hidden="true" /> Move to another day
      </button>
    )
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        mutation.mutate()
      }}
      className="panel p-5 sm:p-6"
    >
      <h2 className="mb-1 font-display text-2xl">Move your session</h2>
      <p className="mb-5 text-[13px] text-subtle">Your price stays the same.</p>

      <SlotPicker
        serviceId={booking.service?.id}
        coverageHours={booking.package?.coverageHours}
        date={when.date}
        slot={when.slot}
        onChange={setWhen}
      />

      {!booking.isMine && (
        <div className="mt-6">
          <label className="input-label" htmlFor="move-email">
            The email you booked with
          </label>
          <input
            id="move-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="input-field"
          />
        </div>
      )}
      {mutation.isError && (
        <p role="alert" className="input-error mt-3 !text-sm">
          {apiErrorMessage(mutation.error)}
        </p>
      )}

      <div className="mt-6 flex items-center justify-between gap-4">
        <button type="button" onClick={() => setOpen(false)} className="btn btn-ghost btn-sm min-h-11">
          Cancel
        </button>
        <button type="submit" disabled={!when.slot || mutation.isPending} className="btn btn-gold min-w-40">
          {mutation.isPending ? <Spinner /> : 'Move Session'}
        </button>
      </div>
    </form>
  )
}

export default function BookingConfirmPage() {
  const { ref } = useParams()
  const studio = useStudio()

  const { data, isPending, error, refetch } = useQuery({
    queryKey: ['booking-ref', ref],
    queryFn: () => bookingAPI.getByRef(ref),
    staleTime: 0, // opened from an email days later, it must show today's balance
  })
  const booking = data?.booking

  if (isPending) return <PageLoader label="Loading your booking…" />

  if (!booking) {
    return (
      <div className="container-page py-40">
        {error?.response?.status === 404 ? (
          <EmptyState
            title="Booking not found"
            description={`We couldn't find a booking with the reference "${ref}". Please check the code in your confirmation email.`}
            action={
              <Link to="/book" className="btn btn-gold btn-sm">
                Make a booking
              </Link>
            }
          />
        ) : (
          <ErrorState message={apiErrorMessage(error)} onRetry={refetch} />
        )}
      </div>
    )
  }

  const date = formatBookingDate(booking.scheduledDate)
  const balance = Math.max(0, booking.totalPrice - booking.amountPaid)
  const active = booking.status === 'CONFIRMED'
  const [lead, accent, intro] = headline(booking, balance)

  const rows = [
    ['Service', bookingTitle(booking)],
    ...booking.extras.map((extra) => [
      'Extra',
      extra.quantity > 1 ? `${extra.name} × ${extra.quantity}` : extra.name,
    ]),
    ['Date', date],
    ['Time', `${booking.startTime} – ${booking.endTime}`],
    ['Client', `${booking.guestFirstName} ${booking.guestLastName}`],
    ['Total', naira(booking.totalPrice)],
    ...(booking.amountPaid > 0 ? [['Paid', naira(booking.amountPaid)]] : []),
    ...(active && booking.amountPaid > 0 ? [['Balance', naira(balance)]] : []),
  ]

  const paymentRequest = [
    'Hello, I would like to pay for my booking. Please send me your payment details.',
    '',
    `Reference: ${booking.bookingRef}`,
    `Service: ${bookingTitle(booking)}`,
    `Date: ${date}, ${booking.startTime}`,
    `Amount: ${naira(balance)}`,
    // Leaves the client a way back to this page in their own chat.
    `Booking page: ${window.location.href}`,
  ].join('\n')

  return (
    <div className="min-h-screen pt-25">
      <PageMeta title={`Booking ${booking.bookingRef}`} />

      <div className="container-page max-w-2xl pb-20 pt-12">
        <motion.header
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-10 text-center"
        >
          {active && (
            <div className="mx-auto mb-5 flex size-18 items-center justify-center rounded-full border border-gold bg-gold/15">
              <CheckCircle size={32} className="text-gold" aria-hidden="true" />
            </div>
          )}
          <h1 className="display mb-2.5 text-[clamp(2.5rem,8vw,3rem)]">
            {lead} <em className="not-italic text-gold italic">{accent}</em>
          </h1>
          <p className="text-[15px] text-subtle">{intro}</p>
        </motion.header>

        <div className="panel overflow-hidden">
          <div className="border-b border-line bg-gold/6 px-6 py-5 text-center">
            <p className="mb-2 text-[11px] uppercase tracking-[0.15em] text-gold">
              Booking Reference
            </p>
            <p className="font-display text-4xl tracking-[0.1em] text-gold">{booking.bookingRef}</p>
          </div>

          <dl className="p-6">
            {rows.map(([label, value]) => (
              <div
                key={`${label}-${value}`}
                className="flex justify-between gap-4 border-b border-line py-2.5 last:border-0 last:text-gold"
              >
                <dt className="text-[13px] text-subtle">{label}</dt>
                <dd className="text-right text-[13px] font-medium">{value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="mt-6 grid gap-3">
          {active && balance > 0 && (
            <a
              // The number loads separately; without it WhatsApp would ask who to write to.
              href={studio.whatsapp && whatsappLink(studio.whatsapp, paymentRequest)}
              target="_blank"
              rel="noreferrer noopener"
              className="btn btn-gold w-full px-4 text-center"
            >
              <MessageCircle size={16} aria-hidden="true" />
              {booking.amountPaid > 0 ? 'Pay the balance on WhatsApp' : 'Payment details on WhatsApp'}
            </a>
          )}

          {booking.canMove && <MoveBooking booking={booking} />}
          {active && (
            <p className="text-center text-[13px] text-subtle">
              {booking.canMove ? 'You can move' : 'Online, you can move'} a session up to{' '}
              {booking.moveNoticeDays} {booking.moveNoticeDays === 1 ? 'day' : 'days'} before it.
              {!booking.canMove && ' To change this one, please message us.'}
            </p>
          )}
        </div>

        <p className="mt-10 text-center text-[13px]">
          <Link to="/policies" className="text-gold underline-offset-4 hover:underline">
            Studio policies
          </Link>
          <span className="mx-3 text-line-strong" aria-hidden="true">|</span>
          <Link to="/book" className="text-gold underline-offset-4 hover:underline">
            Book another shoot
          </Link>
        </p>
      </div>
    </div>
  )
}
