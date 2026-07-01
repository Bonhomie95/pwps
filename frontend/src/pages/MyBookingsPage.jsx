// src/pages/MyBookingsPage.jsx
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { format } from 'date-fns'
import { Calendar, Clock, Tag } from 'lucide-react'
import { bookingAPI } from '../lib/api.js'
import useAuthStore from '../store/auth.store.js'

const STATUS_COLORS = {
  CONFIRMED: { bg: 'rgba(16,185,129,0.1)', color: '#10b981', label: 'Confirmed' },
  COMPLETED: { bg: 'rgba(212,175,55,0.1)', color: '#d4af37', label: 'Completed' },
  NO_SHOW:   { bg: 'rgba(239,68,68,0.1)', color: '#ef4444', label: 'No Show' },
  CANCELLED: { bg: 'rgba(100,100,100,0.1)', color: '#666', label: 'Cancelled' },
}

export default function MyBookingsPage() {
  const { user } = useAuthStore()
  const { data, isLoading } = useQuery({ queryKey: ['my-bookings'], queryFn: () => bookingAPI.getMine().then(r => r.data) })
  const bookings = data?.bookings || []

  return (
    <div style={{ minHeight: '100vh', paddingBottom: 80 }}>
      <div style={{ background: 'var(--black-2)', borderBottom: '1px solid var(--black-5)', padding: '60px 40px 40px' }}>
        <div className="container">
          <div style={{ fontSize: 11, letterSpacing: '0.2em', textTransform: 'uppercase', color: 'var(--gold)', marginBottom: 8 }}>Account</div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 48, fontWeight: 300 }}>My Bookings</h1>
          <p style={{ color: 'var(--grey-light)', marginTop: 8 }}>Welcome back, {user?.firstName}</p>
        </div>
      </div>
      <div className="container" style={{ paddingTop: 48 }}>
        {isLoading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><div className="spinner" /></div>
        ) : bookings.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 80 }}>
            <p style={{ color: 'var(--grey-light)', marginBottom: 24 }}>You have no bookings yet.</p>
            <Link to="/book" className="btn btn-gold">Book a Session</Link>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {bookings.map(booking => {
              const status = STATUS_COLORS[booking.status]
              return (
                <div key={booking.id} style={{ background: 'var(--black-2)', border: '1px solid var(--black-5)', borderRadius: 'var(--radius-lg)', padding: 24, display: 'flex', gap: 24, flexWrap: 'wrap', alignItems: 'flex-start' }}>
                  <div style={{ flex: 1, minWidth: 200 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                      <span style={{ fontFamily: 'var(--font-body)', fontWeight: 600, fontSize: 13, letterSpacing: '0.08em', color: 'var(--gold)' }}>#{booking.bookingRef}</span>
                      <span style={{ fontSize: 11, padding: '3px 10px', borderRadius: 2, fontWeight: 500, letterSpacing: '0.05em', background: status.bg, color: status.color }}>{status.label}</span>
                    </div>
                    <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 400, marginBottom: 12 }}>{booking.service?.name}</h3>
                    <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--grey-light)' }}>
                        <Calendar size={14} style={{ color: 'var(--gold)' }} />
                        {format(new Date(booking.scheduledDate), 'EEE, MMM d, yyyy')}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--grey-light)' }}>
                        <Clock size={14} style={{ color: 'var(--gold)' }} />
                        {booking.startTime} – {booking.endTime}
                      </div>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 22, fontWeight: 500, color: 'var(--gold)' }}>₦{Number(booking.totalPrice).toLocaleString()}</div>
                    <div style={{ fontSize: 12, color: 'var(--grey-mid)', marginTop: 4 }}>Pay at studio</div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
