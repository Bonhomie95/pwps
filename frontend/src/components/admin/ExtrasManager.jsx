// src/components/admin/ExtrasManager.jsx — what clients can add to a session while booking.
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Edit2, Plus, Trash2 } from 'lucide-react'
import { apiErrorMessage, extraAPI } from '../../lib/api'
import { naira } from '../../lib/format'
import ConfirmDialog from '../ui/ConfirmDialog'
import ErrorState from '../ui/ErrorState'
import Modal from '../ui/Modal'
import Spinner from '../ui/Spinner'

export default function ExtrasManager() {
  const [editing, setEditing] = useState(null) // null, {} for a new one, or the extra
  const [deleting, setDeleting] = useState(null)
  const queryClient = useQueryClient()

  const { data, isPending, error, refetch } = useQuery({
    queryKey: ['admin-extras'],
    queryFn: extraAPI.adminAll,
  })

  const change = (mutationFn, message) => ({
    mutationFn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-extras'] })
      queryClient.invalidateQueries({ queryKey: ['extras'] })
      toast.success(message)
      setEditing(null)
      setDeleting(null)
    },
    onError: (err) => toast.error(apiErrorMessage(err)),
  })
  const save = useMutation(
    change(
      (values) => (editing.id ? extraAPI.update(editing.id, values) : extraAPI.create(values)),
      'Extra saved',
    ),
  )
  const remove = useMutation(change(() => extraAPI.remove(deleting.id), 'Extra deleted'))

  return (
    <section className="mt-12">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl">Extras</h2>
          <p className="mt-1 text-[13px] text-subtle">
            Clients can add these to any session while booking, such as makeup, more edited
            pictures or an album.
          </p>
        </div>
        <button type="button" onClick={() => setEditing({})} className="btn btn-gold btn-sm">
          <Plus size={16} /> Add Extra
        </button>
      </div>

      {isPending ? (
        <Spinner />
      ) : error ? (
        <ErrorState message={apiErrorMessage(error)} onRetry={refetch} />
      ) : data.extras.length === 0 ? (
        <p className="panel p-6 text-sm text-subtle">
          No extras yet. Until you add one, booking skips this step.
        </p>
      ) : (
        <ul className="panel">
          {data.extras.map((extra) => (
            <li
              key={extra.id}
              className="flex items-center gap-4 border-b border-line px-5 py-4 last:border-0"
            >
              <div className="min-w-0 flex-1">
                <p className="text-[15px]">
                  {extra.name}
                  {!extra.isActive && <span className="badge badge-grey ml-3 !text-[10px]">Hidden</span>}
                </p>
                {extra.description && <p className="text-[13px] text-subtle">{extra.description}</p>}
              </div>
              <p className="text-[15px] font-medium text-gold">{naira(extra.price)}</p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(extra)}
                  aria-label={`Edit ${extra.name}`}
                  className="rounded-sm border border-line p-2 text-subtle transition-colors hover:border-line-strong hover:text-cream"
                >
                  <Edit2 size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleting(extra)}
                  aria-label={`Delete ${extra.name}`}
                  className="rounded-sm border border-danger/30 p-2 text-danger transition-colors hover:bg-danger/10"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing?.id ? 'Edit Extra' : 'Add Extra'}
      >
        <form
          onSubmit={(event) => {
            event.preventDefault()
            const { isActive, ...values } = Object.fromEntries(new FormData(event.currentTarget))
            save.mutate({ ...values, isActive: Boolean(isActive) })
          }}
          className="grid gap-4"
        >
          <div>
            <label className="input-label" htmlFor="extra-name">
              Name
            </label>
            <input
              id="extra-name"
              name="name"
              required
              defaultValue={editing?.name}
              placeholder="e.g. Makeup"
              className="input-field"
            />
          </div>
          <div>
            <label className="input-label" htmlFor="extra-description">
              Description (optional)
            </label>
            <input
              id="extra-description"
              name="description"
              maxLength={300}
              defaultValue={editing?.description}
              className="input-field"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="input-label" htmlFor="extra-price">
                Price for one (₦)
              </label>
              <input
                id="extra-price"
                name="price"
                type="number"
                min={0}
                step="any"
                required
                defaultValue={editing?.price}
                className="input-field"
              />
            </div>
            <div>
              <label className="input-label" htmlFor="extra-order">
                Sort order
              </label>
              <input
                id="extra-order"
                name="sortOrder"
                type="number"
                required
                defaultValue={editing?.sortOrder ?? data?.extras.length ?? 0}
                className="input-field"
              />
            </div>
          </div>
          <label className="flex min-h-9 items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="isActive"
              defaultChecked={editing?.isActive ?? true}
              className="size-4 accent-gold"
            />
            Offer this to clients
          </label>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setEditing(null)} className="btn btn-ghost btn-sm">
              Cancel
            </button>
            <button type="submit" disabled={save.isPending} className="btn btn-gold btn-sm">
              {save.isPending ? <Spinner /> : 'Save'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onCancel={() => setDeleting(null)}
        onConfirm={() => remove.mutate()}
        busy={remove.isPending}
        destructive
        title="Delete extra?"
        confirmLabel="Delete"
        message={`Clients will no longer be offered “${deleting?.name}”. Bookings that already have it keep it.`}
      />
    </section>
  )
}
