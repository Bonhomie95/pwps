// src/pages/BlogPage.jsx
import { useState } from 'react'
import { useQuery, keepPreviousData } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, Camera } from 'lucide-react'
import { blogAPI } from '../lib/api'
import { formatDate } from '../lib/format'
import PageMeta from '../components/ui/PageMeta'
import { BusySign, PageLoader } from '../components/ui/Spinner'
import EmptyState from '../components/ui/EmptyState'

export default function BlogPage() {
  const [page, setPage] = useState(1)

  const { data, isPending, isPlaceholderData } = useQuery({
    queryKey: ['blog-posts', page],
    queryFn: () => blogAPI.getPosts({ page, limit: 9 }),
    // Keep the previous page visible while the next loads, so pagination
    // doesn't flash an empty grid.
    placeholderData: keepPreviousData,
  })

  const posts = data?.posts ?? []
  const totalPages = data?.totalPages ?? 1

  return (
    <div className="pt-25">
      <BusySign on={isPlaceholderData} />
      <PageMeta
        title="Stories & Insights"
        description="Behind-the-scenes stories, shoot breakdowns and photography tips from the Prince White Photography Studio team in Lagos."
      />

      <section className="section-sm">
        <div className="container-page">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <span className="badge badge-gold mb-4">Behind the Lens</span>
            <h1 className="display text-[clamp(2.5rem,6vw,4.5rem)]">
              Stories & <em className="not-italic text-gold italic">Insights</em>
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-subtle">
              Behind-the-scenes, shoot stories, tips, and more from the Prince White team.
            </p>
          </motion.div>
        </div>
      </section>

      <section className="section-sm">
        <div className="container-page">
          {isPending ? (
            <PageLoader label="Loading stories…" />
          ) : posts.length === 0 ? (
            <EmptyState
              icon={Camera}
              title="No stories yet"
              description="We're working on the first one — check back soon."
            />
          ) : (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(20rem,1fr))] gap-6">
              {posts.map((post, index) => (
                <motion.article
                  key={post.id}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.07 }}
                >
                  <Link
                    to={`/blog/${post.slug}`}
                    className="group block h-full overflow-hidden rounded-lg border border-line bg-surface transition-colors hover:border-line-strong"
                  >
                    {post.coverImage ? (
                      <img
                        src={post.coverImage}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className="aspect-video w-full object-cover"
                      />
                    ) : (
                      <div className="flex aspect-video w-full items-center justify-center bg-surface-3">
                        <Camera size={32} className="text-line-strong" aria-hidden="true" />
                      </div>
                    )}

                    <div className="px-6 py-5">
                      {post.tags?.length > 0 && (
                        <div className="mb-3 flex flex-wrap gap-1.5">
                          {post.tags.map((tag) => (
                            <span key={tag.slug} className="badge badge-gold !text-[10px]">
                              {tag.name}
                            </span>
                          ))}
                        </div>
                      )}

                      <h2 className="mb-2 font-display text-[22px] leading-snug transition-colors group-hover:text-gold">
                        {post.title}
                      </h2>
                      {post.excerpt && (
                        <p className="mb-4 text-[13px] leading-relaxed text-subtle">{post.excerpt}</p>
                      )}

                      <div className="flex items-center justify-between">
                        {post.publishedAt && (
                          <time dateTime={post.publishedAt} className="text-xs text-muted">
                            {formatDate(post.publishedAt, 'MMM d, yyyy')}
                          </time>
                        )}
                        <span className="flex items-center gap-1 text-[13px] text-gold">
                          Read <ArrowRight size={13} />
                        </span>
                      </div>
                    </div>
                  </Link>
                </motion.article>
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <nav aria-label="Pagination" className="mt-10 flex justify-center gap-2">
              {Array.from({ length: totalPages }, (_, index) => {
                const pageNumber = index + 1
                const isActive = page === pageNumber
                return (
                  <button
                    key={pageNumber}
                    type="button"
                    onClick={() => setPage(pageNumber)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`size-10 rounded-sm border text-sm transition-colors ${
                      isActive
                        ? 'border-gold bg-gold/15 text-gold'
                        : 'border-line text-subtle hover:border-line-strong hover:text-cream'
                    }`}
                  >
                    {pageNumber}
                  </button>
                )
              })}
            </nav>
          )}
        </div>
      </section>
    </div>
  )
}
