// src/pages/admin/AdminGallery.jsx
import { useState, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { galleryAPI } from '../../lib/api'
import { Upload, Trash2, Star, X, Plus, Loader, Image, Video, EyeOff, Eye } from 'lucide-react'

export default function AdminGallery() {
  const [activeCategory, setActiveCategory] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [showDisabled, setShowDisabled] = useState(false)
  const [showAddCategory, setShowAddCategory] = useState(false)
  const [newCatName, setNewCatName] = useState('')
  const fileRef = useRef()
  const qc = useQueryClient()

  // Always fetch ALL categories (including disabled) — admin endpoint
  const { data: catData, isLoading: catsLoading } = useQuery({
    queryKey: ['admin-all-categories'],
    queryFn: () => galleryAPI.adminGetCategories().then(r => r.data),
  })

  const { data: mediaData, isLoading: mediaLoading } = useQuery({
    queryKey: ['category-media', activeCategory?.slug],
    queryFn: () => galleryAPI.getCategory(activeCategory.slug).then(r => r.data),
    enabled: !!activeCategory,
  })

  const allCategories = catData?.categories || []
  const activeCount   = allCategories.filter(c => c.isActive !== false).length
  const disabledCount = allCategories.filter(c => c.isActive === false).length
  const visibleCategories = showDisabled
    ? allCategories
    : allCategories.filter(c => c.isActive !== false)

  const media = mediaData?.category?.media || []

  // ── Upload ──────────────────────────────────────────────────────────────────
  const handleUpload = async (files) => {
    if (!activeCategory) return toast.error('Select a category first')
    if (activeCategory.isActive === false) return toast.error('Enable this category before uploading')
    setUploading(true)
    for (const file of files) {
      const fd = new FormData()
      fd.append('file', file)
      fd.append('categoryId', activeCategory.id)
      try {
        await galleryAPI.upload(fd)
        toast.success(`${file.name} uploaded`)
      } catch {
        toast.error(`Failed: ${file.name}`)
      }
    }
    setUploading(false)
    qc.invalidateQueries(['category-media', activeCategory.slug])
    qc.invalidateQueries(['admin-all-categories'])
    qc.invalidateQueries(['categories'])
    if (fileRef.current) fileRef.current.value = ''
  }

  // ── Media mutations ─────────────────────────────────────────────────────────
  const deleteMutation = useMutation({
    mutationFn: (id) => galleryAPI.deleteMedia(id).then(r => r.data),
    onSuccess: () => {
      qc.invalidateQueries(['category-media', activeCategory?.slug])
      qc.invalidateQueries(['admin-all-categories'])
      toast.success('Deleted')
    },
  })

  const toggleFeatured = useMutation({
    mutationFn: ({ id, isFeatured }) =>
      galleryAPI.updateMedia(id, { isFeatured: !isFeatured }).then(r => r.data),
    onSuccess: () => qc.invalidateQueries(['category-media', activeCategory?.slug]),
  })

  // ── Category enable/disable ─────────────────────────────────────────────────
  const toggleActive = useMutation({
    mutationFn: ({ id, isActive }) =>
      galleryAPI.updateCategory(id, { isActive: !isActive }).then(r => r.data),
    onSuccess: (_, vars) => {
      qc.invalidateQueries(['admin-all-categories'])
      qc.invalidateQueries(['categories'])
      const wasActive = vars.isActive !== false
      toast.success(wasActive ? 'Category disabled' : 'Category enabled')
      // Deselect if we just disabled the active one
      if (activeCategory?.id === vars.id && wasActive) setActiveCategory(null)
    },
  })

  // ── Add category ────────────────────────────────────────────────────────────
  const addCategoryMutation = useMutation({
    mutationFn: (name) =>
      galleryAPI.createCategory({ name, sortOrder: allCategories.length }).then(r => r.data),
    onSuccess: () => {
      qc.invalidateQueries(['admin-all-categories'])
      qc.invalidateQueries(['categories'])
      setShowAddCategory(false)
      setNewCatName('')
      toast.success('Category created')
    },
  })

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 32 }}>Gallery Manager</h1>
          <p style={{ fontSize: 13, color: 'var(--grey-light)', marginTop: 2 }}>
            {activeCount} active{disabledCount > 0 ? `, ${disabledCount} disabled` : ''}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {activeCategory?.isActive !== false && (
            <>
              <input ref={fileRef} type="file" multiple accept="image/*,video/*"
                style={{ display: 'none' }}
                onChange={e => handleUpload(Array.from(e.target.files))} />
              <button onClick={() => fileRef.current?.click()}
                className="btn btn-gold" style={{ padding: '10px 18px', fontSize: 13 }}
                disabled={uploading || !activeCategory}>
                {uploading
                  ? <Loader size={14} style={{ animation: 'spin 1s linear infinite' }} />
                  : <><Upload size={14} /> Upload</>}
              </button>
            </>
          )}

          {/* Show/hide disabled toggle — only show if there are disabled categories */}
          {disabledCount > 0 && (
            <button onClick={() => setShowDisabled(s => !s)}
              className="btn btn-ghost" style={{ padding: '10px 16px', fontSize: 12 }}>
              {showDisabled
                ? <><Eye size={13} /> Hide disabled ({disabledCount})</>
                : <><EyeOff size={13} /> Show disabled ({disabledCount})</>}
            </button>
          )}

          <button onClick={() => setShowAddCategory(true)}
            className="btn btn-outline" style={{ padding: '10px 16px', fontSize: 13 }}>
            <Plus size={14} /> New Category
          </button>
        </div>
      </div>

      {/* Add category inline form */}
      {showAddCategory && (
        <div style={{
          background: 'var(--black-2)', border: '1px solid var(--gold)',
          borderRadius: 8, padding: 16, marginBottom: 20,
          display: 'flex', gap: 10, alignItems: 'center',
        }}>
          <input
            value={newCatName}
            onChange={e => setNewCatName(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && newCatName.trim() && addCategoryMutation.mutate(newCatName.trim())}
            className="input-field" style={{ flex: 1 }}
            placeholder="Category name (e.g. Maternity)..." autoFocus />
          <button
            onClick={() => addCategoryMutation.mutate(newCatName.trim())}
            className="btn btn-gold"
            disabled={!newCatName.trim() || addCategoryMutation.isPending}>
            {addCategoryMutation.isPending
              ? <Loader size={13} style={{ animation: 'spin 1s linear infinite' }} />
              : 'Create'}
          </button>
          <button onClick={() => { setShowAddCategory(false); setNewCatName('') }}
            style={{ color: 'var(--grey-light)', padding: 6 }}>
            <X size={17} />
          </button>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '220px 1fr', gap: 20 }}>

        {/* ── Category sidebar ── */}
        <div style={{
          background: 'var(--black-2)', border: '1px solid var(--black-5)',
          borderRadius: 8, overflow: 'hidden', height: 'fit-content',
        }}>
          {catsLoading && (
            <div style={{ padding: 20, display: 'flex', justifyContent: 'center' }}>
              <div className="spinner" style={{ width: 18, height: 18 }} />
            </div>
          )}

          {!catsLoading && visibleCategories.length === 0 && (
            <p style={{ padding: '16px', fontSize: 13, color: 'var(--grey-mid)' }}>
              No categories yet
            </p>
          )}

          {visibleCategories.map(cat => {
            const isDisabled = cat.isActive === false
            const isSelected = activeCategory?.id === cat.id
            return (
              <div key={cat.id} style={{
                display: 'flex', alignItems: 'stretch',
                borderBottom: '1px solid var(--black-5)',
                borderLeft: `2px solid ${isSelected ? 'var(--gold)' : 'transparent'}`,
                background: isSelected ? 'var(--gold-subtle)' : 'transparent',
                opacity: isDisabled ? 0.5 : 1,
                transition: 'all 0.15s',
              }}>
                {/* Select button */}
                <button
                  onClick={() => setActiveCategory(cat)}
                  style={{
                    flex: 1, padding: '12px 12px', textAlign: 'left', fontSize: 13,
                    color: isSelected ? 'var(--gold)' : isDisabled ? 'var(--grey-mid)' : 'var(--white)',
                    background: 'transparent', cursor: 'pointer',
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6,
                    minWidth: 0,
                  }}>
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {cat.name}
                  </span>
                  <span style={{ fontSize: 11, color: 'var(--grey-mid)', flexShrink: 0 }}>
                    {cat._count?.media || 0}
                  </span>
                </button>

                {/* Disable / Enable icon */}
                <button
                  onClick={() => toggleActive.mutate({ id: cat.id, isActive: cat.isActive })}
                  title={isDisabled ? 'Enable category' : 'Disable category'}
                  style={{
                    padding: '0 10px',
                    borderLeft: '1px solid var(--black-5)',
                    color: isDisabled ? '#34d399' : 'var(--grey-mid)',
                    background: 'transparent', cursor: 'pointer', flexShrink: 0,
                    display: 'flex', alignItems: 'center',
                    transition: 'color 0.15s',
                  }}
                  onMouseEnter={e => e.currentTarget.style.color = isDisabled ? '#34d399' : '#f87171'}
                  onMouseLeave={e => e.currentTarget.style.color = isDisabled ? '#34d399' : 'var(--grey-mid)'}>
                  {isDisabled ? <Eye size={14} /> : <EyeOff size={14} />}
                </button>
              </div>
            )
          })}
        </div>

        {/* ── Media panel ── */}
        <div>
          {!activeCategory ? (
            <div style={{
              display: 'flex', flexDirection: 'column', gap: 8,
              alignItems: 'center', justifyContent: 'center',
              height: 280, background: 'var(--black-2)',
              border: '1px solid var(--black-5)', borderRadius: 8,
              color: 'var(--grey-mid)',
            }}>
              <Image size={32} style={{ opacity: 0.25 }} />
              <p style={{ fontSize: 14 }}>Select a category to manage its media</p>
            </div>
          ) : (
            <>
              {/* Panel header */}
              <div style={{ marginBottom: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 22 }}>{activeCategory.name}</h3>
                  {activeCategory.isActive === false && (
                    <span className="badge badge-grey" style={{ fontSize: 10 }}>DISABLED</span>
                  )}
                </div>
                <p style={{ fontSize: 13, color: 'var(--grey-light)', marginTop: 2 }}>
                  {media.length} item{media.length !== 1 ? 's' : ''}
                  {activeCategory.isActive !== false && ' · drag & drop or click Upload'}
                </p>
              </div>

              {/* Disabled warning */}
              {activeCategory.isActive === false && (
                <div style={{
                  background: 'rgba(239,68,68,0.07)', border: '1px solid rgba(239,68,68,0.2)',
                  borderRadius: 6, padding: '10px 14px', marginBottom: 14,
                  fontSize: 13, color: '#f87171', display: 'flex', alignItems: 'center', gap: 8,
                }}>
                  <EyeOff size={14} />
                  This category is disabled — hidden from the public gallery. Click the eye icon to re-enable it.
                </div>
              )}

              {/* Drop zone / grid */}
              <div
                onDragOver={e => e.preventDefault()}
                onDrop={e => {
                  e.preventDefault()
                  if (activeCategory.isActive !== false) handleUpload(Array.from(e.dataTransfer.files))
                }}
                style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 10 }}>

                {mediaLoading && (
                  <div style={{ gridColumn: '1/-1', display: 'flex', justifyContent: 'center', padding: 40 }}>
                    <div className="spinner" />
                  </div>
                )}

                {!mediaLoading && media.map(item => (
                  <div key={item.id} style={{
                    position: 'relative', borderRadius: 4, overflow: 'hidden',
                    aspectRatio: '1', background: 'var(--black-4)',
                  }}>
                    {item.type === 'VIDEO' ? (
                      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', background: 'var(--black-3)' }}>
                        {item.thumbnailUrl && (
                          <img src={item.thumbnailUrl} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.55 }} />
                        )}
                        <div style={{ position: 'relative', zIndex: 1, width: 30, height: 30, borderRadius: '50%', background: 'rgba(212,175,55,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <Video size={13} color="black" />
                        </div>
                      </div>
                    ) : (
                      <img src={item.thumbnailUrl || item.url} alt=""
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    )}

                    {/* Hover actions */}
                    <div
                      style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0)', transition: 'background 0.2s', display: 'flex', alignItems: 'flex-end' }}
                      onMouseEnter={e => e.currentTarget.style.background = 'rgba(0,0,0,0.55)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'rgba(0,0,0,0)'}>
                      <div style={{ display: 'flex', gap: 5, padding: 7, width: '100%', justifyContent: 'flex-end' }}>
                        <button
                          onClick={() => toggleFeatured.mutate({ id: item.id, isFeatured: item.isFeatured })}
                          title={item.isFeatured ? 'Remove from featured' : 'Feature on homepage'}
                          style={{ padding: 5, background: 'rgba(0,0,0,0.7)', border: 'none', borderRadius: 4, cursor: 'pointer' }}>
                          <Star size={13} fill={item.isFeatured ? 'var(--gold)' : 'none'} color={item.isFeatured ? 'var(--gold)' : 'white'} />
                        </button>
                        <button
                          onClick={() => { if (confirm('Delete this media permanently?')) deleteMutation.mutate(item.id) }}
                          style={{ padding: 5, background: 'rgba(0,0,0,0.7)', border: 'none', borderRadius: 4, cursor: 'pointer' }}>
                          <Trash2 size={13} color="#f87171" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}

                {!mediaLoading && media.length === 0 && (
                  <div style={{
                    gridColumn: '1/-1', display: 'flex', flexDirection: 'column',
                    alignItems: 'center', justifyContent: 'center', height: 190,
                    border: '2px dashed var(--black-5)', borderRadius: 8,
                    color: 'var(--grey-mid)', gap: 8,
                  }}>
                    <Image size={28} style={{ opacity: 0.4 }} />
                    <p style={{ fontSize: 13 }}>
                      {activeCategory.isActive === false
                        ? 'Enable this category to start uploading'
                        : 'No media yet — drop files here or click Upload'}
                    </p>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
