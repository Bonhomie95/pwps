// src/pages/AccountPage.jsx
import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { format } from 'date-fns'
import { Link } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import { bookingAPI } from '../lib/api'
import { Calendar, Clock, User, ArrowRight } from 'lucide-react'

const statusColor = { CONFIRMED: 'badge-green', COMPLETED: 'badge-gold', NO_SHOW: 'badge-grey', CANCELLED: 'badge-red' }

export default function AccountPage() {
  const { user } = useAuthStore()
  const { data, isLoading } = useQuery({ queryKey: ['my-bookings'], queryFn: () => bookingAPI.getMine().then(r => r.data) })
  const bookings = data?.bookings || []
  const upcoming = bookings.filter(b => b.status === 'CONFIRMED' && new Date(b.scheduledDate) >= new Date())
  const past = bookings.filter(b => b.status !== 'CONFIRMED' || new Date(b.scheduledDate) < new Date())

  return (
    <div style={{ paddingTop: 100 }}>
      <div className="container" style={{ maxWidth: 860, paddingTop: 40, paddingBottom: 80 }}>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} style={{ marginBottom: 40 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 8 }}>
            <div style={{ width: 52, height: 52, borderRadius: '50%', background: 'var(--gold-muted)', border: '1px solid var(--gold)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <User size={22} color="var(--gold)" />
            </div>
            <div>
              <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 32 }}>{user?.firstName} {user?.lastName}</h1>
              <p style={{ fontSize: 13, color: 'var(--grey-light)' }}>{user?.email}</p>
            </div>
          </div>
        </motion.div>

        {isLoading ? <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><div className="spinner" /></div> : (
          <>
            {/* Upcoming */}
            <div style={{ marginBottom: 40 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 26 }}>Upcoming Sessions</h2>
                <Link to="/book" className="btn btn-gold" style={{ padding: '10px 20px', fontSize: 12 }}>Book Another <ArrowRight size={13} /></Link>
              </div>
              {upcoming.length === 0 ? (
                <div style={{ background: 'var(--black-2)', border: '1px solid var(--black-5)', borderRadius: 8, padding: '40px', textAlign: 'center', color: 'var(--grey-mid)' }}>
                  <Calendar size={32} style={{ marginBottom: 12, opacity: 0.4 }} />
                  <p style={{ marginBottom: 8 }}>No upcoming bookings</p>
                  <Link to="/book" style={{ fontSize: 14, color: 'var(--gold)' }}>Book your first session →</Link>
                </div>
              ) : (
                <div style={{ display: 'grid', gap: 12 }}>
                  {upcoming.map(b => (
                    <div key={b.id} style={{ background: 'var(--black-2)', border: '1px solid rgba(212,175,55,0.2)', borderRadius: 8, padding: '20px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
                      <div>
                        <p style={{ fontWeight: 500, marginBottom: 4 }}>{b.service?.name}</p>
                        <div style={{ display: 'flex', gap: 16, fontSize: 13, color: 'var(--grey-light)' }}>
                          <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Calendar size={12} />{format(new Date(b.scheduledDate), 'EEE, MMM d, yyyy')}</span>
                          <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Clock size={12} />{b.startTime} – {b.endTime}</span>
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <p style={{ color: 'var(--gold)', fontWeight: 500, marginBottom: 6 }}>₦{Number(b.totalPrice).toLocaleString()}</p>
                        <span className="badge badge-green" style={{ fontSize: 10 }}>CONFIRMED</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Past */}
            {past.length > 0 && (
              <div>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 26, marginBottom: 20 }}>Past Sessions</h2>
                <div style={{ display: 'grid', gap: 8 }}>
                  {past.map(b => (
                    <div key={b.id} style={{ background: 'var(--black-2)', border: '1px solid var(--black-5)', borderRadius: 8, padding: '16px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', opacity: 0.7 }}>
                      <div>
                        <p style={{ fontSize: 14, marginBottom: 2 }}>{b.service?.name}</p>
                        <p style={{ fontSize: 12, color: 'var(--grey-mid)' }}>{format(new Date(b.scheduledDate), 'MMM d, yyyy')} · {b.startTime}</p>
                      </div>
                      <span className={`badge ${statusColor[b.status] || 'badge-grey'}`} style={{ fontSize: 10 }}>{b.status}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
