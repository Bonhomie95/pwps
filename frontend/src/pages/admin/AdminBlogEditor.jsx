// src/pages/admin/AdminBlogEditor.jsx
import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { blogAPI } from '../../lib/api'
import { Save, Loader, ArrowLeft, Eye, EyeOff } from 'lucide-react'

export default function AdminBlogEditor() {
  const { id } = useParams()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const isEdit = !!id

  const { data } = useQuery({
    queryKey: ['blog-post-edit', id],
    queryFn: () => blogAPI.getBySlug(id).then(r => r.data), // using id as slug fallback
    enabled: isEdit,
  })

  const { register, handleSubmit, setValue, watch } = useForm({
    defaultValues: { title: '', excerpt: '', content: '', coverImage: '', isPublished: false, tags: '' }
  })

  useEffect(() => {
    if (data?.post) {
      const p = data.post
      setValue('title', p.title)
      setValue('excerpt', p.excerpt || '')
      setValue('content', p.content)
      setValue('coverImage', p.coverImage || '')
      setValue('isPublished', p.isPublished)
      setValue('tags', p.tags?.map(t => t.name).join(', ') || '')
    }
  }, [data])

  const saveMutation = useMutation({
    mutationFn: (formData) => {
      const payload = { ...formData, tags: formData.tags ? formData.tags.split(',').map(t => t.trim()).filter(Boolean) : [] }
      return isEdit ? blogAPI.update(id, payload).then(r => r.data) : blogAPI.create(payload).then(r => r.data)
    },
    onSuccess: () => { qc.invalidateQueries(['admin-blog']); toast.success(isEdit ? 'Post updated' : 'Post created'); navigate('/admin/blog') },
    onError: () => toast.error('Save failed'),
  })

  const isPublished = watch('isPublished')

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button onClick={() => navigate('/admin/blog')} style={{ color: 'var(--grey-light)' }}><ArrowLeft size={20} /></button>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 28 }}>{isEdit ? 'Edit Post' : 'New Post'}</h1>
        </div>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13, color: 'var(--grey-light)' }}>
            {isPublished ? <Eye size={16} color="var(--gold)" /> : <EyeOff size={16} />}
            <input {...register('isPublished')} type="checkbox" style={{ accentColor: 'var(--gold)' }} />
            {isPublished ? 'Published' : 'Draft'}
          </label>
          <button onClick={handleSubmit(d => saveMutation.mutate(d))} className="btn btn-gold" disabled={saveMutation.isPending}>
            {saveMutation.isPending ? <Loader size={15} style={{ animation: 'spin 1s linear infinite' }} /> : <><Save size={15} /> Save Post</>}
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: 24 }}>
        <div>
          <div style={{ marginBottom: 20 }}>
            <label className="input-label">Title</label>
            <input {...register('title', { required: true })} className="input-field" placeholder="Post title..." style={{ fontSize: 18 }} />
          </div>
          <div style={{ marginBottom: 20 }}>
            <label className="input-label">Excerpt / Summary</label>
            <textarea {...register('excerpt')} className="input-field" rows={2} placeholder="Brief description shown in listing..." style={{ resize: 'vertical' }} />
          </div>
          <div>
            <label className="input-label">Content</label>
            <textarea {...register('content', { required: true })} className="input-field" rows={20}
              placeholder="Write your post content here... You can use HTML for formatting."
              style={{ resize: 'vertical', fontFamily: 'monospace', fontSize: 13, lineHeight: 1.7 }} />
            <p style={{ fontSize: 11, color: 'var(--grey-mid)', marginTop: 4 }}>Tip: You can use basic HTML tags for formatting — &lt;h2&gt;, &lt;p&gt;, &lt;strong&gt;, &lt;em&gt;, &lt;ul&gt;, &lt;li&gt;</p>
          </div>
        </div>

        <div>
          <div style={{ background: 'var(--black-2)', border: '1px solid var(--black-5)', borderRadius: 8, padding: 20 }}>
            <div style={{ marginBottom: 16 }}>
              <label className="input-label">Cover Image URL</label>
              <input {...register('coverImage')} className="input-field" placeholder="https://..." />
            </div>
            {watch('coverImage') && (
              <img src={watch('coverImage')} alt="" style={{ width: '100%', aspectRatio: '16/9', objectFit: 'cover', borderRadius: 4, marginBottom: 16 }} onError={e => e.target.style.display='none'} />
            )}
            <div>
              <label className="input-label">Tags <span style={{ color: 'var(--grey-mid)' }}>(comma separated)</span></label>
              <input {...register('tags')} className="input-field" placeholder="wedding, behind-the-scenes, tips" />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
