// src/pages/admin/AdminDashboard.jsx
import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { format } from 'date-fns'
import { adminAPI } from '../../lib/api'
import { CalendarDays, Users, Mail, TrendingUp, Clock } from 'lucide-react'

export default function AdminDashboard() {
  const { data, isLoading } = useQuery({ queryKey: ['admin-dashboard'], queryFn: () => adminAPI.getDashboard().then(r => r.data) })
  const stats = data?.stats || {}
  const recent = data?.recentBookings || []

  const statCards = [
    { icon: CalendarDays, label: "Today's Bookings", value: stats.todayBookings ?? '—', color: 'var(--gold)' },
    { icon: Clock, label: 'Upcoming', value: stats.upcomingBookings ?? '—', color: '#60a5fa' },
    { icon: TrendingUp, label: 'Month Revenue', value: stats.monthRevenue ? `₦${Number(stats.monthRevenue).toLocaleString()}` : '—', color: '#34d399' },
    { icon: Users, label: 'Total Clients', value: stats.totalClients ?? '—', color: '#a78bfa' },
    { icon: Mail, label: 'Unread Inquiries', value: stats.unreadInquiries ?? '—', color: '#f87171' },
  ]

  return (
    <div>
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 32, marginBottom: 4 }}>Dashboard</h1>
        <p style={{ color: 'var(--grey-light)', fontSize: 14 }}>{format(new Date(), 'EEEE, MMMM d, yyyy')}</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 16, marginBottom: 40 }}>
        {statCards.map(({ icon: Icon, label, value, color }) => (
          <motion.div key={label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
            style={{ background: 'var(--black-2)', border: '1px solid var(--black-5)', borderRadius: 8, padding: '20px', transition: 'border-color 0.2s' }}
            onMouseEnter={e => e.currentTarget.style.borderColor = color}
            onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--black-5)'}>
            <Icon size={20} color={color} style={{ marginBottom: 12 }} />
            <p style={{ fontSize: 28, fontFamily: 'var(--font-display)', fontWeight: 300, marginBottom: 4, color }}>{value}</p>
            <p style={{ fontSize: 12, color: 'var(--grey-light)' }}>{label}</p>
          </motion.div>
        ))}
      </div>

      <div>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 24, marginBottom: 20 }}>Recent Bookings</h2>
        <div style={{ background: 'var(--black-2)', border: '1px solid var(--black-5)', borderRadius: 8, overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--black-5)' }}>
                {['Ref', 'Client', 'Service', 'Date', 'Time', 'Status'].map(h => (
                  <th key={h} style={{ padding: '12px 16px', textAlign: 'left', fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--grey-mid)' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {recent.map(b => (
                <tr key={b.id} style={{ borderBottom: '1px solid var(--black-5)' }}>
                  <td style={{ padding: '12px 16px', fontSize: 13, color: 'var(--gold)', fontWeight: 500 }}>{b.bookingRef}</td>
                  <td style={{ padding: '12px 16px', fontSize: 13 }}>{b.guestFirstName} {b.guestLastName}</td>
                  <td style={{ padding: '12px 16px', fontSize: 13, color: 'var(--grey-light)' }}>{b.service?.name}</td>
                  <td style={{ padding: '12px 16px', fontSize: 13, color: 'var(--grey-light)' }}>{format(new Date(b.scheduledDate), 'MMM d, yyyy')}</td>
                  <td style={{ padding: '12px 16px', fontSize: 13, color: 'var(--grey-light)' }}>{b.startTime}</td>
                  <td style={{ padding: '12px 16px' }}>
                    <span className={`badge badge-${b.status === 'CONFIRMED' ? 'green' : b.status === 'COMPLETED' ? 'gold' : 'grey'}`}>
                      {b.status}
                    </span>
                  </td>
                </tr>
              ))}
              {recent.length === 0 && <tr><td colSpan={6} style={{ padding: '32px', textAlign: 'center', color: 'var(--grey-mid)', fontSize: 14 }}>No bookings yet</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
