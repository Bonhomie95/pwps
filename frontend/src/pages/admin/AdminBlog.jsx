// src/pages/admin/AdminBlog.jsx
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { Edit2, Eye, EyeOff, FileText, Plus, Trash2 } from 'lucide-react'
import { apiErrorMessage, blogAPI } from '../../lib/api'
import { formatDate } from '../../lib/format'
import PageMeta from '../../components/ui/PageMeta'
import { PageLoader } from '../../components/ui/Spinner'
import EmptyState from '../../components/ui/EmptyState'
import ConfirmDialog from '../../components/ui/ConfirmDialog'

export default function AdminBlog() {
  const [pendingDelete, setPendingDelete] = useState(null)
  const queryClient = useQueryClient()

  const { data, isPending } = useQuery({ queryKey: ['admin-blog'], queryFn: blogAPI.adminAll })
  const posts = data?.posts ?? []

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-blog'] })
    queryClient.invalidateQueries({ queryKey: ['blog-posts'] })
  }

  const deleteMutation = useMutation({
    mutationFn: blogAPI.remove,
    onSuccess: () => {
      refresh()
      toast.success('Post deleted')
      setPendingDelete(null)
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'Delete failed')),
  })

  const togglePublish = useMutation({
    mutationFn: ({ id, isPublished }) => blogAPI.update(id, { isPublished: !isPublished }),
    onSuccess: (_data, variables) => {
      refresh()
      toast.success(variables.isPublished ? 'Post unpublished' : 'Post published')
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'Could not update')),
  })

  return (
    <div>
      <PageMeta title="Blog — Admin" />

      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-3xl">Blog &amp; Stories</h1>
        <Link to="/admin/blog/new" className="btn btn-gold btn-sm">
          <Plus size={15} /> New Post
        </Link>
      </header>

      {isPending ? (
        <PageLoader label="Loading posts…" />
      ) : posts.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No posts yet"
          description="Write your first story to share behind-the-scenes work with clients."
          action={
            <Link to="/admin/blog/new" className="btn btn-gold btn-sm">
              Create your first post
            </Link>
          }
        />
      ) : (
        <ul className="grid gap-3">
          {posts.map((post) => (
            <li
              key={post.id}
              className="flex flex-wrap items-center gap-4 rounded-lg border border-line bg-surface px-6 py-5"
            >
              {post.coverImage && (
                <img
                  src={post.coverImage}
                  alt=""
                  loading="lazy"
                  className="h-15 w-20 shrink-0 rounded-sm object-cover"
                />
              )}

              <div className="min-w-0 flex-1">
                <div className="mb-1 flex flex-wrap items-center gap-2.5">
                  <h2 className="text-base font-medium">{post.title}</h2>
                  <span
                    className={`badge !text-[10px] ${post.isPublished ? 'badge-green' : 'badge-grey'}`}
                  >
                    {post.isPublished ? 'Published' : 'Draft'}
                  </span>
                </div>
                {post.excerpt && <p className="mb-1.5 text-[13px] text-subtle">{post.excerpt}</p>}
                <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted">
                  {post.publishedAt && <span>{formatDate(post.publishedAt, 'MMM d, yyyy')}</span>}
                  {post.tags?.length > 0 && (
                    <span>{post.tags.map((tag) => tag.name).join(', ')}</span>
                  )}
                </div>
              </div>

              <div className="flex shrink-0 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    togglePublish.mutate({ id: post.id, isPublished: post.isPublished })
                  }
                  disabled={togglePublish.isPending}
                  title={post.isPublished ? 'Unpublish' : 'Publish'}
                  aria-label={post.isPublished ? 'Unpublish post' : 'Publish post'}
                  className="rounded-sm border border-line p-2 text-subtle transition-colors hover:border-line-strong hover:text-cream disabled:opacity-50"
                >
                  {post.isPublished ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>

                <Link
                  to={`/admin/blog/edit/${post.id}`}
                  aria-label={`Edit ${post.title}`}
                  className="flex items-center rounded-sm border border-line p-2 text-subtle transition-colors hover:border-line-strong hover:text-cream"
                >
                  <Edit2 size={15} />
                </Link>

                <button
                  type="button"
                  onClick={() => setPendingDelete(post)}
                  aria-label={`Delete ${post.title}`}
                  className="rounded-sm border border-danger/30 p-2 text-danger transition-colors hover:bg-danger/10"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => deleteMutation.mutate(pendingDelete.id)}
        busy={deleteMutation.isPending}
        destructive
        title="Delete post?"
        confirmLabel="Delete"
        message={`"${pendingDelete?.title}" will be permanently deleted. This cannot be undone.`}
      />
    </div>
  )
}
