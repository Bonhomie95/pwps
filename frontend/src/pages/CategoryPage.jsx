// src/pages/CategoryPage.jsx
import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowLeft, X, ChevronLeft, ChevronRight, Play } from 'lucide-react'
import { galleryAPI } from '../lib/api.js'

export default function CategoryPage() {
  const { slug } = useParams()
  const [lightbox, setLightbox] = useState(null)
  const [filter, setFilter] = useState('all')

  const { data, isLoading } = useQuery({
    queryKey: ['category', slug],
    queryFn: () => galleryAPI.getCategory(slug).then(r => r.data),
  })
  const category = data?.category
  const media = category?.media || []
  const filtered = filter === 'all' ? media : media.filter(m => m.type === filter.toUpperCase())

  const openLightbox = (index) => setLightbox(index)
  const closeLightbox = () => setLightbox(null)
  const prev = () => setLightbox(i => (i - 1 + filtered.length) % filtered.length)
  const next = () => setLightbox(i => (i + 1) % filtered.length)

  const hasVideos = media.some(m => m.type === 'VIDEO')
  const hasPhotos = media.some(m => m.type === 'IMAGE')

  return (
    <div style={{ minHeight: '100vh', paddingBottom: 80 }}>
      {/* Header */}
      <div style={{ background: 'var(--black-2)', borderBottom: '1px solid var(--black-5)', padding: '48px 40px' }}>
        <div className="container">
          <Link to="/portfolio" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--grey-light)', marginBottom: 24 }}>
            <ArrowLeft size={14} /> All Categories
          </Link>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 20 }}>
            <div>
              <div style={{ fontSize: 11, letterSpacing: '0.2em', textTransform: 'uppercase', color: 'var(--gold)', marginBottom: 8 }}>Portfolio</div>
              <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(36px, 5vw, 64px)', fontWeight: 300 }}>
                {isLoading ? 'Loading…' : category?.name}
              </h1>
              {category?.description && <p style={{ fontSize: 15, color: 'var(--grey-light)', marginTop: 8 }}>{category.description}</p>}
            </div>
            <Link to="/book" className="btn btn-gold" style={{ fontSize: 12, padding: '12px 28px' }}>Book This Style</Link>
          </div>
          {/* Filter tabs */}
          {(hasPhotos && hasVideos) && (
            <div style={{ display: 'flex', gap: 8, marginTop: 24 }}>
              {['all', 'image', 'video'].map(f => (
                <button key={f} onClick={() => setFilter(f)} style={{
                  padding: '8px 20px', fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase',
                  borderRadius: 'var(--radius-sm)', border: '1px solid',
                  borderColor: filter === f ? 'var(--gold)' : 'var(--black-5)',
                  background: filter === f ? 'var(--gold-muted)' : 'transparent',
                  color: filter === f ? 'var(--gold)' : 'var(--grey-light)', cursor: 'pointer',
                }}>
                  {f === 'all' ? 'All' : f === 'image' ? 'Photos' : 'Videos'}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Grid */}
      <div className="container" style={{ paddingTop: 40 }}>
        {isLoading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 80 }}><div className="spinner" /></div>
        ) : filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 80, color: 'var(--grey-light)' }}>No media yet in this category.</div>
        ) : (
          <div style={{ columns: '3 240px', gap: 12 }}>
            {filtered.map((item, i) => (
              <motion.div key={item.id} initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}
                style={{ breakInside: 'avoid', marginBottom: 12, position: 'relative', overflow: 'hidden', borderRadius: 'var(--radius-sm)', cursor: 'pointer' }}
                onClick={() => openLightbox(i)}>
                <div style={{ position: 'relative', overflow: 'hidden' }}>
                  <img
                    src={item.thumbnailUrl || item.url} alt={item.altText || item.caption || ''}
                    style={{ width: '100%', display: 'block', transition: 'transform 0.5s ease' }}
                    loading="lazy"
                    onMouseEnter={e => e.target.style.transform = 'scale(1.04)'}
                    onMouseLeave={e => e.target.style.transform = 'scale(1)'}
                  />
                  {item.type === 'VIDEO' && (
                    <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
                      <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'rgba(212,175,55,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Play size={16} fill="black" color="black" />
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Lightbox */}
      <AnimatePresence>
        {lightbox !== null && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.95)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            onClick={closeLightbox}>
            <button onClick={closeLightbox} style={{ position: 'absolute', top: 24, right: 24, color: 'var(--white)' }}><X size={28} /></button>
            <button onClick={e => { e.stopPropagation(); prev() }} style={{ position: 'absolute', left: 24, color: 'var(--white)' }}><ChevronLeft size={36} /></button>
            <div onClick={e => e.stopPropagation()} style={{ maxWidth: '85vw', maxHeight: '85vh' }}>
              {filtered[lightbox]?.type === 'VIDEO' ? (
                <video src={filtered[lightbox].url} controls autoPlay style={{ maxWidth: '85vw', maxHeight: '85vh', borderRadius: 'var(--radius-sm)' }} />
              ) : (
                <img src={filtered[lightbox]?.url} alt={filtered[lightbox]?.altText || ''} style={{ maxWidth: '85vw', maxHeight: '85vh', objectFit: 'contain', borderRadius: 'var(--radius-sm)' }} />
              )}
              {filtered[lightbox]?.caption && (
                <p style={{ textAlign: 'center', marginTop: 12, fontSize: 14, color: 'var(--grey-light)' }}>{filtered[lightbox].caption}</p>
              )}
            </div>
            <button onClick={e => { e.stopPropagation(); next() }} style={{ position: 'absolute', right: 24, color: 'var(--white)' }}><ChevronRight size={36} /></button>
            <div style={{ position: 'absolute', bottom: 24, left: '50%', transform: 'translateX(-50%)', fontSize: 13, color: 'var(--grey-mid)' }}>
              {lightbox + 1} / {filtered.length}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
