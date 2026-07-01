// src/pages/AboutPage.jsx
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { Camera, Star, Award, Users, ArrowRight } from 'lucide-react'

export default function AboutPage() {
  return (
    <div style={{ paddingTop: 100 }}>
      <section className="section-sm">
        <div className="container">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <span className="badge badge-gold" style={{ marginBottom: 16 }}>Our Story</span>
            <h1 className="display" style={{ fontSize: 'clamp(40px, 6vw, 80px)', maxWidth: 700 }}>
              A Studio Built for <em style={{ color: 'var(--gold)' }}>Excellence</em>
            </h1>
          </motion.div>
        </div>
      </section>

      <section className="section-sm">
        <div className="container">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 64, alignItems: 'center' }}>
            <motion.div initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}>
              <div style={{ background: 'var(--black-2)', border: '1px solid var(--black-5)', borderRadius: 8, aspectRatio: '4/5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Camera size={60} color="var(--gold)" style={{ opacity: 0.4 }} />
              </div>
            </motion.div>
            <motion.div initial={{ opacity: 0, x: 20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}>
              <h2 className="display" style={{ fontSize: 40, marginBottom: 20 }}>Prince White Photography Studio</h2>
              <p style={{ fontSize: 15, color: 'var(--grey-light)', lineHeight: 1.8, marginBottom: 16 }}>
                Founded with a vision to redefine visual storytelling in Lagos, Prince White Photography Studio has grown into one of Nigeria's most sought-after photography and content creation spaces.
              </p>
              <p style={{ fontSize: 15, color: 'var(--grey-light)', lineHeight: 1.8, marginBottom: 24 }}>
                Our studio is more than a set — it's a full-scale content house equipped with multiple themed sets, professional lighting rigs, and a team obsessed with perfection.
              </p>
              <div className="gold-line" />
              <p style={{ fontSize: 15, color: 'var(--grey-light)', lineHeight: 1.8 }}>
                Every shoot we do is approached with the same intensity: meticulous attention to light, composition, and the unique story of every client we work with.
              </p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Private Jet Set Feature */}
      <section style={{ background: 'var(--black-2)', borderTop: '1px solid var(--black-5)', borderBottom: '1px solid var(--black-5)', padding: '80px 0' }}>
        <div className="container">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} style={{ textAlign: 'center', maxWidth: 720, margin: '0 auto 60px' }}>
            <Star size={28} color="var(--gold)" style={{ margin: '0 auto 16px' }} />
            <h2 className="display" style={{ fontSize: 'clamp(32px, 5vw, 56px)', marginBottom: 16 }}>
              The Signature <em style={{ color: 'var(--gold)' }}>Private Jet Set</em>
            </h2>
            <p style={{ fontSize: 16, color: 'var(--grey-light)', lineHeight: 1.7 }}>
              Nigeria's most iconic studio set. A meticulously recreated private jet interior — complete with plush leather seating, overhead panels, porthole windows, and ambient lighting — available for photography, music videos, content creation, and brand shoots.
            </p>
          </motion.div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 2 }}>
            {['Leather cabin seating', 'Authentic overhead panels', 'Porthole window lighting', 'Removable prop luggage', 'Full aisle walkway', 'Custom ambient lighting'].map((feat, i) => (
              <motion.div key={feat} initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }}
                style={{ padding: '24px', background: 'var(--black-3)', border: '1px solid var(--black-5)', textAlign: 'center' }}>
                <p style={{ fontSize: 13, color: 'var(--gold)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>{feat}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="section">
        <div className="container">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} style={{ marginBottom: 48 }}>
            <h2 className="display" style={{ fontSize: 'clamp(32px, 4vw, 52px)' }}>What We Stand For</h2>
          </motion.div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 2 }}>
            {[
              { icon: Camera, title: 'Technical Mastery', body: 'Every camera angle, every lighting setup, every edit — executed with professional precision.' },
              { icon: Star, title: 'Artistic Vision', body: 'We don\'t just document moments. We craft images that tell a story and evoke emotion.' },
              { icon: Users, title: 'Client Experience', body: 'From booking to delivery, your experience with us is as premium as the final product.' },
              { icon: Award, title: 'Studio Quality', body: 'World-class equipment, premium sets, and a curated space built for extraordinary results.' },
            ].map(({ icon: Icon, title, body }) => (
              <div key={title} style={{ padding: '32px', background: 'var(--black-2)', border: '1px solid var(--black-5)' }}>
                <Icon size={24} color="var(--gold)" style={{ marginBottom: 16 }} />
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 22, marginBottom: 10 }}>{title}</h3>
                <p style={{ fontSize: 13, color: 'var(--grey-light)', lineHeight: 1.7 }}>{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section style={{ padding: '80px 0', textAlign: 'center' }}>
        <div className="container">
          <h2 className="display" style={{ fontSize: 40, marginBottom: 16 }}>Ready to Work Together?</h2>
          <p style={{ fontSize: 15, color: 'var(--grey-light)', maxWidth: 460, margin: '0 auto 32px' }}>Book your session or reach out with any questions. We'd love to create something iconic with you.</p>
          <div style={{ display: 'flex', gap: 16, justifyContent: 'center' }}>
            <Link to="/book" className="btn btn-gold">Book a Shoot <ArrowRight size={14} /></Link>
            <Link to="/contact" className="btn btn-outline">Contact Us</Link>
          </div>
        </div>
      </section>
    </div>
  )
}
