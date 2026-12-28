// src/pages/AccountPage.jsx
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, Calendar, Clock, User } from 'lucide-react'
import { bookingAPI } from '../lib/api'
import { bookingTitle, formatBookingDate, naira } from '../lib/format'
import { STATUS_BADGE, STATUS_LABELS } from '../lib/bookingStatus'
import { useAuthStore } from '../store/authStore'
import PageMeta from '../components/ui/PageMeta'
import { PageLoader } from '../components/ui/Spinner'
import EmptyState from '../components/ui/EmptyState'

export default function AccountPage() {
  const user = useAuthStore((s) => s.user)

  const { data, isPending } = useQuery({
    queryKey: ['my-bookings'],
    queryFn: bookingAPI.getMine,
  })

  const bookings = data?.bookings ?? []

  // Compare on the UTC day so a session later today still counts as upcoming.
  const todayUTC = new Date()
  todayUTC.setUTCHours(0, 0, 0, 0)

  const isUpcoming = (booking) =>
    booking.status === 'CONFIRMED' && new Date(booking.scheduledDate) >= todayUTC

  const upcoming = bookings.filter(isUpcoming)
  const past = bookings.filter((booking) => !isUpcoming(booking))

  return (
    <div className="pt-25">
      <PageMeta title="My Account" />

      <div className="container-page max-w-4xl pb-20 pt-10">
        <motion.header
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-10 flex items-center gap-4"
        >
          <span className="flex size-13 shrink-0 items-center justify-center rounded-full border border-gold bg-gold/15">
            <User size={22} className="text-gold" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h1 className="truncate font-display text-3xl">
              {user?.firstName} {user?.lastName}
            </h1>
            <p className="truncate text-[13px] text-subtle">{user?.email}</p>
          </div>
        </motion.header>

        {isPending ? (
          <PageLoader label="Loading your bookings…" />
        ) : (
          <>
            <section className="mb-10">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-[26px]">Upcoming Sessions</h2>
                <Link to="/book" className="btn btn-gold btn-sm">
                  Book Another <ArrowRight size={13} />
                </Link>
              </div>

              {upcoming.length === 0 ? (
                <EmptyState
                  icon={Calendar}
                  title="No upcoming bookings"
                  description="Your next session will appear here once you book."
                  action={
                    <Link to="/book" className="btn btn-gold btn-sm">
                      Book your first session
                    </Link>
                  }
                />
              ) : (
                <ul className="grid gap-3">
                  {upcoming.map((booking) => (
                    <li
                      key={booking.id}
                      className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-gold/20 bg-surface px-6 py-5"
                    >
                      <div className="min-w-0">
                        <p className="mb-1 font-medium">{bookingTitle(booking)}</p>
                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-subtle">
                          <span className="flex items-center gap-1">
                            <Calendar size={12} aria-hidden="true" />
                            {formatBookingDate(booking.scheduledDate, 'EEE, MMM d, yyyy')}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock size={12} aria-hidden="true" />
                            {booking.startTime} – {booking.endTime}
                          </span>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 sm:justify-end">
                        <div className="sm:text-right">
                          <p className="font-medium text-gold">{naira(booking.totalPrice)}</p>
                          <p className="text-xs text-subtle">
                            {booking.amountPaid >= booking.totalPrice
                              ? 'Fully paid'
                              : booking.amountPaid > 0
                                ? `${naira(booking.totalPrice - booking.amountPaid)} left to pay`
                                : 'Your payment confirms it'}
                          </p>
                        </div>
                        <Link
                          to={`/booking/confirmed/${booking.bookingRef}`}
                          className="btn btn-outline btn-sm min-h-11"
                        >
                          {booking.canMove ? 'Pay or move' : 'Open'}
                        </Link>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {past.length > 0 && (
              <section>
                <h2 className="mb-5 font-display text-[26px]">Past Sessions</h2>
                <ul className="grid gap-2">
                  {past.map((booking) => (
                    <li
                      key={booking.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-surface px-6 py-4 opacity-75"
                    >
                      <div>
                        <p className="mb-0.5 text-sm">{bookingTitle(booking)}</p>
                        <p className="text-xs text-muted">
                          {formatBookingDate(booking.scheduledDate, 'MMM d, yyyy')} ·{' '}
                          {booking.startTime}
                        </p>
                      </div>
                      <span className={`badge ${STATUS_BADGE[booking.status] ?? 'badge-grey'} !text-[10px]`}>
                        {STATUS_LABELS[booking.status]}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}
      </div>
    </div>
  )
}
