// src/pages/GalleryPage.jsx
import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Camera, Image as ImageIcon, Play, Video } from 'lucide-react'
import { galleryAPI } from '../lib/api'
import Lightbox from '../components/gallery/Lightbox'
import PageMeta from '../components/ui/PageMeta'
import { PageLoader } from '../components/ui/Spinner'
import EmptyState from '../components/ui/EmptyState'

const MEDIA_TABS = [
  { key: 'all', label: 'All' },
  { key: 'photos', label: 'Photos', icon: ImageIcon },
  { key: 'videos', label: 'Videos', icon: Video },
]

export default function GalleryPage() {
  // The active category lives in the URL, so a gallery view is linkable and
  // survives a refresh (it used to be router state that vanished on reload).
  const { slug } = useParams()
  const navigate = useNavigate()
  const [mediaTab, setMediaTab] = useState('all')
  const [lightboxIndex, setLightboxIndex] = useState(null)

  const { data: categoriesData, isPending: loadingCategories } = useQuery({
    queryKey: ['categories'],
    queryFn: galleryAPI.getCategories,
  })

  const categories = categoriesData?.categories ?? []
  const activeCategory = categories.find((c) => c.slug === slug) ?? categories[0] ?? null

  // Land on the first category when no slug was given.
  useEffect(() => {
    if (!slug && activeCategory) navigate(`/gallery/${activeCategory.slug}`, { replace: true })
  }, [slug, activeCategory, navigate])

  const { data: mediaData, isPending: loadingMedia } = useQuery({
    queryKey: ['category-media', activeCategory?.slug],
    queryFn: () => galleryAPI.getCategory(activeCategory.slug),
    enabled: Boolean(activeCategory),
  })

  const allMedia = mediaData?.category?.media ?? []
  const photos = allMedia.filter((m) => m.type === 'IMAGE')
  const videos = allMedia.filter((m) => m.type === 'VIDEO')
  const displayMedia = mediaTab === 'photos' ? photos : mediaTab === 'videos' ? videos : allMedia

  const selectCategory = (nextSlug) => {
    if (nextSlug === activeCategory?.slug) return
    setMediaTab('all')
    setLightboxIndex(null)
    navigate(`/gallery/${nextSlug}`)
  }

  const counts = { all: allMedia.length, photos: photos.length, videos: videos.length }

  if (loadingCategories) return <PageLoader label="Loading gallery…" />

  return (
    <div className="pt-17">
      <PageMeta
        title={activeCategory ? `${activeCategory.name} Gallery` : 'Gallery'}
        description={
          activeCategory?.description ||
          'Browse the Prince White Photography Studio portfolio — weddings, model shoots, editorial and more.'
        }
      />

      {/* Header + category tabs */}
      <div className="border-b border-line bg-surface">
        <div className="container-page">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            className="pb-5 pt-9"
          >
            <span className="badge badge-gold mb-2.5">Portfolio</span>
            <h1 className="display text-[clamp(2.125rem,5vw,3.75rem)]">
              Our <em className="not-italic text-gold italic">Gallery</em>
            </h1>
          </motion.div>

          <div
            role="tablist"
            aria-label="Gallery categories"
            className="flex overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {categories.map((category) => {
              const isActive = activeCategory?.slug === category.slug
              return (
                <button
                  key={category.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => selectCategory(category.slug)}
                  className={`shrink-0 whitespace-nowrap border-b-2 px-4.5 py-3.5 text-[13px] transition-colors ${
                    isActive
                      ? 'border-gold text-gold'
                      : 'border-transparent text-subtle hover:text-cream'
                  }`}
                >
                  {category.name}
                  <span
                    className={`ml-1.5 rounded-full px-1.5 py-0.5 text-[10px] ${
                      isActive ? 'bg-gold/15 text-gold' : 'bg-surface-3 text-line-strong'
                    }`}
                  >
                    {category.mediaCount ?? 0}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Media type tabs */}
      <div className="border-b border-line bg-surface-2">
        <div className="container-page">
          <div role="tablist" aria-label="Media type" className="flex">
            {MEDIA_TABS.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={mediaTab === key}
                onClick={() => {
                  setMediaTab(key)
                  setLightboxIndex(null)
                }}
                className={`flex items-center gap-1.5 whitespace-nowrap border-b-2 px-4 py-2.5 text-xs uppercase tracking-[0.06em] transition-colors ${
                  mediaTab === key
                    ? 'border-cream text-cream'
                    : 'border-transparent text-muted hover:text-subtle'
                }`}
              >
                {Icon && <Icon size={12} aria-hidden="true" />}
                {label}
                {counts[key] > 0 && <span className="text-[10px] opacity-60">{counts[key]}</span>}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Masonry grid */}
      <div className="container-page pb-20 pt-7">
        {loadingMedia ? (
          <div className="flex justify-center py-20">
            <PageLoader label="Loading images…" />
          </div>
        ) : displayMedia.length === 0 ? (
          <EmptyState
            icon={Camera}
            title="Nothing here yet"
            description={
              mediaTab === 'videos'
                ? 'No videos in this category yet.'
                : mediaTab === 'photos'
                  ? 'No photos in this category yet.'
                  : 'New work is added regularly — check back soon.'
            }
          />
        ) : (
          /* Keyed on the active tabs so switching remounts and replays the fade.
             No AnimatePresence/exit here: waiting for an exit to resolve left
             the incoming grid stuck at opacity 0. */
          <motion.div
            key={`${activeCategory?.slug}-${mediaTab}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="columns-[clamp(10rem,25vw,17.5rem)] gap-2.5"
          >
            {displayMedia.map((item, index) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setLightboxIndex(index)}
                className="group relative mb-2.5 block w-full overflow-hidden rounded-sm break-inside-avoid"
              >
                <img
                  src={item.thumbnailUrl || item.url}
                  alt={item.altText || item.caption || ''}
                  loading="lazy"
                  decoding="async"
                  className="block w-full transition-transform duration-500 group-hover:scale-105"
                />
                {item.type === 'VIDEO' && (
                  <span className="absolute inset-0 flex items-center justify-center bg-black/25">
                    <span className="flex size-11.5 items-center justify-center rounded-full bg-gold/90">
                      <Play size={17} className="fill-ink text-ink" />
                    </span>
                  </span>
                )}
              </button>
            ))}
          </motion.div>
        )}
      </div>

      <Lightbox
        items={displayMedia}
        index={lightboxIndex}
        title={activeCategory?.name}
        onClose={() => setLightboxIndex(null)}
        onIndexChange={setLightboxIndex}
      />
    </div>
  )
}
