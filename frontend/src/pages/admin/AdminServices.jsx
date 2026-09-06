// src/pages/admin/AdminServices.jsx
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { Edit2, Plus, Save, Trash2 } from 'lucide-react'
import { apiErrorMessage, serviceAPI } from '../../lib/api'
import { naira } from '../../lib/format'
import Modal from '../../components/ui/Modal'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import PageMeta from '../../components/ui/PageMeta'
import Spinner from '../../components/ui/Spinner'
import { PageLoader } from '../../components/ui/Spinner'

const BLANK = { name: '', description: '', basePrice: '', sortOrder: 0, isActive: true }

export default function AdminServices() {
  const [editing, setEditing] = useState(null) // null | 'create' | service
  const [pendingDelete, setPendingDelete] = useState(null)
  const queryClient = useQueryClient()

  const { register, handleSubmit, reset, formState: { errors } } = useForm({ defaultValues: BLANK })

  const { data, isPending } = useQuery({
    queryKey: ['admin-services'],
    queryFn: serviceAPI.adminAll,
  })
  const services = data?.services ?? []

  const isCreating = editing === 'create'

  const openCreate = () => {
    reset(BLANK)
    setEditing('create')
  }

  const openEdit = (service) => {
    reset({
      name: service.name,
      description: service.description ?? '',
      basePrice: service.basePrice,
      sortOrder: service.sortOrder,
      isActive: service.isActive,
    })
    setEditing(service)
  }

  // TanStack Query v5 takes a filters object; the array form used previously
  // matched nothing, so the lists never refreshed after a save.
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-services'] })
    queryClient.invalidateQueries({ queryKey: ['services'] })
  }

  const saveMutation = useMutation({
    mutationFn: (values) =>
      isCreating ? serviceAPI.create(values) : serviceAPI.update(editing.id, values),
    onSuccess: () => {
      refresh()
      toast.success(isCreating ? 'Service created' : 'Service updated')
      setEditing(null)
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'Failed to save service')),
  })

  const deleteMutation = useMutation({
    mutationFn: (id) => serviceAPI.remove(id),
    onSuccess: () => {
      refresh()
      toast.success('Service deactivated')
      setPendingDelete(null)
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'Failed to deactivate')),
  })

  return (
    <div>
      <PageMeta title="Services — Admin" />

      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-3xl">Services</h1>
        <button type="button" onClick={openCreate} className="btn btn-gold btn-sm">
          <Plus size={16} /> Add Service
        </button>
      </header>

      {isPending ? (
        <PageLoader label="Loading services…" />
      ) : (
        <ul className="grid gap-3">
          {services.map((service) => (
            <li
              key={service.id}
              className="flex flex-wrap items-center gap-4 rounded-lg border border-line bg-surface px-6 py-5"
            >
              <div className="min-w-0 flex-1">
                <div className="mb-1 flex flex-wrap items-center gap-3">
                  <h2 className="font-display text-xl">{service.name}</h2>
                  {!service.isActive && <span className="badge badge-grey !text-[10px]">Inactive</span>}
                </div>
                <p className="mb-1 text-[13px] text-subtle">{service.description}</p>
                <p className="text-[15px] font-medium text-gold">{naira(service.basePrice)}</p>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => openEdit(service)}
                  aria-label={`Edit ${service.name}`}
                  className="rounded-sm border border-line p-2 text-subtle transition-colors hover:border-line-strong hover:text-cream"
                >
                  <Edit2 size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => setPendingDelete(service)}
                  disabled={!service.isActive}
                  aria-label={`Deactivate ${service.name}`}
                  className="rounded-sm border border-danger/30 p-2 text-danger transition-colors hover:bg-danger/10 disabled:opacity-30"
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
        title={isCreating ? 'Add Service' : 'Edit Service'}
      >
        <form onSubmit={handleSubmit((values) => saveMutation.mutate(values))} noValidate>
          <div className="mb-4">
            <label className="input-label" htmlFor="name">
              Service Name
            </label>
            <input
              id="name"
              {...register('name', { required: 'Name is required' })}
              className="input-field"
              placeholder="e.g. Wedding Photography"
            />
            {errors.name && <p className="input-error">{errors.name.message}</p>}
          </div>

          <div className="mb-4">
            <label className="input-label" htmlFor="description">
              Description
            </label>
            <textarea
              id="description"
              rows={3}
              {...register('description')}
              className="input-field resize-y"
            />
          </div>

          <div className="mb-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="input-label" htmlFor="basePrice">
                Base Price (₦)
              </label>
              <input
                id="basePrice"
                type="number"
                min={0}
                step={1000}
                {...register('basePrice', {
                  required: 'Price is required',
                  valueAsNumber: true,
                  min: { value: 0, message: 'Price cannot be negative' },
                })}
                className="input-field"
                placeholder="50000"
              />
              {errors.basePrice && <p className="input-error">{errors.basePrice.message}</p>}
            </div>
            <div>
              <label className="input-label" htmlFor="sortOrder">
                Sort Order
              </label>
              <input
                id="sortOrder"
                type="number"
                {...register('sortOrder', { valueAsNumber: true })}
                className="input-field"
                placeholder="0"
              />
            </div>
          </div>

          {!isCreating && (
            <label className="mb-6 flex items-center gap-2 text-sm">
              <input type="checkbox" {...register('isActive')} className="accent-gold" />
              Active (visible to clients)
            </label>
          )}

          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setEditing(null)} className="btn btn-ghost btn-sm">
              Cancel
            </button>
            <button type="submit" className="btn btn-gold btn-sm" disabled={saveMutation.isPending}>
              {saveMutation.isPending ? (
                <Spinner />
              ) : (
                <>
                  <Save size={15} /> Save
                </>
              )}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => deleteMutation.mutate(pendingDelete.id)}
        busy={deleteMutation.isPending}
        destructive
        title="Deactivate service?"
        confirmLabel="Deactivate"
        message={`"${pendingDelete?.name}" will be hidden from clients. Existing bookings keep their service details, and you can reactivate it at any time.`}
      />
    </div>
  )
}
