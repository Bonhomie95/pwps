// src/pages/admin/AdminSettings.jsx
import { useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { adminAPI } from '../../lib/api'
import { Save, Loader } from 'lucide-react'

const FIELDS = [
  { key: 'studio_name', label: 'Studio Name' },
  { key: 'studio_tagline', label: 'Tagline' },
  { key: 'studio_phone', label: 'Phone Number' },
  { key: 'studio_email', label: 'Public Email' },
  { key: 'studio_whatsapp', label: 'WhatsApp Number' },
  { key: 'studio_address', label: 'Address' },
  { key: 'studio_instagram', label: 'Instagram URL' },
  { key: 'studio_facebook', label: 'Facebook URL' },
  { key: 'studio_twitter', label: 'Twitter/X URL' },
  { key: 'booking_advance_days', label: 'Min booking advance (days)', type: 'number' },
  { key: 'booking_max_future_days', label: 'Max future booking (days)', type: 'number' },
]

export default function AdminSettings() {
  const qc = useQueryClient()
  const { data } = useQuery({ queryKey: ['admin-settings'], queryFn: () => adminAPI.getSettings().then(r => r.data) })
  const { register, handleSubmit, reset } = useForm()

  useEffect(() => { if (data?.settings) reset(data.settings) }, [data])

  const saveMutation = useMutation({
    mutationFn: (values) => adminAPI.updateSettings(values).then(r => r.data),
    onSuccess: () => { qc.invalidateQueries(['admin-settings']); toast.success('Settings saved') },
    onError: () => toast.error('Save failed'),
  })

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 }}>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 32 }}>Site Settings</h1>
        <button onClick={handleSubmit(d => saveMutation.mutate(d))} className="btn btn-gold" disabled={saveMutation.isPending}>
          {saveMutation.isPending ? <Loader size={15} style={{ animation: 'spin 1s linear infinite' }} /> : <><Save size={15} /> Save Settings</>}
        </button>
      </div>

      <div style={{ maxWidth: 640, background: 'var(--black-2)', border: '1px solid var(--black-5)', borderRadius: 8, padding: 32 }}>
        <div style={{ display: 'grid', gap: 20 }}>
          {FIELDS.map(({ key, label, type }) => (
            <div key={key}>
              <label className="input-label">{label}</label>
              <input {...register(key)} type={type || 'text'} className="input-field" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
