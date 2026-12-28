// src/pages/admin/AdminDashboard.jsx
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { CalendarDays, Clock, Hourglass, Mail, TrendingUp, Users } from 'lucide-react'
import { adminAPI } from '../../lib/api'
import { STATUS_BADGE, STATUS_LABELS } from '../../lib/bookingStatus'
import { bookingTitle, formatBookingDate, formatDate, naira, studioToday } from '../../lib/format'
import PageMeta from '../../components/ui/PageMeta'
import { PageLoader } from '../../components/ui/Spinner'

const sessions = (count) => `${count} ${count === 1 ? 'session' : 'sessions'}`

/** Named amounts, each also drawn as a bar against the largest of them. */
function BarList({ title, hint, rows }) {
  const largest = Math.max(1, ...rows.map((row) => row.value))

  return (
    <section className="panel p-5 sm:p-6">
      <h3 className="text-xl">{title}</h3>
      <p className="mt-1 text-[13px] text-subtle">{hint}</p>
      <ul className="mt-4 grid gap-4">
        {rows.map(({ name, value, figure, detail }) => (
          <li key={name}>
            <p className="flex justify-between gap-4 text-sm">
              <span>{name}</span>
              <span className="font-medium tabular-nums">{figure}</span>
            </p>
            <div
              aria-hidden="true"
              className="my-1.5 h-2.5 rounded-r-sm bg-gold-dark"
              style={{ width: `${(value / largest) * 100}%` }}
            />
            <p className="text-[13px] text-subtle">{detail}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Performance({ months, services, statuses }) {
  const ended = Object.entries(STATUS_LABELS)
    .filter(([status]) => statuses[status])
    .map(([status, label]) => `${statuses[status]} ${label.toLowerCase()}`)

  return (
    <section className="mb-10">
      <h2 className="mb-1 font-display text-2xl">Last Six Months</h2>
      <p className="mb-5 text-sm text-subtle">
        {ended.length > 0 ? `Sessions in these months: ${ended.join(', ')}.` : 'No sessions yet.'}
      </p>
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <BarList
          title="Money received"
          hint="Payments you recorded, in the month they came in."
          rows={[...months].reverse().map(({ month, received, booked, bookings }) => ({
            name: formatBookingDate(`${month}-01T00:00:00Z`, 'MMMM yyyy'),
            value: received,
            figure: naira(received),
            detail: bookings ? `${sessions(bookings)} worth ${naira(booked)}` : 'No sessions',
          }))}
        />
        {services.length > 0 && (
          <BarList
            title="Most booked services"
            hint="Sessions that took place or are booked. Cancelled and missed ones are left out."
            rows={services.map(({ name, value, bookings }) => ({
              name: name ?? 'Deleted service',
              value: bookings,
              figure: sessions(bookings),
              detail: `Worth ${naira(value)}`,
            }))}
          />
        )}
      </div>
    </section>
  )
}

export default function AdminDashboard() {
  const { data, isPending } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: adminAPI.getDashboard,
    // Numbers on this page go stale quickly; refresh them on return.
    staleTime: 60 * 1000,
  })

  const { data: performance } = useQuery({
    queryKey: ['admin-performance'],
    queryFn: adminAPI.getPerformance,
    staleTime: 60 * 1000,
  })

  const stats = data?.stats ?? {}
  const recent = data?.recentBookings ?? []

  const cards = [
    {
      icon: CalendarDays,
      label: "Today's Bookings",
      value: stats.todayBookings,
      accent: 'text-gold',
      to: `/admin/bookings?show=${studioToday()}`,
    },
    {
      icon: Clock,
      label: 'Upcoming',
      value: stats.upcomingBookings,
      accent: 'text-[#60a5fa]',
      to: '/admin/bookings',
    },
    {
      icon: TrendingUp,
      label: 'Received This Month',
      value: performance && naira(performance.months.at(-1).received),
      accent: 'text-success',
    },
    {
      icon: Hourglass,
      label: 'Still to Collect',
      value: performance && naira(performance.toCollect),
      accent: 'text-gold',
    },
    { icon: Users, label: 'Client Accounts', value: stats.totalClients, accent: 'text-[#a78bfa]' },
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
                  <p className={`mb-1 font-display text-[28px] font-light lining-nums ${accent}`}>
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

          {performance && <Performance {...performance} />}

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
                            {STATUS_LABELS[booking.status]}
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
