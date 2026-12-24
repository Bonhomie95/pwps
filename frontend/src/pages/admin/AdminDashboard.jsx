// src/pages/admin/AdminDashboard.jsx
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { CalendarDays, Clock, Mail, TrendingUp, Users } from 'lucide-react'
import { adminAPI } from '../../lib/api'
import { bookingTitle, formatBookingDate, formatDate, naira } from '../../lib/format'
import PageMeta from '../../components/ui/PageMeta'
import { PageLoader } from '../../components/ui/Spinner'

const STATUS_BADGE = {
  CONFIRMED: 'badge-green',
  COMPLETED: 'badge-gold',
  NO_SHOW: 'badge-grey',
  CANCELLED: 'badge-red',
}

export default function AdminDashboard() {
  const { data, isPending } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: adminAPI.getDashboard,
    // Numbers on this page go stale quickly; refresh them on return.
    staleTime: 60 * 1000,
  })

  const stats = data?.stats ?? {}
  const recent = data?.recentBookings ?? []

  const cards = [
    { icon: CalendarDays, label: "Today's Bookings", value: stats.todayBookings, accent: 'text-gold' },
    { icon: Clock, label: 'Upcoming', value: stats.upcomingBookings, accent: 'text-[#60a5fa]' },
    {
      icon: TrendingUp,
      label: 'Month Revenue',
      value: stats.monthRevenue == null ? undefined : naira(stats.monthRevenue),
      accent: 'text-success',
    },
    { icon: Users, label: 'Total Clients', value: stats.totalClients, accent: 'text-[#a78bfa]' },
    {
      icon: Mail,
      label: 'Unread Inquiries',
      value: stats.unreadInquiries,
      accent: 'text-danger',
      to: '/admin/inquiries',
    },
  ]

  return (
    <div>
      <PageMeta title="Admin Dashboard" />

      <header className="mb-8">
        <h1 className="mb-1 font-display text-3xl">Dashboard</h1>
        <p className="text-sm text-subtle">{formatDate(new Date(), 'EEEE, MMMM d, yyyy')}</p>
      </header>

      {isPending ? (
        <PageLoader label="Loading dashboard…" />
      ) : (
        <>
          <div className="mb-10 grid grid-cols-[repeat(auto-fill,minmax(12rem,1fr))] gap-4">
            {cards.map(({ icon: Icon, label, value, accent, to }, index) => {
              const card = (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="h-full rounded-lg border border-line bg-surface p-5 transition-colors hover:border-line-strong"
                >
                  <Icon size={20} className={`mb-3 ${accent}`} aria-hidden="true" />
                  <p className={`mb-1 font-display text-[28px] font-light ${accent}`}>
                    {value ?? '—'}
                  </p>
                  <p className="text-xs text-subtle">{label}</p>
                </motion.div>
              )

              return to ? (
                <Link key={label} to={to} className="block">
                  {card}
                </Link>
              ) : (
                <div key={label}>{card}</div>
              )
            })}
          </div>

          <section>
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-display text-2xl">Recent Bookings</h2>
              <Link to="/admin/bookings" className="btn btn-ghost btn-sm">
                View all
              </Link>
            </div>

            <div className="panel overflow-x-auto">
              <table className="w-full min-w-[42rem] border-collapse">
                <thead>
                  <tr className="border-b border-line">
                    {['Ref', 'Client', 'Service', 'Date', 'Time', 'Status'].map((heading) => (
                      <th
                        key={heading}
                        scope="col"
                        className="px-4 py-3 text-left text-[11px] uppercase tracking-[0.08em] text-muted"
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {recent.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-sm text-muted">
                        No bookings yet
                      </td>
                    </tr>
                  ) : (
                    recent.map((booking) => (
                      <tr key={booking.id} className="border-b border-line last:border-0">
                        <td className="px-4 py-3 text-[13px] font-medium text-gold">
                          {booking.bookingRef}
                        </td>
                        <td className="px-4 py-3 text-[13px]">
                          {booking.guestFirstName} {booking.guestLastName}
                        </td>
                        <td className="px-4 py-3 text-[13px] text-subtle">
                          {bookingTitle(booking)}
                        </td>
                        <td className="px-4 py-3 text-[13px] text-subtle">
                          {formatBookingDate(booking.scheduledDate, 'MMM d, yyyy')}
                        </td>
                        <td className="px-4 py-3 text-[13px] text-subtle">{booking.startTime}</td>
                        <td className="px-4 py-3">
                          <span className={`badge ${STATUS_BADGE[booking.status] ?? 'badge-grey'}`}>
                            {booking.status.replace('_', ' ')}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  )
}
