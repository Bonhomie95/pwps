// src/pages/BookingConfirmPage.jsx
import { useParams, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { CheckCircle, Calendar, Clock, Camera, ArrowRight } from 'lucide-react'
import { format } from 'date-fns'
import { bookingAPI } from '../lib/api'

export default function BookingConfirmPage() {
  const { ref } = useParams()
  const { data, isLoading } = useQuery({
    queryKey: ['booking-ref', ref],
    queryFn: () => bookingAPI.getByRef(ref).then(r => r.data),
  })
  const booking = data?.booking

  if (isLoading) return <div style={{ paddingTop: 200, display: 'flex', justifyContent: 'center' }}><div className="spinner" /></div>

  return (
    <div style={{ paddingTop: 100, minHeight: '100vh', display: 'flex', alignItems: 'center' }}>
      <div className="container" style={{ maxWidth: 600, paddingTop: 60, paddingBottom: 80 }}>
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.5 }}
          style={{ textAlign: 'center', marginBottom: 40 }}>
          <div style={{ width: 72, height: 72, borderRadius: '50%', background: 'var(--gold-muted)', border: '1px solid var(--gold)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
            <CheckCircle size={32} color="var(--gold)" />
          </div>
          <h1 className="display" style={{ fontSize: 48, marginBottom: 10 }}>
            Booking <em style={{ color: 'var(--gold)' }}>Confirmed!</em>
          </h1>
          <p style={{ fontSize: 15, color: 'var(--grey-light)' }}>We've sent confirmation details to your email.</p>
        </motion.div>

        {booking && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            style={{ background: 'var(--black-2)', border: '1px solid var(--black-5)', borderRadius: 8, overflow: 'hidden' }}>
            <div style={{ padding: '20px 24px', background: 'var(--gold-subtle)', borderBottom: '1px solid var(--black-5)', textAlign: 'center' }}>
              <p style={{ fontSize: 11, letterSpacing: '0.15em', textTransform: 'uppercase', color: 'var(--gold)', marginBottom: 8 }}>Booking Reference</p>
              <p style={{ fontFamily: 'var(--font-display)', fontSize: 40, letterSpacing: '0.1em', color: 'var(--gold)' }}>{booking.bookingRef}</p>
            </div>
            <div style={{ padding: '24px' }}>
              {[
                ['Service', booking.service?.name],
                ['Date', format(new Date(booking.scheduledDate), 'EEEE, MMMM d, yyyy')],
                ['Time', `${booking.startTime} – ${booking.endTime}`],
                ['Client', `${booking.guestFirstName} ${booking.guestLastName}`],
                ['Amount Due', `₦${Number(booking.totalPrice).toLocaleString()} (Pay at studio)`],
              ].map(([label, value]) => (
                <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--black-5)' }}>
                  <span style={{ fontSize: 13, color: 'var(--grey-light)' }}>{label}</span>
                  <span style={{ fontSize: 13, fontWeight: 500, color: label === 'Amount Due' ? 'var(--gold)' : 'var(--white)' }}>{value}</span>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}
          style={{ marginTop: 32, display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link to="/" className="btn btn-gold">Back to Home <ArrowRight size={14} /></Link>
          <Link to="/book" className="btn btn-outline">Book Another Shoot</Link>
        </motion.div>
      </div>
    </div>
  )
}
