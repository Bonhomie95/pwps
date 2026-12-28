// src/pages/admin/AdminGallery.jsx
import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Eye, EyeOff, Image as ImageIcon, Plus, Star, Trash2, Upload, Video, X } from 'lucide-react'
import { apiErrorMessage, galleryAPI } from '../../lib/api'
import PageMeta from '../../components/ui/PageMeta'
import Spinner, { PageLoader } from '../../components/ui/Spinner'
import ConfirmDialog from '../../components/ui/ConfirmDialog'

export default function AdminGallery() {
  const [activeCategoryId, setActiveCategoryId] = useState(null)
  const [showDisabled, setShowDisabled] = useState(false)
  const [showAddCategory, setShowAddCategory] = useState(false)
  const [newCategoryName, setNewCategoryName] = useState('')
  const [pendingDelete, setPendingDelete] = useState(null)
  const [uploadProgress, setUploadProgress] = useState(null) // { done, total }
  const [isDropTarget, setIsDropTarget] = useState(false)

  const fileInputRef = useRef(null)
  const newCategoryRef = useRef(null)
  const queryClient = useQueryClient()

  // Focus the field when the inline form opens, without an autoFocus attribute
  // (which would also steal focus on a plain page load).
  useEffect(() => {
    if (showAddCategory) newCategoryRef.current?.focus()
  }, [showAddCategory])

  const { data: categoriesData, isPending: loadingCategories } = useQuery({
    queryKey: ['admin-all-categories'],
    queryFn: galleryAPI.adminGetCategories,
  })

  const allCategories = categoriesData?.categories ?? []
  // Derived from the query rather than held in state, so the selected category's
  // counts and flags stay fresh after an upload or a toggle.
  const activeCategory = allCategories.find((c) => c.id === activeCategoryId) ?? null

  const activeCount = allCategories.filter((c) => c.isActive).length
  const disabledCount = allCategories.length - activeCount
  const visibleCategories = showDisabled ? allCategories : allCategories.filter((c) => c.isActive)

  const { data: mediaData, isPending: loadingMedia } = useQuery({
    queryKey: ['category-media', activeCategory?.slug],
    queryFn: () => galleryAPI.getCategory(activeCategory.slug),
    enabled: Boolean(activeCategory),
  })
  const media = mediaData?.category?.media ?? []

  const refreshCategories = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-all-categories'] })
    queryClient.invalidateQueries({ queryKey: ['categories'] })
  }
  const refreshMedia = () => {
    queryClient.invalidateQueries({ queryKey: ['featured-media'] })
    return queryClient.invalidateQueries({ queryKey: ['category-media'] }) // a star waits for this
  }

  // ── Upload ────────────────────────────────────────────────────────────────
  const uploading = uploadProgress !== null

  const handleUpload = async (files) => {
    if (uploading) return toast.error('Please wait for the upload under way to finish')
    if (!activeCategory) return toast.error('Select a category first')
    if (!activeCategory.isActive) return toast.error('Enable this category before uploading')
    if (files.length === 0) return

    setUploadProgress({ done: 0, total: files.length })
    let failures = 0

    for (const [index, file] of files.entries()) {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('categoryId', activeCategory.id)
      try {
        await galleryAPI.upload(formData)
      } catch (error) {
        failures += 1
        toast.error(`${file.name}: ${apiErrorMessage(error, 'upload failed')}`)
      }
      setUploadProgress({ done: index + 1, total: files.length })
    }

    setUploadProgress(null)
    if (failures < files.length) {
      toast.success(`${files.length - failures} of ${files.length} uploaded`)
    }
    refreshCategories()
    refreshMedia()
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  // ── Mutations ─────────────────────────────────────────────────────────────
  const deleteMedia = useMutation({
    mutationFn: galleryAPI.deleteMedia,
    onSuccess: () => {
      refreshMedia()
      refreshCategories()
      toast.success('Media deleted')
      setPendingDelete(null)
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'Delete failed')),
  })

  const toggleFeatured = useMutation({
    mutationFn: ({ id, isFeatured }) => galleryAPI.updateMedia(id, { isFeatured: !isFeatured }),
    onSuccess: refreshMedia,
    onError: (error) => toast.error(apiErrorMessage(error, 'Could not update')),
  })

  const toggleActive = useMutation({
    mutationFn: ({ id, isActive }) => galleryAPI.updateCategory(id, { isActive: !isActive }),
    onSuccess: (_data, variables) => {
      refreshCategories()
      toast.success(variables.isActive ? 'Category disabled' : 'Category enabled')
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'Could not update category')),
  })

  const addCategory = useMutation({
    mutationFn: (name) => galleryAPI.createCategory({ name, sortOrder: allCategories.length }),
    onSuccess: ({ category }) => {
      refreshCategories()
      setShowAddCategory(false)
      setNewCategoryName('')
      setActiveCategoryId(category.id)
      toast.success('Category created')
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'Could not create category')),
  })

  return (
    <div>
      <PageMeta title="Gallery — Admin" />

      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl">Gallery Manager</h1>
          <p className="mt-0.5 text-[13px] text-subtle">
            {activeCount} active{disabledCount > 0 ? `, ${disabledCount} disabled` : ''}
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/quicktime"
            className="hidden"
            onChange={(event) => handleUpload(Array.from(event.target.files ?? []))}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading || !activeCategory?.isActive}
            className="btn btn-gold btn-sm"
          >
            {uploading ? (
              <>
                <Spinner /> {uploadProgress.done}/{uploadProgress.total}
              </>
            ) : (
              <>
                <Upload size={14} /> Upload
              </>
            )}
          </button>

          {disabledCount > 0 && (
            <button
              type="button"
              onClick={() => setShowDisabled((v) => !v)}
              className="btn btn-ghost btn-sm"
            >
              {showDisabled ? <Eye size={13} /> : <EyeOff size={13} />}
              {showDisabled ? 'Hide' : 'Show'} disabled ({disabledCount})
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowAddCategory(true)}
            className="btn btn-outline btn-sm"
          >
            <Plus size={14} /> New Category
          </button>
        </div>
      </header>

      {showAddCategory && (
        <form
          onSubmit={(event) => {
            event.preventDefault()
            addCategory.mutate(newCategoryName.trim())
          }}
          className="mb-5 flex items-center gap-2.5 rounded-lg border border-gold bg-surface p-4"
        >
          <input
            value={newCategoryName}
            onChange={(event) => setNewCategoryName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Escape') setShowAddCategory(false)
            }}
            className="input-field flex-1"
            placeholder="Category name (e.g. Maternity)…"
            aria-label="New category name"
            ref={newCategoryRef}
          />
          <button
            type="submit"
            disabled={!newCategoryName.trim() || addCategory.isPending}
            className="btn btn-gold btn-sm"
          >
            {addCategory.isPending ? <Spinner /> : 'Create'}
          </button>
          <button
            type="button"
            onClick={() => {
              setShowAddCategory(false)
              setNewCategoryName('')
            }}
            aria-label="Cancel"
            className="p-1.5 text-subtle hover:text-cream"
          >
            <X size={17} />
          </button>
        </form>
      )}

      <div className="grid gap-5 lg:grid-cols-[14rem_1fr]">
        {/* Category list */}
        <div className="h-fit overflow-hidden rounded-lg border border-line bg-surface">
          {loadingCategories && (
            <div className="flex justify-center p-5">
              <Spinner />
            </div>
          )}

          {!loadingCategories && visibleCategories.length === 0 && (
            <p className="p-4 text-[13px] text-muted">No categories yet</p>
          )}

          {visibleCategories.map((category) => {
            const isSelected = activeCategory?.id === category.id
            return (
              <div
                key={category.id}
                className={`flex items-stretch border-b border-line border-l-2 transition-colors last:border-b-0 ${
                  isSelected ? 'border-l-gold bg-gold/6' : 'border-l-transparent'
                } ${category.isActive ? '' : 'opacity-50'}`}
              >
                <button
                  type="button"
                  onClick={() => setActiveCategoryId(category.id)}
                  aria-pressed={isSelected}
                  className={`flex min-w-0 flex-1 items-center justify-between gap-1.5 px-3 py-3 text-left text-[13px] ${
                    isSelected ? 'text-gold' : category.isActive ? 'text-cream' : 'text-muted'
                  }`}
                >
                  <span className="truncate">{category.name}</span>
                  <span className="shrink-0 text-[11px] text-muted">{category.mediaCount ?? 0}</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    toggleActive.mutate({ id: category.id, isActive: category.isActive })
                  }
                  title={category.isActive ? 'Disable category' : 'Enable category'}
                  aria-label={`${category.isActive ? 'Disable' : 'Enable'} ${category.name}`}
                  className={`flex shrink-0 items-center border-l border-line px-2.5 transition-colors ${
                    category.isActive ? 'text-muted hover:text-danger' : 'text-success'
                  }`}
                >
                  {category.isActive ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            )
          })}
        </div>

        {/* Media panel */}
        <div>
          {!activeCategory ? (
            <div className="flex h-70 flex-col items-center justify-center gap-2 rounded-lg border border-line bg-surface text-muted">
              <ImageIcon size={32} className="opacity-25" aria-hidden="true" />
              <p className="text-sm">Select a category to manage its media</p>
            </div>
          ) : (
            <>
              <div className="mb-3.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="font-display text-[22px]">{activeCategory.name}</h2>
                  {!activeCategory.isActive && (
                    <span className="badge badge-grey !text-[10px]">Disabled</span>
                  )}
                </div>
                <p className="mt-0.5 text-[13px] text-subtle">
                  {media.length} item{media.length === 1 ? '' : 's'}
                  {activeCategory.isActive && ' · drag and drop files here, or click Upload'}
                </p>
              </div>

              {!activeCategory.isActive && (
                <p className="mb-3.5 flex items-center gap-2 rounded-md border border-danger/20 bg-danger/5 px-3.5 py-2.5 text-[13px] text-danger">
                  <EyeOff size={14} aria-hidden="true" />
                  This category is hidden from the public gallery. Use the eye icon to re-enable it.
                </p>
              )}

              <div
                onDragOver={(event) => {
                  event.preventDefault()
                  if (activeCategory.isActive) setIsDropTarget(true)
                }}
                onDragLeave={() => setIsDropTarget(false)}
                onDrop={(event) => {
                  event.preventDefault()
                  setIsDropTarget(false)
                  if (activeCategory.isActive) {
                    handleUpload(Array.from(event.dataTransfer.files ?? []))
                  }
                }}
                className={`grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-2.5 rounded-lg transition-colors ${
                  isDropTarget ? 'outline-2 outline-dashed outline-gold' : ''
                }`}
              >
                {loadingMedia && (
                  <div className="col-span-full flex justify-center py-10">
                    <PageLoader label="Loading media…" />
                  </div>
                )}

                {!loadingMedia &&
                  media.map((item) => (
                    <div
                      key={item.id}
                      className="group relative aspect-square overflow-hidden rounded-sm bg-surface-3"
                    >
                      {item.type === 'VIDEO' ? (
                        <div className="relative flex size-full items-center justify-center bg-surface-2">
                          {item.thumbnailUrl && (
                            <img
                              src={item.thumbnailUrl}
                              alt=""
                              loading="lazy"
                              className="absolute inset-0 size-full object-cover opacity-55"
                            />
                          )}
                          <span className="relative z-10 flex size-7.5 items-center justify-center rounded-full bg-gold/80">
                            <Video size={13} className="text-ink" />
                          </span>
                        </div>
                      ) : (
                        <img
                          src={item.thumbnailUrl || item.url}
                          alt={item.altText || ''}
                          loading="lazy"
                          className="size-full object-cover"
                        />
                      )}

                      {item.isFeatured && (
                        <span className="absolute left-1.5 top-1.5 rounded-sm bg-black/70 p-1">
                          <Star size={11} className="fill-gold text-gold" />
                        </span>
                      )}

                      {/* Focus-visible keeps these reachable by keyboard, not just hover. */}
                      <div className="absolute inset-0 flex items-end justify-end gap-1.5 bg-black/0 p-1.5 opacity-0 transition-all group-focus-within:bg-black/55 group-focus-within:opacity-100 group-hover:bg-black/55 group-hover:opacity-100">
                        <button
                          type="button"
                          onClick={() =>
                            toggleFeatured.mutate({ id: item.id, isFeatured: item.isFeatured })
                          }
                          title={item.isFeatured ? 'Remove from featured' : 'Feature on homepage'}
                          aria-label={item.isFeatured ? 'Remove from featured' : 'Feature on homepage'}
                          className="rounded-sm bg-black/70 p-1.5"
                        >
                          <Star
                            size={13}
                            className={item.isFeatured ? 'fill-gold text-gold' : 'text-white'}
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDelete(item)}
                          aria-label="Delete media"
                          className="rounded-sm bg-black/70 p-1.5"
                        >
                          <Trash2 size={13} className="text-danger" />
                        </button>
                      </div>
                    </div>
                  ))}

                {!loadingMedia && media.length === 0 && (
                  <div className="col-span-full flex h-48 flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-line text-muted">
                    <ImageIcon size={28} className="opacity-40" aria-hidden="true" />
                    <p className="text-[13px]">
                      {activeCategory.isActive
                        ? 'No media yet — drop files here or click Upload'
                        : 'Enable this category to start uploading'}
                    </p>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => deleteMedia.mutate(pendingDelete.id)}
        busy={deleteMedia.isPending}
        destructive
        title="Delete media?"
        confirmLabel="Delete permanently"
        message="This removes the file from Cloudinary as well as the gallery. It cannot be undone."
      />
    </div>
  )
}
