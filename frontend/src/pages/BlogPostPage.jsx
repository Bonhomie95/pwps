// src/pages/BlogPostPage.jsx
import { useParams, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { format } from 'date-fns'
import { ArrowLeft, Tag } from 'lucide-react'
import { blogAPI } from '../lib/api'

export default function BlogPostPage() {
  const { slug } = useParams()
  const { data, isLoading } = useQuery({ queryKey: ['blog-post', slug], queryFn: () => blogAPI.getBySlug(slug).then(r => r.data) })
  const post = data?.post

  if (isLoading) return <div style={{ paddingTop: 200, display: 'flex', justifyContent: 'center' }}><div className="spinner" /></div>
  if (!post) return <div style={{ paddingTop: 200, textAlign: 'center', color: 'var(--grey-mid)' }}>Post not found</div>

  return (
    <div style={{ paddingTop: 100 }}>
      <div className="container" style={{ maxWidth: 760, paddingTop: 40, paddingBottom: 80 }}>
        <Link to="/blog" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--grey-light)', marginBottom: 40 }}>
          <ArrowLeft size={14} /> Back to Stories
        </Link>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          {post.tags?.length > 0 && (
            <div style={{ display: 'flex', gap: 6, marginBottom: 16, flexWrap: 'wrap' }}>
              {post.tags.map(t => <span key={t.id} className="badge badge-gold" style={{ fontSize: 10 }}><Tag size={9} style={{ marginRight: 4 }} />{t.name}</span>)}
            </div>
          )}
          <h1 className="display" style={{ fontSize: 'clamp(32px, 5vw, 56px)', marginBottom: 16, lineHeight: 1.2 }}>{post.title}</h1>
          {post.publishedAt && <p style={{ fontSize: 13, color: 'var(--grey-mid)', marginBottom: 32 }}>{format(new Date(post.publishedAt), 'MMMM d, yyyy')}</p>}
          {post.coverImage && <img src={post.coverImage} alt={post.title} style={{ width: '100%', aspectRatio: '16/9', objectFit: 'cover', borderRadius: 8, marginBottom: 40 }} />}

          <div
            style={{ fontSize: 16, lineHeight: 1.8, color: 'rgba(245,240,234,0.85)' }}
            dangerouslySetInnerHTML={{ __html: post.content.replace(/\n/g, '<br>') }}
          />
        </motion.div>

        <div style={{ marginTop: 60, paddingTop: 32, borderTop: '1px solid var(--black-5)', textAlign: 'center' }}>
          <p style={{ fontSize: 14, color: 'var(--grey-light)', marginBottom: 20 }}>Ready to create your own story?</p>
          <Link to="/book" className="btn btn-gold">Book a Shoot</Link>
        </div>
      </div>
    </div>
  )
}
