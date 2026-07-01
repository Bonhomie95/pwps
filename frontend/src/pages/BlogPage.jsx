// src/pages/BlogPage.jsx
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { format } from 'date-fns'
import { Camera, ArrowRight } from 'lucide-react'
import { blogAPI } from '../lib/api'

export default function BlogPage() {
  const [page, setPage] = useState(1)
  const { data, isLoading } = useQuery({
    queryKey: ['blog-posts', page],
    queryFn: () => blogAPI.getPosts({ page, limit: 9 }).then(r => r.data),
  })
  const posts = data?.posts || []

  return (
    <div style={{ paddingTop: 100 }}>
      <section className="section-sm">
        <div className="container">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <span className="badge badge-gold" style={{ marginBottom: 16 }}>Behind the Lens</span>
            <h1 className="display" style={{ fontSize: 'clamp(40px, 6vw, 72px)' }}>Stories & <em style={{ color: 'var(--gold)' }}>Insights</em></h1>
            <p style={{ fontSize: 16, color: 'var(--grey-light)', maxWidth: 560, marginTop: 16, lineHeight: 1.7 }}>Behind-the-scenes, shoot stories, tips, and more from the Prince White team.</p>
          </motion.div>
        </div>
      </section>

      <section className="section-sm">
        <div className="container">
          {isLoading ? <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><div className="spinner" /></div> : (
            posts.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '80px 0', color: 'var(--grey-mid)' }}>
                <Camera size={40} style={{ marginBottom: 16, opacity: 0.3 }} />
                <p>No stories yet. Check back soon!</p>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 24 }}>
                {posts.map((post, i) => (
                  <motion.div key={post.id} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.07 }}>
                    <Link to={`/blog/${post.slug}`} style={{ display: 'block', background: 'var(--black-2)', border: '1px solid var(--black-5)', borderRadius: 8, overflow: 'hidden', transition: 'border-color 0.2s' }}
                      onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--grey)'}
                      onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--black-5)'}>
                      {post.coverImage ? (
                        <img src={post.coverImage} alt={post.title} style={{ width: '100%', aspectRatio: '16/9', objectFit: 'cover' }} />
                      ) : (
                        <div style={{ width: '100%', aspectRatio: '16/9', background: 'var(--black-4)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <Camera size={32} color="var(--grey)" />
                        </div>
                      )}
                      <div style={{ padding: '20px 24px' }}>
                        {post.tags?.length > 0 && (
                          <div style={{ display: 'flex', gap: 6, marginBottom: 12, flexWrap: 'wrap' }}>
                            {post.tags.map(t => <span key={t.id} className="badge badge-gold" style={{ fontSize: 10 }}>{t.name}</span>)}
                          </div>
                        )}
                        <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 22, marginBottom: 8, lineHeight: 1.3 }}>{post.title}</h3>
                        {post.excerpt && <p style={{ fontSize: 13, color: 'var(--grey-light)', lineHeight: 1.6, marginBottom: 16 }}>{post.excerpt}</p>}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          {post.publishedAt && <span style={{ fontSize: 12, color: 'var(--grey-mid)' }}>{format(new Date(post.publishedAt), 'MMM d, yyyy')}</span>}
                          <span style={{ fontSize: 13, color: 'var(--gold)', display: 'flex', alignItems: 'center', gap: 4 }}>Read <ArrowRight size={13} /></span>
                        </div>
                      </div>
                    </Link>
                  </motion.div>
                ))}
              </div>
            )
          )}
          {data?.totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 40 }}>
              {Array.from({ length: data.totalPages }, (_, i) => (
                <button key={i} onClick={() => setPage(i + 1)}
                  style={{ width: 40, height: 40, borderRadius: 4, border: '1px solid', borderColor: page === i + 1 ? 'var(--gold)' : 'var(--black-5)', background: page === i + 1 ? 'var(--gold-muted)' : 'transparent', color: page === i + 1 ? 'var(--gold)' : 'var(--grey-light)', fontSize: 14, cursor: 'pointer' }}>
                  {i + 1}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
