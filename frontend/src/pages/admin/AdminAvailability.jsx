// src/pages/admin/AdminAvailability.jsx
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { format, addDays } from 'date-fns'
import toast from 'react-hot-toast'
import { availabilityAPI, serviceAPI } from '../../lib/api'
import { Plus, Trash2, Save, Loader } from 'lucide-react'

const DAYS = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']

export default function AdminAvailability() {
  const [tab, setTab] = useState('hours')
  const [blockDate, setBlockDate] = useState('')
  const [blockReason, setBlockReason] = useState('')
  const [priceDate, setPriceDate] = useState('')
  const [priceTime, setPriceTime] = useState('')
  const [priceAmount, setPriceAmount] = useState('')
  const qc = useQueryClient()

  const { data: hoursData } = useQuery({ queryKey: ['working-hours'], queryFn: () => availabilityAPI.getHours().then(r => r.data) })
  const { data: blockedData } = useQuery({ queryKey: ['blocked-dates'], queryFn: () => availabilityAPI.getBlocked().then(r => r.data) })
  const { data: slotsData } = useQuery({
    queryKey: ['price-overrides', priceDate],
    queryFn: () => availabilityAPI.getPriceOverrides(priceDate).then(r => r.data),
    enabled: !!priceDate,
  })
  const { data: servicesData } = useQuery({ queryKey: ['services'], queryFn: () => serviceAPI.getAll().then(r => r.data) })

  const hours = hoursData?.hours || []
  const blocked = blockedData?.blocked || []
  const overrides = slotsData?.overrides || []
  const services = servicesData?.services || []

  const [workingHoursState, setWorkingHoursState] = useState(null)
  const currentHours = workingHoursState || hours

  const updateHoursMutation = useMutation({
    mutationFn: (data) => availabilityAPI.updateHours(data).then(r => r.data),
    onSuccess: () => { qc.invalidateQueries(['working-hours']); toast.success('Working hours updated') },
  })

  const addBlockedMutation = useMutation({
    mutationFn: () => availabilityAPI.addBlocked({ date: blockDate, reason: blockReason }).then(r => r.data),
    onSuccess: () => { qc.invalidateQueries(['blocked-dates']); setBlockDate(''); setBlockReason(''); toast.success('Date blocked') },
  })

  const removeBlockedMutation = useMutation({
    mutationFn: (id) => availabilityAPI.removeBlocked(id).then(r => r.data),
    onSuccess: () => { qc.invalidateQueries(['blocked-dates']); toast.success('Date unblocked') },
  })

  const setPriceOverrideMutation = useMutation({
    mutationFn: () => availabilityAPI.setPriceOverride({ date: priceDate, startTime: priceTime, price: Number(priceAmount) }).then(r => r.data),
    onSuccess: () => { qc.invalidateQueries(['price-overrides']); setPriceTime(''); setPriceAmount(''); toast.success('Price override set') },
  })

  const deletePriceOverride = useMutation({
    mutationFn: (id) => availabilityAPI.deletePriceOverride(id).then(r => r.data),
    onSuccess: () => { qc.invalidateQueries(['price-overrides']); toast.success('Override removed') },
  })

  const editHour = (dayOfWeek, field, value) => {
    const base = workingHoursState || hours
    setWorkingHoursState(base.map(h => h.dayOfWeek === dayOfWeek ? { ...h, [field]: value } : h))
  }

  const tabs = ['hours', 'blocked', 'pricing']

  return (
    <div>
      <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 32, marginBottom: 24 }}>Availability & Pricing</h1>

      <div style={{ display: 'flex', gap: 0, marginBottom: 32, borderBottom: '1px solid var(--black-5)' }}>
        {tabs.map(t => (
          <button key={t} onClick={() => setTab(t)} style={{
            padding: '12px 24px', fontSize: 13, textTransform: 'capitalize',
            borderBottom: `2px solid ${tab === t ? 'var(--gold)' : 'transparent'}`,
            color: tab === t ? 'var(--gold)' : 'var(--grey-light)',
            background: 'transparent', cursor: 'pointer', transition: 'all 0.2s',
          }}>{t === 'hours' ? 'Working Hours' : t === 'blocked' ? 'Block Dates' : 'Slot Pricing'}</button>
        ))}
      </div>

      {/* WORKING HOURS */}
      {tab === 'hours' && (
        <div style={{ maxWidth: 600 }}>
          <p style={{ fontSize: 14, color: 'var(--grey-light)', marginBottom: 24 }}>Set the studio's operating hours for each day of the week.</p>
          {currentHours.map(h => (
            <div key={h.dayOfWeek} style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '14px 0', borderBottom: '1px solid var(--black-5)' }}>
              <div style={{ width: 100 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                  <input type="checkbox" checked={h.isOpen} onChange={e => editHour(h.dayOfWeek, 'isOpen', e.target.checked)} style={{ accentColor: 'var(--gold)' }} />
                  <span style={{ fontSize: 14, color: h.isOpen ? 'var(--white)' : 'var(--grey-mid)' }}>{DAYS[h.dayOfWeek]}</span>
                </label>
              </div>
              {h.isOpen ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <input type="time" value={h.openTime} onChange={e => editHour(h.dayOfWeek, 'openTime', e.target.value)}
                    style={{ background: 'var(--black-3)', border: '1px solid var(--black-5)', color: 'var(--white)', padding: '7px 10px', borderRadius: 4, fontSize: 13 }} />
                  <span style={{ color: 'var(--grey-mid)', fontSize: 13 }}>to</span>
                  <input type="time" value={h.closeTime} onChange={e => editHour(h.dayOfWeek, 'closeTime', e.target.value)}
                    style={{ background: 'var(--black-3)', border: '1px solid var(--black-5)', color: 'var(--white)', padding: '7px 10px', borderRadius: 4, fontSize: 13 }} />
                </div>
              ) : <span style={{ fontSize: 13, color: 'var(--grey-mid)' }}>Closed</span>}
            </div>
          ))}
          <button onClick={() => updateHoursMutation.mutate({ hours: currentHours })} className="btn btn-gold" style={{ marginTop: 24 }} disabled={updateHoursMutation.isPending}>
            {updateHoursMutation.isPending ? <Loader size={15} style={{ animation: 'spin 1s linear infinite' }} /> : <><Save size={15} /> Save Hours</>}
          </button>
        </div>
      )}

      {/* BLOCKED DATES */}
      {tab === 'blocked' && (
        <div style={{ maxWidth: 600 }}>
          <p style={{ fontSize: 14, color: 'var(--grey-light)', marginBottom: 24 }}>Block specific dates — holidays, personal days, etc. Clients won't be able to book these dates.</p>
          <div style={{ display: 'flex', gap: 12, marginBottom: 24 }}>
            <input type="date" value={blockDate} onChange={e => setBlockDate(e.target.value)} className="input-field" style={{ flex: 1 }} min={format(addDays(new Date(), 1), 'yyyy-MM-dd')} />
            <input value={blockReason} onChange={e => setBlockReason(e.target.value)} className="input-field" style={{ flex: 2 }} placeholder="Reason (optional)" />
            <button onClick={() => addBlockedMutation.mutate()} className="btn btn-gold" disabled={!blockDate || addBlockedMutation.isPending}>Block</button>
          </div>
          <div style={{ display: 'grid', gap: 8 }}>
            {blocked.map(b => (
              <div key={b.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--black-2)', border: '1px solid var(--black-5)', borderRadius: 6, padding: '12px 16px' }}>
                <div>
                  <p style={{ fontSize: 14, fontWeight: 500 }}>{format(new Date(b.date), 'EEEE, MMMM d, yyyy')}</p>
                  {b.reason && <p style={{ fontSize: 12, color: 'var(--grey-mid)', marginTop: 2 }}>{b.reason}</p>}
                </div>
                <button onClick={() => removeBlockedMutation.mutate(b.id)} style={{ color: '#f87171', padding: '6px' }}><Trash2 size={15} /></button>
              </div>
            ))}
            {blocked.length === 0 && <p style={{ fontSize: 14, color: 'var(--grey-mid)', textAlign: 'center', padding: '32px 0' }}>No blocked dates</p>}
          </div>
        </div>
      )}

      {/* SLOT PRICING */}
      {tab === 'pricing' && (
        <div style={{ maxWidth: 700 }}>
          <p style={{ fontSize: 14, color: 'var(--grey-light)', marginBottom: 24 }}>Override the price for a specific time slot on a specific date. Leave blank to use the service's base price.</p>
          <div style={{ display: 'flex', gap: 12, marginBottom: 24, flexWrap: 'wrap' }}>
            <div>
              <label className="input-label">Date</label>
              <input type="date" value={priceDate} onChange={e => setPriceDate(e.target.value)} className="input-field" min={format(new Date(), 'yyyy-MM-dd')} />
            </div>
            <div>
              <label className="input-label">Time Slot</label>
              <input type="time" value={priceTime} onChange={e => setPriceTime(e.target.value)} className="input-field" step="3600" />
            </div>
            <div>
              <label className="input-label">Custom Price (₦)</label>
              <input type="number" value={priceAmount} onChange={e => setPriceAmount(e.target.value)} className="input-field" placeholder="e.g. 80000" />
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-end' }}>
              <button onClick={() => setPriceOverrideMutation.mutate()} className="btn btn-gold" disabled={!priceDate || !priceTime || !priceAmount}>
                Set Price
              </button>
            </div>
          </div>

          {priceDate && overrides.length > 0 && (
            <div>
              <p style={{ fontSize: 13, color: 'var(--grey-light)', marginBottom: 12 }}>Overrides for {format(new Date(priceDate), 'MMMM d, yyyy')}:</p>
              <div style={{ display: 'grid', gap: 8 }}>
                {overrides.map(o => (
                  <div key={o.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--black-2)', border: '1px solid var(--black-5)', borderRadius: 6, padding: '10px 16px' }}>
                    <span style={{ fontSize: 14 }}>{o.startTime} slot</span>
                    <span style={{ color: 'var(--gold)', fontWeight: 500 }}>₦{Number(o.price).toLocaleString()}</span>
                    <button onClick={() => deletePriceOverride.mutate(o.id)} style={{ color: '#f87171' }}><Trash2 size={14} /></button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
