// src/pages/PortfolioPage.jsx
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { galleryAPI } from '../lib/api.js'

export default function PortfolioPage() {
  const { data } = useQuery({ queryKey: ['categories'], queryFn: () => galleryAPI.getCategories().then(r => r.data) })
  const categories = data?.categories || []
  return (
    <div style={{ minHeight: '100vh', paddingTop: 60, paddingBottom: 80 }}>
      <div className="container">
        <div style={{ textAlign: 'center', paddingBottom: 60, borderBottom: '1px solid var(--black-5)', marginBottom: 60 }}>
          <div style={{ fontSize: 11, letterSpacing: '0.2em', textTransform: 'uppercase', color: 'var(--gold)', marginBottom: 12 }}>Our Work</div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(40px, 6vw, 80px)', fontWeight: 300 }}>Portfolio</h1>
          <p style={{ fontSize: 16, color: 'var(--grey-light)', marginTop: 16, maxWidth: 540, margin: '16px auto 0' }}>
            Explore our body of work across weddings, model shoots, corporate events, and more.
          </p>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 20 }}>
          {categories.map((cat, i) => (
            <motion.div key={cat.id} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }}>
              <Link to={`/portfolio/${cat.slug}`} style={{ display: 'block', position: 'relative', overflow: 'hidden', borderRadius: 'var(--radius-sm)', aspectRatio: '4/3', background: 'var(--black-4)' }}>
                {cat.coverImage && <img src={cat.coverImage} alt={cat.name} style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.6s ease' }} />}
                <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(0,0,0,0.8) 0%, transparent 60%)' }} />
                <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: 24 }}>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: 28, fontWeight: 400, color: 'var(--white)', marginBottom: 4 }}>{cat.name}</div>
                  <div style={{ fontSize: 13, color: 'var(--gold)' }}>{cat._count?.media || 0} works</div>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  )
}
