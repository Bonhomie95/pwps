// src/pages/GalleryPage.jsx
import { useState, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Play, X, ChevronLeft, ChevronRight, Camera, Image, Video } from 'lucide-react'
import { galleryAPI } from '../lib/api'

export default function GalleryPage() {
  const location = useLocation()
  const [activeSlug, setActiveSlug] = useState(location.state?.slug || null)
  const [mediaTab, setMediaTab] = useState('all')
  const [lightbox, setLightbox] = useState(null)

  const { data: catData, isLoading: catsLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: () => galleryAPI.getCategories().then(r => r.data),
  })

  const categories = catData?.categories || []

  // Default to first category once loaded
  useEffect(() => {
    if (!activeSlug && categories.length > 0) {
      setActiveSlug(categories[0].slug)
    }
  }, [categories])

  const activeCategory = categories.find(c => c.slug === activeSlug) || null

  const { data: mediaData, isLoading: mediaLoading } = useQuery({
    queryKey: ['category-media', activeCategory?.slug],
    queryFn: () => galleryAPI.getCategory(activeCategory.slug).then(r => r.data),
    enabled: !!activeCategory,
  })

  const allMedia = mediaData?.category?.media || []
  const photos = allMedia.filter(m => m.type === 'IMAGE')
  const videos = allMedia.filter(m => m.type === 'VIDEO')
  const displayMedia =
    mediaTab === 'photos' ? photos :
    mediaTab === 'videos' ? videos :
    allMedia

  const handleCategoryClick = (slug) => {
    if (slug !== activeSlug) {
      setActiveSlug(slug)
      setMediaTab('all')
      setLightbox(null)
    }
  }

  const openLightbox = (i) => setLightbox(i)
  const closeLightbox = () => setLightbox(null)
  const prev = () => setLightbox(l => (l - 1 + displayMedia.length) % displayMedia.length)
  const next = () => setLightbox(l => (l + 1) % displayMedia.length)

  const handleKeyDown = (e) => {
    if (lightbox === null) return
    if (e.key === 'ArrowLeft') prev()
    if (e.key === 'ArrowRight') next()
    if (e.key === 'Escape') closeLightbox()
  }

  if (catsLoading) return (
    <div style={{ paddingTop: 100, display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh' }}>
      <div className="spinner" />
    </div>
  )

  return (
    <div style={{ paddingTop: 68 }} onKeyDown={handleKeyDown} tabIndex={-1}>

      {/* ── PAGE HEADER + CATEGORY TABS ── */}
      <div style={{ background: 'var(--black-2)', borderBottom: '1px solid var(--black-5)' }}>
        <div className="container">
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
            style={{ paddingTop: 36, paddingBottom: 20 }}>
            <span className="badge badge-gold" style={{ marginBottom: 10 }}>Portfolio</span>
            <h1 className="display" style={{ fontSize: 'clamp(34px, 5vw, 60px)' }}>
              Our <em style={{ color: 'var(--gold)' }}>Gallery</em>
            </h1>
          </motion.div>

          {/* Category tabs — scrollable row */}
          <div style={{
            display: 'flex', overflowX: 'auto', gap: 0,
            scrollbarWidth: 'none', msOverflowStyle: 'none',
            WebkitOverflowScrolling: 'touch',
          }}>
            {categories.map(cat => {
              const isActive = activeSlug === cat.slug
              return (
                <button key={cat.id} onClick={() => handleCategoryClick(cat.slug)}
                  style={{
                    padding: '13px 18px', fontSize: 13, whiteSpace: 'nowrap',
                    flexShrink: 0, background: 'transparent', cursor: 'pointer',
                    color: isActive ? 'var(--gold)' : 'var(--grey-light)',
                    borderBottom: `2px solid ${isActive ? 'var(--gold)' : 'transparent'}`,
                    transition: 'all 0.18s',
                  }}>
                  {cat.name}
                  <span style={{
                    marginLeft: 6, fontSize: 10,
                    color: isActive ? 'var(--gold)' : 'var(--grey)',
                    background: isActive ? 'var(--gold-muted)' : 'var(--black-4)',
                    padding: '2px 6px', borderRadius: 10,
                  }}>
                    {cat._count?.media || 0}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* ── MEDIA SUB-TABS ── */}
      <div style={{ background: 'var(--black-3)', borderBottom: '1px solid var(--black-5)' }}>
        <div className="container">
          <div style={{ display: 'flex', gap: 0 }}>
            {[
              { key: 'all',    label: 'All',    count: allMedia.length },
              { key: 'photos', label: 'Photos', count: photos.length,  icon: Image  },
              { key: 'videos', label: 'Videos', count: videos.length,  icon: Video  },
            ].map(({ key, label, count, icon: Icon }) => (
              <button key={key} onClick={() => { setMediaTab(key); setLightbox(null) }}
                style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  padding: '10px 16px', fontSize: 12, textTransform: 'uppercase',
                  letterSpacing: '0.06em', whiteSpace: 'nowrap',
                  background: 'transparent', cursor: 'pointer',
                  color: mediaTab === key ? 'var(--white)' : 'var(--grey-mid)',
                  borderBottom: `2px solid ${mediaTab === key ? 'var(--white)' : 'transparent'}`,
                  transition: 'all 0.15s',
                }}>
                {Icon && <Icon size={12} />}
                {label}
                {count > 0 && (
                  <span style={{ fontSize: 10, opacity: 0.6 }}>{count}</span>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── MEDIA GRID ── */}
      <div className="container" style={{ paddingTop: 28, paddingBottom: 80 }}>
        {mediaLoading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 80 }}>
            <div className="spinner" />
          </div>
        ) : displayMedia.length === 0 ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            style={{ textAlign: 'center', padding: '80px 0', color: 'var(--grey-mid)' }}>
            <Camera size={40} style={{ margin: '0 auto 16px', opacity: 0.3 }} />
            <p style={{ fontSize: 15 }}>
              {mediaTab === 'videos' ? 'No videos in this category yet.' :
               mediaTab === 'photos' ? 'No photos in this category yet.' :
               'Nothing here yet — check back soon.'}
            </p>
          </motion.div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={`${activeSlug}-${mediaTab}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              style={{ columns: 'clamp(160px, 25vw, 280px)', columnGap: 10 }}
            >
              {displayMedia.map((item, i) => (
                <motion.div key={item.id}
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                  transition={{ delay: i * 0.025 }}
                  style={{
                    breakInside: 'avoid', marginBottom: 10, cursor: 'pointer',
                    position: 'relative', overflow: 'hidden', borderRadius: 4,
                  }}
                  onClick={() => openLightbox(i)}>
                  <img src={item.thumbnailUrl || item.url} alt={item.altText || ''}
                    loading="lazy"
                    style={{ width: '100%', display: 'block', transition: 'transform 0.45s ease' }}
                    onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.04)'}
                    onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'} />
                  {item.type === 'VIDEO' && (
                    <div style={{
                      position: 'absolute', inset: 0, display: 'flex',
                      alignItems: 'center', justifyContent: 'center',
                      background: 'rgba(0,0,0,0.22)',
                    }}>
                      <div style={{
                        width: 46, height: 46, borderRadius: '50%',
                        background: 'rgba(212,175,55,0.9)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                      }}>
                        <Play size={17} fill="black" color="black" />
                      </div>
                    </div>
                  )}
                </motion.div>
              ))}
            </motion.div>
          </AnimatePresence>
        )}
      </div>

      {/* ── LIGHTBOX ── */}
      <AnimatePresence>
        {lightbox !== null && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            style={{
              position: 'fixed', inset: 0, zIndex: 2000,
              background: 'rgba(0,0,0,0.97)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}
            onClick={closeLightbox}>

            {/* Top bar */}
            <div style={{
              position: 'absolute', top: 0, left: 0, right: 0,
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              padding: '16px 20px', zIndex: 1,
              background: 'linear-gradient(rgba(0,0,0,0.5), transparent)',
            }}>
              <div>
                <p style={{ fontSize: 13, fontWeight: 500 }}>{activeCategory?.name}</p>
                <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.45)' }}>
                  {lightbox + 1} / {displayMedia.length}
                </p>
              </div>
              <button onClick={closeLightbox} style={{
                color: 'white', background: 'rgba(255,255,255,0.1)',
                border: 'none', borderRadius: '50%', width: 38, height: 38,
                display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
              }}>
                <X size={18} />
              </button>
            </div>

            {/* Prev */}
            <button onClick={e => { e.stopPropagation(); prev() }} style={{
              position: 'absolute', left: 12, color: 'white',
              background: 'rgba(255,255,255,0.08)', border: 'none',
              borderRadius: '50%', width: 44, height: 44,
              display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', zIndex: 1,
            }}>
              <ChevronLeft size={24} />
            </button>

            {/* Next */}
            <button onClick={e => { e.stopPropagation(); next() }} style={{
              position: 'absolute', right: 12, color: 'white',
              background: 'rgba(255,255,255,0.08)', border: 'none',
              borderRadius: '50%', width: 44, height: 44,
              display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', zIndex: 1,
            }}>
              <ChevronRight size={24} />
            </button>

            {/* Media item */}
            <motion.div
              key={lightbox}
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.2 }}
              style={{ maxWidth: '88vw', maxHeight: '88vh', zIndex: 1 }}
              onClick={e => e.stopPropagation()}>
              {displayMedia[lightbox]?.type === 'VIDEO' ? (
                <video src={displayMedia[lightbox].url} controls autoPlay
                  style={{ maxWidth: '88vw', maxHeight: '82vh', borderRadius: 6 }} />
              ) : (
                <img src={displayMedia[lightbox]?.url} alt=""
                  style={{ maxWidth: '88vw', maxHeight: '82vh', objectFit: 'contain', borderRadius: 6 }} />
              )}
              {displayMedia[lightbox]?.caption && (
                <p style={{ textAlign: 'center', marginTop: 10, color: 'rgba(255,255,255,0.5)', fontSize: 13 }}>
                  {displayMedia[lightbox].caption}
                </p>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
