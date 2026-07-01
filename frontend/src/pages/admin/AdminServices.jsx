// src/pages/admin/AdminServices.jsx
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { Plus, Edit2, Trash2, X, Save, Loader } from 'lucide-react'
import { serviceAPI } from '../../lib/api'

export default function AdminServices() {
  const [modal, setModal] = useState(null) // null | 'create' | service object
  const qc = useQueryClient()
  const { register, handleSubmit, reset, setValue } = useForm()

  const { data } = useQuery({ queryKey: ['admin-services'], queryFn: () => serviceAPI.adminAll().then(r => r.data) })
  const services = data?.services || []

  const openCreate = () => { reset({}); setModal('create') }
  const openEdit = (s) => { reset(s); setValue('basePrice', s.basePrice); setModal(s) }

  const saveMutation = useMutation({
    mutationFn: (d) => modal === 'create' ? serviceAPI.create(d).then(r => r.data) : serviceAPI.update(modal.id, d).then(r => r.data),
    onSuccess: () => { qc.invalidateQueries(['admin-services']); qc.invalidateQueries(['services']); toast.success(modal === 'create' ? 'Service created' : 'Service updated'); setModal(null) },
    onError: () => toast.error('Failed to save'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id) => serviceAPI.delete(id).then(r => r.data),
    onSuccess: () => { qc.invalidateQueries(['admin-services']); toast.success('Service deactivated') },
  })

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 }}>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 32 }}>Services</h1>
        <button onClick={openCreate} className="btn btn-gold" style={{ padding: '10px 20px' }}><Plus size={16} /> Add Service</button>
      </div>

      <div style={{ display: 'grid', gap: 12 }}>
        {services.map(s => (
          <div key={s.id} style={{ background: 'var(--black-2)', border: '1px solid var(--black-5)', borderRadius: 8, padding: '20px 24px', display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 4 }}>
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 20 }}>{s.name}</h3>
                {!s.isActive && <span className="badge badge-grey" style={{ fontSize: 10 }}>INACTIVE</span>}
              </div>
              <p style={{ fontSize: 13, color: 'var(--grey-light)', marginBottom: 4 }}>{s.description}</p>
              <p style={{ fontSize: 15, color: 'var(--gold)', fontWeight: 500 }}>₦{Number(s.basePrice).toLocaleString()}</p>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={() => openEdit(s)} style={{ padding: '8px', color: 'var(--grey-light)', border: '1px solid var(--black-5)', borderRadius: 4 }}><Edit2 size={15} /></button>
              <button onClick={() => { if (confirm('Deactivate this service?')) deleteMutation.mutate(s.id) }} style={{ padding: '8px', color: '#f87171', border: '1px solid rgba(248,113,113,0.3)', borderRadius: 4 }}><Trash2 size={15} /></button>
            </div>
          </div>
        ))}
      </div>

      {/* Modal */}
      {modal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', zIndex: 500, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div style={{ background: 'var(--black-2)', border: '1px solid var(--black-5)', borderRadius: 8, padding: 32, width: '100%', maxWidth: 500 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 24 }}>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 24 }}>{modal === 'create' ? 'Add Service' : 'Edit Service'}</h2>
              <button onClick={() => setModal(null)}><X size={20} color="var(--grey-light)" /></button>
            </div>
            <form onSubmit={handleSubmit(d => saveMutation.mutate(d))}>
              <div style={{ marginBottom: 16 }}><label className="input-label">Service Name</label><input {...register('name', { required: true })} className="input-field" placeholder="e.g. Wedding Photography" /></div>
              <div style={{ marginBottom: 16 }}><label className="input-label">Description</label><textarea {...register('description')} className="input-field" rows={3} style={{ resize: 'vertical' }} /></div>
              <div style={{ marginBottom: 16 }}><label className="input-label">Base Price (₦)</label><input {...register('basePrice', { required: true, valueAsNumber: true })} type="number" className="input-field" placeholder="50000" /></div>
              <div style={{ marginBottom: 24 }}><label className="input-label">Sort Order</label><input {...register('sortOrder', { valueAsNumber: true })} type="number" className="input-field" placeholder="0" /></div>
              {modal !== 'create' && (
                <div style={{ marginBottom: 24, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input {...register('isActive')} type="checkbox" id="isActive" style={{ accentColor: 'var(--gold)' }} />
                  <label htmlFor="isActive" style={{ fontSize: 14 }}>Active (visible to clients)</label>
                </div>
              )}
              <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
                <button type="button" onClick={() => setModal(null)} className="btn btn-ghost" style={{ padding: '10px 20px' }}>Cancel</button>
                <button type="submit" className="btn btn-gold" disabled={saveMutation.isPending}>
                  {saveMutation.isPending ? <Loader size={15} style={{ animation: 'spin 1s linear infinite' }} /> : <><Save size={15} /> Save</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
