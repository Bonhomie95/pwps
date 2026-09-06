// src/pages/BlogPostPage.jsx
import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import DOMPurify from 'dompurify'
import { ArrowLeft, Tag } from 'lucide-react'
import { blogAPI } from '../lib/api'
import { formatDate } from '../lib/format'
import PageMeta from '../components/ui/PageMeta'
import { PageLoader } from '../components/ui/Spinner'
import EmptyState from '../components/ui/EmptyState'

export default function BlogPostPage() {
  const { slug } = useParams()

  const { data, isPending, isError } = useQuery({
    queryKey: ['blog-post', slug],
    queryFn: () => blogAPI.getBySlug(slug),
  })

  const post = data?.post

  if (isPending) return <PageLoader label="Loading story…" />

  if (isError || !post) {
    return (
      <div className="container-page py-40">
        <EmptyState
          title="Story not found"
          description="This post may have been unpublished or the link is out of date."
          action={
            <Link to="/blog" className="btn btn-ghost btn-sm">
              Back to Stories
            </Link>
          }
        />
      </div>
    )
  }

  // Posts are authored as HTML in the admin editor, so the markup is intentional
  // — but it is sanitised before rendering rather than trusted outright.
  const safeHtml = DOMPurify.sanitize(post.content, { USE_PROFILES: { html: true } })

  return (
    <div className="pt-25">
      <PageMeta title={post.title} description={post.excerpt || undefined} />

      <article className="container-page max-w-3xl pb-20 pt-10">
        <Link to="/blog" className="link-muted mb-10 inline-flex items-center gap-2 text-[13px]">
          <ArrowLeft size={14} /> Back to Stories
        </Link>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          {post.tags?.length > 0 && (
            <div className="mb-4 flex flex-wrap gap-1.5">
              {post.tags.map((tag) => (
                <span key={tag.slug} className="badge badge-gold inline-flex items-center gap-1 !text-[10px]">
                  <Tag size={9} aria-hidden="true" />
                  {tag.name}
                </span>
              ))}
            </div>
          )}

          <h1 className="display mb-4 text-[clamp(2rem,5vw,3.5rem)] leading-tight">{post.title}</h1>

          {post.publishedAt && (
            <time dateTime={post.publishedAt} className="mb-8 block text-[13px] text-muted">
              {formatDate(post.publishedAt, 'MMMM d, yyyy')}
            </time>
          )}

          {post.coverImage && (
            <img
              src={post.coverImage}
              alt=""
              className="mb-10 aspect-video w-full rounded-lg object-cover"
            />
          )}

          <div
            className="prose-invert text-base leading-loose text-cream/85 [&_a]:text-gold [&_a]:underline [&_blockquote]:border-l-2 [&_blockquote]:border-gold [&_blockquote]:pl-4 [&_blockquote]:italic [&_h2]:mb-3 [&_h2]:mt-8 [&_h2]:font-display [&_h2]:text-3xl [&_h3]:mb-2 [&_h3]:mt-6 [&_h3]:font-display [&_h3]:text-2xl [&_img]:my-6 [&_img]:rounded-lg [&_li]:mb-1 [&_ol]:mb-4 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:mb-4 [&_strong]:text-cream [&_ul]:mb-4 [&_ul]:list-disc [&_ul]:pl-6"
            dangerouslySetInnerHTML={{ __html: safeHtml }}
          />
        </motion.div>

        <div className="mt-15 border-t border-line pt-8 text-center">
          <p className="mb-5 text-sm text-subtle">Ready to create your own story?</p>
          <Link to="/book" className="btn btn-gold">
            Book a Shoot
          </Link>
        </div>
      </article>
    </div>
  )
}
