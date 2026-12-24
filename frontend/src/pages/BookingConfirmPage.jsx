// src/pages/BookingConfirmPage.jsx
import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { ArrowRight, CheckCircle } from 'lucide-react'
import { bookingAPI } from '../lib/api'
import { bookingTitle, formatBookingDate, naira } from '../lib/format'
import PageMeta from '../components/ui/PageMeta'
import { PageLoader } from '../components/ui/Spinner'
import EmptyState from '../components/ui/EmptyState'

export default function BookingConfirmPage() {
  const { ref } = useParams()

  const { data, isPending, isError } = useQuery({
    queryKey: ['booking-ref', ref],
    queryFn: () => bookingAPI.getByRef(ref),
  })

  const booking = data?.booking

  if (isPending) return <PageLoader label="Loading your booking…" />

  if (isError || !booking) {
    return (
      <div className="container-page py-40">
        <EmptyState
          title="Booking not found"
          description={`We couldn't find a booking with the reference "${ref}". Please check the code in your confirmation email.`}
          action={
            <Link to="/book" className="btn btn-gold btn-sm">
              Make a booking
            </Link>
          }
        />
      </div>
    )
  }

  const rows = [
    ['Service', bookingTitle(booking)],
    ['Date', formatBookingDate(booking.scheduledDate)],
    ['Time', `${booking.startTime} – ${booking.endTime}`],
    ['Client', `${booking.guestFirstName} ${booking.guestLastName}`],
    ['Amount Due', `${naira(booking.totalPrice)} (Pay at studio)`],
  ]

  return (
    <div className="flex min-h-screen items-center pt-25">
      <PageMeta title={`Booking ${booking.bookingRef}`} />

      <div className="container-page max-w-xl pb-20 pt-15">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="mb-10 text-center"
        >
          <div className="mx-auto mb-5 flex size-18 items-center justify-center rounded-full border border-gold bg-gold/15">
            <CheckCircle size={32} className="text-gold" aria-hidden="true" />
          </div>
          <h1 className="display mb-2.5 text-5xl">
            Booking <em className="not-italic text-gold italic">Confirmed!</em>
          </h1>
          <p className="text-[15px] text-subtle">
            We&apos;ve sent the confirmation details to your email.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="panel overflow-hidden"
        >
          <div className="border-b border-line bg-gold/6 px-6 py-5 text-center">
            <p className="mb-2 text-[11px] uppercase tracking-[0.15em] text-gold">
              Booking Reference
            </p>
            <p className="font-display text-4xl tracking-[0.1em] text-gold">{booking.bookingRef}</p>
          </div>

          <dl className="p-6">
            {rows.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4 border-b border-line py-2.5 last:border-0">
                <dt className="text-[13px] text-subtle">{label}</dt>
                <dd
                  className={`text-right text-[13px] font-medium ${
                    label === 'Amount Due' ? 'text-gold' : 'text-cream'
                  }`}
                >
                  {value}
                </dd>
              </div>
            ))}
          </dl>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="mt-8 flex flex-wrap justify-center gap-3"
        >
          <Link to="/" className="btn btn-gold">
            Back to Home <ArrowRight size={14} />
          </Link>
          <Link to="/book" className="btn btn-outline">
            Book Another Shoot
          </Link>
        </motion.div>
      </div>
    </div>
  )
}
