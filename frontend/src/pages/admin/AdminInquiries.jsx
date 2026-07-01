// src/pages/admin/AdminInquiries.jsx
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { format } from 'date-fns'
import { inquiryAPI } from '../../lib/api'
import { Mail, MailOpen, ChevronDown } from 'lucide-react'

export default function AdminInquiries() {
  const [filter, setFilter] = useState('all')
  const qc = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['admin-inquiries', filter],
    queryFn: () => inquiryAPI.adminAll({ isRead: filter === 'unread' ? 'false' : filter === 'read' ? 'true' : undefined }).then(r => r.data),
  })

  const markRead = useMutation({
    mutationFn: (id) => inquiryAPI.markRead(id).then(r => r.data),
    onSuccess: () => qc.invalidateQueries(['admin-inquiries']),
  })

  const inquiries = data?.inquiries || []

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 32 }}>Inquiries</h1>
          {data?.unreadCount > 0 && <p style={{ fontSize: 13, color: 'var(--gold)', marginTop: 4 }}>{data.unreadCount} unread</p>}
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {['all', 'unread', 'read'].map(f => (
            <button key={f} onClick={() => setFilter(f)} style={{ padding: '8px 16px', borderRadius: 4, fontSize: 12, border: '1px solid', borderColor: filter === f ? 'var(--gold)' : 'var(--black-5)', background: filter === f ? 'var(--gold-muted)' : 'transparent', color: filter === f ? 'var(--gold)' : 'var(--grey-light)', cursor: 'pointer', textTransform: 'capitalize' }}>
              {f}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><div className="spinner" /></div> : (
        <div style={{ display: 'grid', gap: 12 }}>
          {inquiries.map(inq => (
            <div key={inq.id} style={{ background: 'var(--black-2)', border: `1px solid ${!inq.isRead ? 'rgba(212,175,55,0.2)' : 'var(--black-5)'}`, borderRadius: 8, padding: '20px 24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                    {inq.isRead ? <MailOpen size={16} color="var(--grey-mid)" /> : <Mail size={16} color="var(--gold)" />}
                    <span style={{ fontWeight: 500, fontSize: 15 }}>{inq.firstName} {inq.lastName}</span>
                    {!inq.isRead && <span className="badge badge-gold" style={{ fontSize: 10 }}>NEW</span>}
                    {inq.service && <span className="badge badge-grey" style={{ fontSize: 10 }}>{inq.service}</span>}
                  </div>
                  <div style={{ display: 'flex', gap: 16, fontSize: 12, color: 'var(--grey-mid)', marginBottom: 12 }}>
                    <span>{inq.email}</span>
                    {inq.phone && <span>{inq.phone}</span>}
                    <span>{format(new Date(inq.createdAt), 'MMM d, yyyy h:mm a')}</span>
                  </div>
                  {inq.subject && <p style={{ fontSize: 13, fontWeight: 500, marginBottom: 6 }}>{inq.subject}</p>}
                  <p style={{ fontSize: 13, color: 'var(--grey-light)', lineHeight: 1.6 }}>{inq.message}</p>
                </div>
                <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
                  {!inq.isRead && (
                    <button onClick={() => markRead.mutate(inq.id)} style={{ padding: '7px 14px', fontSize: 12, border: '1px solid var(--black-5)', borderRadius: 4, color: 'var(--grey-light)', cursor: 'pointer', background: 'transparent' }}>
                      Mark read
                    </button>
                  )}
                  <a href={`mailto:${inq.email}`} className="btn btn-gold" style={{ padding: '7px 14px', fontSize: 12 }}>Reply</a>
                </div>
              </div>
            </div>
          ))}
          {inquiries.length === 0 && <div style={{ textAlign: 'center', padding: 60, color: 'var(--grey-mid)' }}>No inquiries found</div>}
        </div>
      )}
    </div>
  )
}
