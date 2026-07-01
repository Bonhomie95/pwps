// src/pages/HomePage.jsx
import { useQuery } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, Play, Star, Camera } from 'lucide-react'
import { galleryAPI, serviceAPI } from '../lib/api'

const fadeUp = { hidden: { opacity: 0, y: 30 }, show: { opacity: 1, y: 0 } }
const stagger = { show: { transition: { staggerChildren: 0.12 } } }

export default function HomePage() {
  const navigate = useNavigate()

  const { data: categoriesData } = useQuery({
    queryKey: ['categories'],
    queryFn: () => galleryAPI.getCategories().then(r => r.data),
  })
  const { data: featuredData } = useQuery({
    queryKey: ['featured-media'],
    queryFn: () => galleryAPI.getFeatured().then(r => r.data),
  })
  const { data: servicesData } = useQuery({
    queryKey: ['services'],
    queryFn: () => serviceAPI.getAll().then(r => r.data),
  })

  const categories = categoriesData?.categories || []
  const featured = featuredData?.media || []
  const services = servicesData?.services?.slice(0, 6) || []

  const goToCategory = (slug) => navigate('/gallery', { state: { slug } })

  return (
    <div>
      {/* ── HERO ── */}
      <section style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(135deg, #060606 0%, #0d0d0d 40%, #1a1208 100%)' }} />
        <div style={{ position: 'absolute', top: '20%', right: '10%', width: 600, height: 600, background: 'radial-gradient(circle, rgba(212,175,55,0.08) 0%, transparent 70%)', borderRadius: '50%', filter: 'blur(40px)' }} />
        <div className="container" style={{ position: 'relative', zIndex: 1, paddingTop: 120, paddingBottom: 80 }}>
          <motion.div variants={stagger} initial="hidden" animate="show">
            <motion.div variants={fadeUp} style={{ marginBottom: 24 }}>
              <span style={{ fontSize: 11, fontWeight: 500, letterSpacing: '0.25em', textTransform: 'uppercase', color: 'var(--gold)', border: '1px solid rgba(212,175,55,0.3)', padding: '6px 16px', borderRadius: 2 }}>
                Lagos Premier Photography Studio
              </span>
            </motion.div>
            <motion.h1 variants={fadeUp} className="display" style={{ fontSize: 'clamp(52px, 8vw, 110px)', marginBottom: 24, maxWidth: 900 }}>
              Where Every<br /><em style={{ color: 'var(--gold)', fontStyle: 'italic' }}>Moment</em> Becomes Art
            </motion.h1>
            <motion.p variants={fadeUp} style={{ fontSize: 18, color: 'var(--grey-light)', maxWidth: 560, marginBottom: 40, lineHeight: 1.7 }}>
              Award-winning photography studio featuring Lagos' only Private Jet interior set.
              From weddings to model shoots — we craft visual stories that last forever.
            </motion.p>
            <motion.div variants={fadeUp} style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
              <Link to="/book" className="btn btn-gold">Book a Shoot <ArrowRight size={16} /></Link>
              <Link to="/gallery" className="btn btn-outline">View Portfolio</Link>
            </motion.div>
            <motion.div variants={fadeUp} style={{ display: 'flex', gap: 48, marginTop: 64, paddingTop: 40, borderTop: '1px solid var(--black-5)', flexWrap: 'wrap' }}>
              {[['500+','Shoots Completed'],['12+','Service Categories'],['100%','Client Satisfaction'],['1','Private Jet Studio Set']].map(([n,l]) => (
                <div key={l}>
                  <p style={{ fontFamily: 'var(--font-display)', fontSize: 36, fontWeight: 300, color: 'var(--gold)' }}>{n}</p>
                  <p style={{ fontSize: 12, color: 'var(--grey-light)' }}>{l}</p>
                </div>
              ))}
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* ── FEATURED GRID ── */}
      {featured.length > 0 && (
        <section className="section" style={{ background: 'var(--black-2)' }}>
          <div className="container">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 40 }}>
              <h2 className="display" style={{ fontSize: 'clamp(36px, 5vw, 60px)' }}>Featured <em style={{ color: 'var(--gold)' }}>Works</em></h2>
              <Link to="/gallery" className="btn btn-ghost" style={{ padding: '10px 20px' }}>View All <ArrowRight size={14} /></Link>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 10 }}>
              {featured.slice(0, 9).map((item, i) => (
                <motion.div key={item.id}
                  initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}
                  transition={{ delay: i * 0.05 }}
                  style={{ position: 'relative', overflow: 'hidden', borderRadius: 4, aspectRatio: i % 5 === 0 ? '4/5' : '3/4', cursor: 'pointer' }}
                  onClick={() => navigate('/gallery')}>
                  <img src={item.thumbnailUrl || item.url} alt={item.altText || ''}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.5s ease' }}
                    onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.05)'}
                    onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'} />
                  {item.type === 'VIDEO' && (
                    <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.28)' }}>
                      <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'rgba(212,175,55,0.9)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Play size={16} fill="black" color="black" />
                      </div>
                    </div>
                  )}
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── SERVICES ── */}
      <section className="section">
        <div className="container">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 48 }}>
            <h2 className="display" style={{ fontSize: 'clamp(36px, 5vw, 60px)' }}>Our <em style={{ color: 'var(--gold)' }}>Services</em></h2>
            <Link to="/services" className="btn btn-ghost" style={{ padding: '10px 20px' }}>All Services <ArrowRight size={14} /></Link>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 2 }}>
            {services.map((s, i) => (
              <motion.div key={s.id}
                initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
                transition={{ delay: i * 0.07 }}
                style={{ padding: '28px 32px', background: 'var(--black-2)', border: '1px solid var(--black-5)', transition: 'all 0.2s', cursor: 'pointer' }}
                whileHover={{ borderColor: 'var(--gold)', backgroundColor: 'var(--black-3)' }}>
                <p style={{ fontSize: 11, color: 'var(--gold)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 10 }}>0{i + 1}</p>
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 400, marginBottom: 10 }}>{s.name}</h3>
                <p style={{ fontSize: 13, color: 'var(--grey-light)', lineHeight: 1.6, marginBottom: 16 }}>{s.description}</p>
                <p style={{ fontSize: 15, color: 'var(--gold)', fontWeight: 500 }}>From ₦{Number(s.basePrice).toLocaleString()}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── PRIVATE JET CTA ── */}
      <section style={{ background: 'var(--black-2)', borderTop: '1px solid var(--black-5)', borderBottom: '1px solid var(--black-5)', padding: '80px 0' }}>
        <div className="container">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
            style={{ maxWidth: 720, margin: '0 auto', textAlign: 'center' }}>
            <Star size={24} color="var(--gold)" style={{ margin: '0 auto 16px' }} />
            <h2 className="display" style={{ fontSize: 'clamp(32px, 5vw, 56px)', marginBottom: 16 }}>
              Lagos' Only <em style={{ color: 'var(--gold)' }}>Private Jet</em> Studio Set
            </h2>
            <p style={{ fontSize: 16, color: 'var(--grey-light)', lineHeight: 1.7, marginBottom: 32 }}>
              Step aboard our iconic Private Jet interior — fully dressed with premium props, ambient lighting rigs, and the most exclusive studio backdrop in Nigeria.
            </p>
            <Link to="/book" className="btn btn-gold">Book the Jet Set <ArrowRight size={16} /></Link>
          </motion.div>
        </div>
      </section>

      {/* ── CATEGORY BROWSE ── */}
      {categories.length > 0 && (
        <section className="section">
          <div className="container">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 40 }}>
              <h2 className="display" style={{ fontSize: 'clamp(36px, 5vw, 60px)' }}>Browse the <em style={{ color: 'var(--gold)' }}>Gallery</em></h2>
              <Link to="/gallery" className="btn btn-ghost" style={{ padding: '10px 20px' }}>Full Gallery <ArrowRight size={14} /></Link>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: 14 }}>
              {categories.map((cat, i) => (
                <motion.div key={cat.id}
                  initial={{ opacity: 0, scale: 0.96 }} whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }} transition={{ delay: i * 0.05 }}>
                  <button onClick={() => goToCategory(cat.slug)} style={{
                    display: 'block', position: 'relative', overflow: 'hidden',
                    borderRadius: 4, aspectRatio: '4/3', width: '100%', cursor: 'pointer', border: 'none',
                  }}>
                    {cat.coverImage ? (
                      <img src={cat.coverImage} alt={cat.name}
                        style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.55s ease' }}
                        onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.06)'}
                        onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'} />
                    ) : (
                      <div style={{ width: '100%', height: '100%', background: 'var(--black-4)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Camera size={32} color="var(--grey)" />
                      </div>
                    )}
                    <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(transparent 40%, rgba(0,0,0,0.8) 100%)' }} />
                    <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '14px', textAlign: 'left' }}>
                      <p style={{ fontFamily: 'var(--font-display)', fontSize: 18, color: 'var(--white)' }}>{cat.name}</p>
                      <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.55)', marginTop: 2 }}>{cat._count?.media || 0} works</p>
                    </div>
                  </button>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── FINAL CTA ── */}
      <section style={{ padding: '100px 0', background: 'linear-gradient(135deg, #0d0d0d 0%, #1a1208 50%, #0d0d0d 100%)' }}>
        <div className="container" style={{ textAlign: 'center' }}>
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
            <Camera size={28} color="var(--gold)" style={{ margin: '0 auto 20px' }} />
            <h2 className="display" style={{ fontSize: 'clamp(40px, 6vw, 72px)', marginBottom: 16 }}>
              Ready to Create<br /><em style={{ color: 'var(--gold)' }}>Something Iconic?</em>
            </h2>
            <p style={{ fontSize: 16, color: 'var(--grey-light)', maxWidth: 480, margin: '0 auto 40px', lineHeight: 1.7 }}>
              Book your session today. Pick your date, choose your service, and let us handle the rest.
            </p>
            <div style={{ display: 'flex', gap: 16, justifyContent: 'center', flexWrap: 'wrap' }}>
              <Link to="/book" className="btn btn-gold">Book Now <ArrowRight size={16} /></Link>
              <Link to="/contact" className="btn btn-outline">Get in Touch</Link>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  )
}
