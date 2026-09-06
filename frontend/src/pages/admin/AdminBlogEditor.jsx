// src/pages/admin/AdminBlogEditor.jsx
import { useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { ArrowLeft, Eye, EyeOff, Save } from 'lucide-react'
import { apiErrorMessage, blogAPI } from '../../lib/api'
import PageMeta from '../../components/ui/PageMeta'
import Spinner, { PageLoader } from '../../components/ui/Spinner'

export default function AdminBlogEditor() {
  const { id } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const isEdit = Boolean(id)

  const { data, isPending } = useQuery({
    queryKey: ['admin-blog-post', id],
    // The previous version called the public by-slug endpoint with the post id,
    // which always 404'd and left the editor blank.
    queryFn: () => blogAPI.adminGetById(id),
    enabled: isEdit,
  })

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isDirty },
  } = useForm({
    defaultValues: {
      title: '',
      excerpt: '',
      content: '',
      coverImage: '',
      isPublished: false,
      tags: '',
    },
  })

  useEffect(() => {
    const post = data?.post
    if (!post) return
    reset({
      title: post.title,
      excerpt: post.excerpt ?? '',
      content: post.content,
      coverImage: post.coverImage ?? '',
      isPublished: post.isPublished,
      tags: post.tags?.map((tag) => tag.name).join(', ') ?? '',
    })
  }, [data, reset])

  // Warn before losing unsaved edits on a browser navigation.
  useEffect(() => {
    if (!isDirty) return undefined
    const handler = (event) => event.preventDefault()
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [isDirty])

  const saveMutation = useMutation({
    mutationFn: (values) => {
      const payload = {
        ...values,
        tags: values.tags
          ? values.tags.split(',').map((tag) => tag.trim()).filter(Boolean)
          : [],
      }
      return isEdit ? blogAPI.update(id, payload) : blogAPI.create(payload)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-blog'] })
      queryClient.invalidateQueries({ queryKey: ['blog-posts'] })
      toast.success(isEdit ? 'Post updated' : 'Post created')
      navigate('/admin/blog')
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'Save failed')),
  })

  const isPublished = watch('isPublished')
  const coverImage = watch('coverImage')

  if (isEdit && isPending) return <PageLoader label="Loading post…" />

  return (
    <form onSubmit={handleSubmit((values) => saveMutation.mutate(values))} noValidate>
      <PageMeta title={isEdit ? 'Edit Post — Admin' : 'New Post — Admin'} />

      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/admin/blog')}
            aria-label="Back to posts"
            className="text-subtle hover:text-cream"
          >
            <ArrowLeft size={20} />
          </button>
          <h1 className="font-display text-[28px]">{isEdit ? 'Edit Post' : 'New Post'}</h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex cursor-pointer items-center gap-2 text-[13px] text-subtle">
            {isPublished ? (
              <Eye size={16} className="text-gold" aria-hidden="true" />
            ) : (
              <EyeOff size={16} aria-hidden="true" />
            )}
            <input type="checkbox" {...register('isPublished')} className="accent-gold" />
            {isPublished ? 'Published' : 'Draft'}
          </label>

          <button type="submit" className="btn btn-gold btn-sm" disabled={saveMutation.isPending}>
            {saveMutation.isPending ? (
              <Spinner />
            ) : (
              <>
                <Save size={15} /> Save Post
              </>
            )}
          </button>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_19rem]">
        <div>
          <div className="mb-5">
            <label className="input-label" htmlFor="title">
              Title
            </label>
            <input
              id="title"
              {...register('title', { required: 'Title is required' })}
              className="input-field text-lg"
              placeholder="Post title…"
              aria-invalid={Boolean(errors.title)}
            />
            {errors.title && <p className="input-error">{errors.title.message}</p>}
          </div>

          <div className="mb-5">
            <label className="input-label" htmlFor="excerpt">
              Excerpt / Summary
            </label>
            <textarea
              id="excerpt"
              rows={2}
              {...register('excerpt')}
              className="input-field resize-y"
              placeholder="Brief description shown in the listing…"
            />
          </div>

          <div>
            <label className="input-label" htmlFor="content">
              Content
            </label>
            <textarea
              id="content"
              rows={20}
              {...register('content', { required: 'Content is required' })}
              className="input-field resize-y font-mono text-[13px] leading-relaxed"
              placeholder="Write your post here. Basic HTML is supported."
              aria-invalid={Boolean(errors.content)}
            />
            {errors.content && <p className="input-error">{errors.content.message}</p>}
            <p className="mt-1 text-[11px] text-muted">
              Supported tags: &lt;h2&gt;, &lt;h3&gt;, &lt;p&gt;, &lt;strong&gt;, &lt;em&gt;,
              &lt;ul&gt;, &lt;li&gt;, &lt;a&gt;, &lt;blockquote&gt;, &lt;img&gt;. Anything else is
              stripped when the post is displayed.
            </p>
          </div>
        </div>

        <aside>
          <div className="panel p-5">
            <div className="mb-4">
              <label className="input-label" htmlFor="coverImage">
                Cover Image URL
              </label>
              <input
                id="coverImage"
                {...register('coverImage')}
                className="input-field"
                placeholder="https://…"
              />
            </div>

            {coverImage && (
              <img
                src={coverImage}
                alt=""
                className="mb-4 aspect-video w-full rounded-sm object-cover"
                onError={(event) => {
                  event.currentTarget.style.display = 'none'
                }}
              />
            )}

            <div>
              <label className="input-label" htmlFor="tags">
                Tags <span className="text-muted">(comma separated)</span>
              </label>
              <input
                id="tags"
                {...register('tags')}
                className="input-field"
                placeholder="wedding, behind the scenes, tips"
              />
            </div>
          </div>
        </aside>
      </div>
    </form>
  )
}
