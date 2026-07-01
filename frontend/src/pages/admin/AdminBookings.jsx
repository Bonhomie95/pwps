// src/pages/admin/AdminBookings.jsx
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { format } from 'date-fns'
import toast from 'react-hot-toast'
import { bookingAPI } from '../../lib/api'
import { ChevronDown } from 'lucide-react'

const STATUS_OPTIONS = ['CONFIRMED', 'COMPLETED', 'NO_SHOW', 'CANCELLED']
const statusColor = { CONFIRMED: 'badge-green', COMPLETED: 'badge-gold', NO_SHOW: 'badge-grey', CANCELLED: 'badge-red' }

export default function AdminBookings() {
  const [filter, setFilter] = useState('')
  const [page, setPage] = useState(1)
  const qc = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['admin-bookings', filter, page],
    queryFn: () => bookingAPI.adminGetAll({ status: filter || undefined, page, limit: 20 }).then(r => r.data),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, status }) => bookingAPI.adminUpdate(id, { status }).then(r => r.data),
    onSuccess: () => { qc.invalidateQueries(['admin-bookings']); toast.success('Status updated') },
    onError: () => toast.error('Update failed'),
  })

  const bookings = data?.bookings || []

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 }}>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 32 }}>Bookings</h1>
        <div style={{ display: 'flex', gap: 12 }}>
          {['', ...STATUS_OPTIONS].map(s => (
            <button key={s} onClick={() => { setFilter(s); setPage(1) }}
              style={{ padding: '8px 16px', borderRadius: 4, fontSize: 12, border: '1px solid', borderColor: filter === s ? 'var(--gold)' : 'var(--black-5)', background: filter === s ? 'var(--gold-muted)' : 'transparent', color: filter === s ? 'var(--gold)' : 'var(--grey-light)', cursor: 'pointer' }}>
              {s || 'All'}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><div className="spinner" /></div> : (
        <div style={{ background: 'var(--black-2)', border: '1px solid var(--black-5)', borderRadius: 8, overflow: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 800 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--black-5)' }}>
                {['Ref', 'Client', 'Phone', 'Service', 'Date', 'Time', 'Price', 'Status', 'Action'].map(h => (
                  <th key={h} style={{ padding: '12px 16px', textAlign: 'left', fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--grey-mid)', whiteSpace: 'nowrap' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {bookings.map(b => (
                <tr key={b.id} style={{ borderBottom: '1px solid var(--black-5)' }}>
                  <td style={{ padding: '12px 16px', fontSize: 13, color: 'var(--gold)', fontWeight: 500 }}>{b.bookingRef}</td>
                  <td style={{ padding: '12px 16px', fontSize: 13 }}>{b.guestFirstName} {b.guestLastName}</td>
                  <td style={{ padding: '12px 16px', fontSize: 13, color: 'var(--grey-light)' }}>{b.guestPhone}</td>
                  <td style={{ padding: '12px 16px', fontSize: 13, color: 'var(--grey-light)', maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{b.service?.name}</td>
                  <td style={{ padding: '12px 16px', fontSize: 13, whiteSpace: 'nowrap' }}>{format(new Date(b.scheduledDate), 'MMM d, yyyy')}</td>
                  <td style={{ padding: '12px 16px', fontSize: 13, color: 'var(--grey-light)' }}>{b.startTime}–{b.endTime}</td>
                  <td style={{ padding: '12px 16px', fontSize: 13, color: 'var(--gold)' }}>₦{Number(b.totalPrice).toLocaleString()}</td>
                  <td style={{ padding: '12px 16px' }}><span className={`badge ${statusColor[b.status]}`}>{b.status}</span></td>
                  <td style={{ padding: '12px 16px' }}>
                    <select value={b.status} onChange={e => updateMutation.mutate({ id: b.id, status: e.target.value })}
                      style={{ background: 'var(--black-4)', border: '1px solid var(--black-5)', color: 'var(--white)', borderRadius: 4, padding: '6px 10px', fontSize: 12, cursor: 'pointer' }}>
                      {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
              {bookings.length === 0 && <tr><td colSpan={9} style={{ padding: '40px', textAlign: 'center', color: 'var(--grey-mid)' }}>No bookings found</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {data?.totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 24 }}>
          {Array.from({ length: data.totalPages }, (_, i) => (
            <button key={i} onClick={() => setPage(i + 1)}
              style={{ width: 36, height: 36, borderRadius: 4, border: '1px solid', borderColor: page === i + 1 ? 'var(--gold)' : 'var(--black-5)', background: page === i + 1 ? 'var(--gold-muted)' : 'transparent', color: page === i + 1 ? 'var(--gold)' : 'var(--grey-light)', fontSize: 13, cursor: 'pointer' }}>
              {i + 1}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
