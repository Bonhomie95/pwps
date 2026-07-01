// src/pages/ContactPage.jsx
import { useMutation } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { Phone, Mail, MapPin, MessageCircle, Send, Loader } from 'lucide-react'
import { inquiryAPI } from '../lib/api'

export default function ContactPage() {
  const { register, handleSubmit, reset, formState: { errors } } = useForm()
  const mutation = useMutation({
    mutationFn: (data) => inquiryAPI.submit(data).then(r => r.data),
    onSuccess: () => { toast.success('Message sent! We\'ll be in touch soon.'); reset() },
    onError: () => toast.error('Failed to send. Please try again.'),
  })

  return (
    <div style={{ paddingTop: 100 }}>
      <section className="section-sm">
        <div className="container">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <span className="badge badge-gold" style={{ marginBottom: 16 }}>Get in Touch</span>
            <h1 className="display" style={{ fontSize: 'clamp(40px, 6vw, 72px)' }}>Contact <em style={{ color: 'var(--gold)' }}>Us</em></h1>
          </motion.div>
        </div>
      </section>

      <section className="section-sm">
        <div className="container">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: 64 }}>
            {/* Info */}
            <div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 28, marginBottom: 20 }}>Studio Information</h2>
              {[
                { icon: Phone, label: 'Phone', value: '+234 000 000 0000', href: 'tel:+234000000000' },
                { icon: Mail, label: 'Email', value: 'hello@princewhitestudio.com', href: 'mailto:hello@princewhitestudio.com' },
                { icon: MapPin, label: 'Location', value: 'Lagos, Nigeria', href: null },
              ].map(({ icon: Icon, label, value, href }) => (
                <div key={label} style={{ display: 'flex', gap: 16, marginBottom: 24 }}>
                  <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'var(--gold-subtle)', border: '1px solid var(--gold)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Icon size={18} color="var(--gold)" />
                  </div>
                  <div>
                    <p style={{ fontSize: 11, color: 'var(--grey-mid)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 4 }}>{label}</p>
                    {href ? <a href={href} style={{ fontSize: 15, color: 'var(--white)', transition: 'color 0.2s' }}>{value}</a>
                      : <p style={{ fontSize: 15 }}>{value}</p>}
                  </div>
                </div>
              ))}
              <a href="https://wa.me/234000000000" style={{ display: 'inline-flex', alignItems: 'center', gap: 10, background: 'rgba(37,211,102,0.1)', border: '1px solid rgba(37,211,102,0.3)', color: '#25d366', padding: '14px 24px', borderRadius: 4, fontSize: 14, marginTop: 8 }}>
                <MessageCircle size={18} /> Chat on WhatsApp
              </a>
            </div>

            {/* Form */}
            <div>
              <form onSubmit={handleSubmit(d => mutation.mutate(d))}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
                  <div><label className="input-label">First Name *</label><input {...register('firstName', { required: true })} className="input-field" placeholder="First name" />{errors.firstName && <p className="input-error">Required</p>}</div>
                  <div><label className="input-label">Last Name *</label><input {...register('lastName', { required: true })} className="input-field" placeholder="Last name" />{errors.lastName && <p className="input-error">Required</p>}</div>
                </div>
                <div style={{ marginBottom: 16 }}><label className="input-label">Email *</label><input {...register('email', { required: true })} type="email" className="input-field" placeholder="your@email.com" /></div>
                <div style={{ marginBottom: 16 }}><label className="input-label">Phone</label><input {...register('phone')} className="input-field" placeholder="+234 000 000 0000" /></div>
                <div style={{ marginBottom: 16 }}><label className="input-label">Service of Interest</label>
                  <select {...register('service')} className="input-field">
                    <option value="">Select a service...</option>
                    {['Wedding','Pre-Wedding','Birthday','Model Shoot','Corporate','Maternity','Graduation','Music Video','Private Jet Set','Fashion Editorial'].map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div style={{ marginBottom: 24 }}><label className="input-label">Message *</label><textarea {...register('message', { required: true, minLength: 10 })} className="input-field" rows={5} placeholder="Tell us about your shoot idea..." style={{ resize: 'vertical' }} />{errors.message && <p className="input-error">Please write a message</p>}</div>
                <button type="submit" className="btn btn-gold" disabled={mutation.isPending} style={{ width: '100%', justifyContent: 'center' }}>
                  {mutation.isPending ? <Loader size={16} style={{ animation: 'spin 1s linear infinite' }} /> : <><Send size={16} /> Send Message</>}
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
