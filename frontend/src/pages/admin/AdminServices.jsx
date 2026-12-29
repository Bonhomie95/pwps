// src/pages/admin/AdminServices.jsx
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useFieldArray, useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { Edit2, Plus, Save, Trash2 } from 'lucide-react'
import { apiErrorMessage, serviceAPI } from '../../lib/api'
import { naira } from '../../lib/format'
import ExtrasManager from '../../components/admin/ExtrasManager'
import Modal from '../../components/ui/Modal'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import PageMeta from '../../components/ui/PageMeta'
import Spinner from '../../components/ui/Spinner'
import { PageLoader } from '../../components/ui/Spinner'

const TIERS = ['Basic', 'Standard', 'Premium', 'Luxury']
const BLANK = {
  name: '',
  description: '',
  basePrice: '',
  sortOrder: 0,
  isActive: true,
  isStudioShoot: true,
  packages: [],
}
const BLANK_PACKAGE = {
  name: '',
  price: '',
  editedPhotos: '',
  outfits: '',
  coverageHours: '',
  includes: '',
  benefits: '',
}

const PACKAGE_NUMBERS = [
  ['editedPhotos', 'Edited pictures', 1],
  ['outfits', 'Outfits', 1],
  ['coverageHours', 'Coverage (hours)', 0.5],
]
const PACKAGE_LISTS = [
  ['includes', 'Services included', 'Two photographers\nPrivate online gallery'],
  ['benefits', 'Other benefits', 'Photo book\nLarge framed print'],
]

// The form edits a package's lists as text, one item per line.
const toLines = (text) =>
  text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)

const toPayload = ({ basePrice, packages, ...values }) => ({
  ...values,
  // With packages, the API takes the base price from the cheapest one.
  ...(packages.length === 0 && { basePrice }),
  packages: packages.map((pkg) => ({
    ...pkg,
    includes: toLines(pkg.includes),
    benefits: toLines(pkg.benefits),
  })),
})

export default function AdminServices() {
  const [editing, setEditing] = useState(null) // null | 'create' | service
  const [pendingDelete, setPendingDelete] = useState(null)
  const queryClient = useQueryClient()

  const {
    register,
    control,
    getValues,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({ defaultValues: BLANK })
  const { fields, append, remove } = useFieldArray({ control, name: 'packages' })

  const addPackage = () => {
    const used = getValues('packages').map((pkg) => pkg.name)
    append({ ...BLANK_PACKAGE, name: TIERS.find((tier) => !used.includes(tier)) ?? '' })
  }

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
      isStudioShoot: service.isStudioShoot,
      packages: (service.packages ?? []).map((pkg) => ({
        ...pkg,
        includes: pkg.includes.join('\n'),
        benefits: pkg.benefits.join('\n'),
      })),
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
      isCreating
        ? serviceAPI.create(toPayload(values))
        : serviceAPI.update(editing.id, toPayload(values)),
    onSuccess: () => {
      refresh()
      toast.success(isCreating ? 'Service created' : 'Service updated')
      setEditing(null)
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'Failed to save service')),
  })

  const deleteMutation = useMutation({
    mutationFn: (id) => serviceAPI.remove(id),
    onSuccess: ({ message }) => {
      refresh()
      toast.success(message) // deleted, or only hidden because clients have booked it
      setPendingDelete(null)
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'Failed to delete')),
  })

  return (
    <div>
      <PageMeta title="Services — Admin" />

      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl">Services</h1>
          <p className="mt-1 text-[13px] text-subtle">
            Each service is a category on the site. Give it packages so clients can compare and
            choose one.
          </p>
        </div>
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
                <p className="text-[15px] font-medium text-gold">
                  {service.packages?.length > 0 && 'From '}
                  {naira(service.basePrice)}
                </p>
                <p className="mt-1 text-[13px] text-subtle">
                  {service.packages?.map((pkg) => pkg.name).join(' · ') || 'No packages yet'}
                  {!service.isStudioShoot && ' · Not a studio shoot'}
                </p>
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
                  aria-label={`Delete ${service.name}`}
                  className="rounded-sm border border-danger/30 p-2 text-danger transition-colors hover:bg-danger/10"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <ExtrasManager />

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={isCreating ? 'Add Service' : 'Edit Service'}
        size="lg"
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
            {fields.length === 0 && (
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
            )}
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

          <fieldset className="mb-6 border-t border-line pt-5">
            <legend className="sr-only">Packages</legend>
            <h3 className="font-display text-lg">Packages</h3>
            <p className="mb-4 text-[13px] text-subtle">
              Shown side by side, cheapest first. Leave a number blank if it doesn&apos;t apply.
            </p>

            {fields.map((field, index) => {
              const path = `packages.${index}`
              const packageErrors = errors.packages?.[index]
              return (
                <fieldset key={field.id} className="mb-4 rounded-sm border border-line p-4">
                  <legend className="sr-only">Package {index + 1}</legend>

                  <div className="mb-4 grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="input-label" htmlFor={`${path}.name`}>
                        Package Name
                      </label>
                      <input
                        id={`${path}.name`}
                        {...register(`${path}.name`, { required: 'Name is required' })}
                        className="input-field"
                        placeholder="e.g. Premium"
                      />
                      {packageErrors?.name && (
                        <p className="input-error">{packageErrors.name.message}</p>
                      )}
                    </div>
                    <div>
                      <label className="input-label" htmlFor={`${path}.price`}>
                        Price (₦)
                      </label>
                      <input
                        id={`${path}.price`}
                        type="number"
                        min={0}
                        step={1000}
                        {...register(`${path}.price`, {
                          required: 'Price is required',
                          valueAsNumber: true,
                          min: { value: 0, message: 'Price cannot be negative' },
                        })}
                        className="input-field"
                        placeholder="50000"
                      />
                      {packageErrors?.price && (
                        <p className="input-error">{packageErrors.price.message}</p>
                      )}
                    </div>
                  </div>

                  <div className="mb-4 grid gap-4 sm:grid-cols-3">
                    {PACKAGE_NUMBERS.map(([key, label, step]) => (
                      <div key={key}>
                        <label className="input-label" htmlFor={`${path}.${key}`}>
                          {label}
                        </label>
                        <input
                          id={`${path}.${key}`}
                          type="number"
                          min={step}
                          step={step}
                          {...register(`${path}.${key}`, {
                            setValueAs: (value) => (value === '' || value == null ? null : +value),
                            min: { value: step, message: `At least ${step}, or leave blank` },
                          })}
                          className="input-field"
                          placeholder="—"
                        />
                        {packageErrors?.[key] && (
                          <p className="input-error">{packageErrors[key].message}</p>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="mb-3 grid gap-4 sm:grid-cols-2">
                    {PACKAGE_LISTS.map(([key, label, placeholder]) => (
                      <div key={key}>
                        <label className="input-label" htmlFor={`${path}.${key}`}>
                          {label} <span className="normal-case tracking-normal">(one per line)</span>
                        </label>
                        <textarea
                          id={`${path}.${key}`}
                          rows={4}
                          {...register(`${path}.${key}`)}
                          className="input-field resize-y"
                          placeholder={placeholder}
                        />
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => remove(index)}
                    className="inline-flex items-center gap-2 py-2 text-[13px] text-danger hover:underline"
                  >
                    <Trash2 size={14} /> Remove package {index + 1}
                  </button>
                </fieldset>
              )
            })}

            <button type="button" onClick={addPackage} className="btn btn-outline btn-sm">
              <Plus size={15} /> Add package
            </button>
          </fieldset>

          <label className="mb-4 flex items-start gap-2 text-sm">
            <input type="checkbox" {...register('isStudioShoot')} className="mt-1 accent-gold" />
            <span>
              Studio shoot
              <span className="block text-[13px] text-subtle">
                Counts towards the daily limit on studio shoots. Untick it for weddings and other
                events away from the studio.
              </span>
            </span>
          </label>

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
        title="Delete service?"
        confirmLabel="Delete"
        message={`“${pendingDelete?.name}” and its packages will be deleted for good. If clients have already booked it, it is hidden instead, so their bookings stay complete. To hide it for a while, edit it and untick “Active”.`}
      />
    </div>
  )
}
