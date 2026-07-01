// src/pages/admin/AdminBlog.jsx
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { format } from 'date-fns'
import toast from 'react-hot-toast'
import { blogAPI } from '../../lib/api'
import { Plus, Edit2, Trash2, Eye, EyeOff } from 'lucide-react'

export default function AdminBlog() {
  const qc = useQueryClient()
  const { data, isLoading } = useQuery({ queryKey: ['admin-blog'], queryFn: () => blogAPI.adminAll().then(r => r.data) })
  const posts = data?.posts || []

  const deleteMutation = useMutation({
    mutationFn: (id) => blogAPI.delete(id).then(r => r.data),
    onSuccess: () => { qc.invalidateQueries(['admin-blog']); toast.success('Post deleted') },
  })

  const togglePublish = useMutation({
    mutationFn: ({ id, isPublished }) => blogAPI.update(id, { isPublished: !isPublished }).then(r => r.data),
    onSuccess: () => qc.invalidateQueries(['admin-blog']),
  })

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 }}>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 32 }}>Blog & Stories</h1>
        <Link to="/admin/blog/new" className="btn btn-gold" style={{ padding: '10px 20px' }}><Plus size={15} /> New Post</Link>
      </div>

      {isLoading ? <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><div className="spinner" /></div> : (
        <div style={{ display: 'grid', gap: 12 }}>
          {posts.map(p => (
            <div key={p.id} style={{ background: 'var(--black-2)', border: '1px solid var(--black-5)', borderRadius: 8, padding: '20px 24px', display: 'flex', gap: 16, alignItems: 'center' }}>
              {p.coverImage && <img src={p.coverImage} alt="" style={{ width: 80, height: 60, objectFit: 'cover', borderRadius: 4, flexShrink: 0 }} />}
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                  <h3 style={{ fontSize: 16, fontWeight: 500 }}>{p.title}</h3>
                  <span className={`badge ${p.isPublished ? 'badge-green' : 'badge-grey'}`} style={{ fontSize: 10 }}>{p.isPublished ? 'PUBLISHED' : 'DRAFT'}</span>
                </div>
                {p.excerpt && <p style={{ fontSize: 13, color: 'var(--grey-light)', marginBottom: 6 }}>{p.excerpt}</p>}
                <div style={{ display: 'flex', gap: 12, fontSize: 12, color: 'var(--grey-mid)' }}>
                  {p.publishedAt && <span>{format(new Date(p.publishedAt), 'MMM d, yyyy')}</span>}
                  {p.tags?.length > 0 && <span>{p.tags.map(t => t.name).join(', ')}</span>}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
                <button onClick={() => togglePublish.mutate({ id: p.id, isPublished: p.isPublished })}
                  title={p.isPublished ? 'Unpublish' : 'Publish'}
                  style={{ padding: '8px', border: '1px solid var(--black-5)', borderRadius: 4, color: 'var(--grey-light)', background: 'transparent', cursor: 'pointer' }}>
                  {p.isPublished ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
                <Link to={`/admin/blog/edit/${p.id}`} style={{ padding: '8px', border: '1px solid var(--black-5)', borderRadius: 4, color: 'var(--grey-light)', display: 'flex', alignItems: 'center' }}>
                  <Edit2 size={15} />
                </Link>
                <button onClick={() => { if (confirm('Delete this post?')) deleteMutation.mutate(p.id) }}
                  style={{ padding: '8px', border: '1px solid rgba(248,113,113,0.3)', borderRadius: 4, color: '#f87171', background: 'transparent', cursor: 'pointer' }}>
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          ))}
          {posts.length === 0 && <div style={{ textAlign: 'center', padding: '60px', color: 'var(--grey-mid)' }}>No posts yet. Create your first story!</div>}
        </div>
      )}
    </div>
  )
}
