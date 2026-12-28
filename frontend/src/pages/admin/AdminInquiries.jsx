// src/pages/admin/AdminInquiries.jsx
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Mail, MailOpen, Trash2 } from 'lucide-react'
import { apiErrorMessage, inquiryAPI } from '../../lib/api'
import { formatDateTime } from '../../lib/format'
import PageMeta from '../../components/ui/PageMeta'
import { PageLoader } from '../../components/ui/Spinner'
import EmptyState from '../../components/ui/EmptyState'
import ConfirmDialog from '../../components/ui/ConfirmDialog'

const FILTERS = ['all', 'unread', 'read']

const isReadParam = (filter) => {
  if (filter === 'unread') return 'false'
  if (filter === 'read') return 'true'
  return undefined
}

export default function AdminInquiries() {
  const [filter, setFilter] = useState('all')
  const [pendingDelete, setPendingDelete] = useState(null)
  const queryClient = useQueryClient()

  const { data, isPending } = useQuery({
    queryKey: ['admin-inquiries', filter],
    queryFn: () => inquiryAPI.adminAll({ isRead: isReadParam(filter) }),
  })

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] })
    return queryClient.invalidateQueries({ queryKey: ['admin-inquiries'] }) // Mark read waits for this
  }

  const markRead = useMutation({
    mutationFn: inquiryAPI.markRead,
    onSuccess: refresh,
    onError: (error) => toast.error(apiErrorMessage(error, 'Could not update')),
  })

  const removeInquiry = useMutation({
    mutationFn: inquiryAPI.remove,
    onSuccess: () => {
      refresh()
      toast.success('Inquiry deleted')
      setPendingDelete(null)
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'Delete failed')),
  })

  const inquiries = data?.inquiries ?? []

  return (
    <div>
      <PageMeta title="Inquiries — Admin" />

      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl">Inquiries</h1>
          {data?.unreadCount > 0 && (
            <p className="mt-1 text-[13px] text-gold">{data.unreadCount} unread</p>
          )}
        </div>

        <div className="flex gap-2">
          {FILTERS.map((option) => {
            const isActive = filter === option
            return (
              <button
                key={option}
                type="button"
                onClick={() => setFilter(option)}
                aria-pressed={isActive}
                className={`rounded-sm border px-4 py-2 text-xs capitalize transition-colors ${
                  isActive
                    ? 'border-gold bg-gold/15 text-gold'
                    : 'border-line text-subtle hover:border-line-strong hover:text-cream'
                }`}
              >
                {option}
              </button>
            )
          })}
        </div>
      </header>

      {isPending ? (
        <PageLoader label="Loading inquiries…" />
      ) : inquiries.length === 0 ? (
        <EmptyState
          icon={Mail}
          title="No inquiries found"
          description="Messages sent from the contact form will land here."
        />
      ) : (
        <ul className="grid gap-3">
          {inquiries.map((inquiry) => (
            <li
              key={inquiry.id}
              className={`rounded-lg border bg-surface px-6 py-5 ${
                inquiry.isRead ? 'border-line' : 'border-gold/20'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="mb-2 flex flex-wrap items-center gap-2.5">
                    {inquiry.isRead ? (
                      <MailOpen size={16} className="text-muted" aria-hidden="true" />
                    ) : (
                      <Mail size={16} className="text-gold" aria-hidden="true" />
                    )}
                    <span className="text-[15px] font-medium">
                      {inquiry.firstName} {inquiry.lastName}
                    </span>
                    {!inquiry.isRead && <span className="badge badge-gold !text-[10px]">New</span>}
                    {inquiry.service && (
                      <span className="badge badge-grey !text-[10px]">{inquiry.service}</span>
                    )}
                  </div>

                  <div className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                    <a href={`mailto:${inquiry.email}`} className="hover:text-subtle">
                      {inquiry.email}
                    </a>
                    {inquiry.phone && (
                      <a href={`tel:${inquiry.phone}`} className="hover:text-subtle">
                        {inquiry.phone}
                      </a>
                    )}
                    <time dateTime={inquiry.createdAt}>
                      {formatDateTime(inquiry.createdAt, "MMM d, yyyy 'at' h:mm a")}
                    </time>
                  </div>

                  {inquiry.subject && (
                    <p className="mb-1.5 text-[13px] font-medium">{inquiry.subject}</p>
                  )}
                  <p className="whitespace-pre-line text-[13px] leading-relaxed text-subtle">
                    {inquiry.message}
                  </p>
                </div>

                <div className="flex shrink-0 gap-2">
                  {!inquiry.isRead && (
                    <button
                      type="button"
                      onClick={() => markRead.mutate(inquiry.id)}
                      className="btn btn-ghost btn-sm"
                    >
                      Mark read
                    </button>
                  )}
                  <a
                    href={`mailto:${inquiry.email}?subject=${encodeURIComponent(
                      `Re: ${inquiry.subject || 'Your enquiry'} — Prince White Studio`,
                    )}`}
                    className="btn btn-gold btn-sm"
                  >
                    Reply
                  </a>
                  <button
                    type="button"
                    onClick={() => setPendingDelete(inquiry)}
                    aria-label="Delete inquiry"
                    className="rounded-sm border border-danger/30 p-2 text-danger transition-colors hover:bg-danger/10"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => removeInquiry.mutate(pendingDelete.id)}
        busy={removeInquiry.isPending}
        destructive
        title="Delete inquiry?"
        confirmLabel="Delete"
        message={`The message from ${pendingDelete?.firstName} ${pendingDelete?.lastName} will be permanently removed. This cannot be undone.`}
      />
    </div>
  )
}
