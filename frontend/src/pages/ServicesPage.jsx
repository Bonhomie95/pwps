// src/pages/ServicesPage.jsx
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import { serviceAPI } from '../lib/api'

export default function ServicesPage() {
  const { data, isLoading } = useQuery({ queryKey: ['services'], queryFn: () => serviceAPI.getAll().then(r => r.data) })
  const services = data?.services || []

  return (
    <div style={{ paddingTop: 100 }}>
      <section className="section-sm">
        <div className="container">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <span className="badge badge-gold" style={{ marginBottom: 16 }}>What We Offer</span>
            <h1 className="display" style={{ fontSize: 'clamp(40px, 6vw, 72px)', marginBottom: 16 }}>Our <em style={{ color: 'var(--gold)' }}>Services</em></h1>
            <p style={{ fontSize: 16, color: 'var(--grey-light)', maxWidth: 560, lineHeight: 1.7 }}>Every session crafted with precision, passion, and artistry. Prices are starting rates — final quote based on requirements.</p>
          </motion.div>
        </div>
      </section>
      <section className="section-sm">
        <div className="container">
          {isLoading ? <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><div className="spinner" /></div> : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 2 }}>
              {services.map((s, i) => (
                <motion.div key={s.id} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.06 }}
                  style={{ padding: '32px', background: 'var(--black-2)', border: '1px solid var(--black-5)', transition: 'all 0.2s' }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--gold)'; e.currentTarget.style.background = 'var(--black-3)' }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--black-5)'; e.currentTarget.style.background = 'var(--black-2)' }}>
                  <p style={{ fontSize: 11, color: 'var(--gold)', letterSpacing: '0.15em', textTransform: 'uppercase', marginBottom: 12 }}>0{i + 1}</p>
                  <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 400, marginBottom: 12 }}>{s.name}</h3>
                  <p style={{ fontSize: 13, color: 'var(--grey-light)', lineHeight: 1.7, marginBottom: 24, flex: 1 }}>{s.description}</p>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 20, borderTop: '1px solid var(--black-5)' }}>
                    <div>
                      <p style={{ fontSize: 11, color: 'var(--grey-mid)', marginBottom: 2 }}>Starting from</p>
                      <p style={{ fontSize: 20, color: 'var(--gold)', fontWeight: 500 }}>₦{Number(s.basePrice).toLocaleString()}</p>
                    </div>
                    <Link to={`/book?service=${s.id}`} className="btn btn-gold" style={{ padding: '10px 20px', fontSize: 12 }}>
                      Book Now <ArrowRight size={14} />
                    </Link>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </section>
      <section style={{ padding: '80px 0', background: 'var(--black-2)', borderTop: '1px solid var(--black-5)' }}>
        <div className="container" style={{ textAlign: 'center' }}>
          <h2 className="display" style={{ fontSize: 40, marginBottom: 12 }}>Not sure what you need?</h2>
          <p style={{ fontSize: 15, color: 'var(--grey-light)', maxWidth: 480, margin: '0 auto 28px' }}>Send us a message and we'll help you choose the perfect package.</p>
          <Link to="/contact" className="btn btn-outline">Get in Touch</Link>
        </div>
      </section>
    </div>
  )
}
