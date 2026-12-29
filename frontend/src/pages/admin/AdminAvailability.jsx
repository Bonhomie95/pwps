// src/pages/admin/AdminAvailability.jsx
import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { addDays, format } from 'date-fns'
import toast from 'react-hot-toast'
import { Edit2, Save, Trash2 } from 'lucide-react'
import { apiErrorMessage, availabilityAPI } from '../../lib/api'
import { formatBookingDate, formatTime, naira } from '../../lib/format'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import ErrorState from '../../components/ui/ErrorState'
import Modal from '../../components/ui/Modal'
import PageMeta from '../../components/ui/PageMeta'
import Spinner, { BusySign } from '../../components/ui/Spinner'

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

const TABS = [
  { key: 'hours', label: 'Working Hours' },
  { key: 'blocked', label: 'Block Dates' },
  { key: 'pricing', label: 'Slot Pricing' },
]

// Sessions are whole-hour slots, so the picker offers hours rather than a free
// time input — a "14:30" from <input type="time"> was rejected by the API.
const HOUR_OPTIONS = Array.from({ length: 24 }, (_, hour) => `${String(hour).padStart(2, '0')}:00`)

const tomorrow = () => format(addDays(new Date(), 1), 'yyyy-MM-dd')

export default function AdminAvailability() {
  const [tab, setTab] = useState('hours')
  const queryClient = useQueryClient()

  // ─── Working hours ─────────────────────────────────────────────────────────
  const { data: hoursData, isLoading: loadingHours } = useQuery({
    queryKey: ['working-hours'],
    queryFn: availabilityAPI.getHours,
  })

  const [draftHours, setDraftHours] = useState([])
  useEffect(() => {
    if (hoursData?.hours) setDraftHours(hoursData.hours)
  }, [hoursData])

  const editHour = (dayOfWeek, field, value) =>
    setDraftHours((current) =>
      current.map((hour) => (hour.dayOfWeek === dayOfWeek ? { ...hour, [field]: value } : hour)),
    )

  const saveHours = useMutation({
    mutationFn: (hours) => availabilityAPI.updateHours({ hours }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['working-hours'] })
      queryClient.invalidateQueries({ queryKey: ['slots'] })
      toast.success('Working hours updated')
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'Could not save hours')),
  })

  // ─── Blocked dates ─────────────────────────────────────────────────────────
  const [blockDate, setBlockDate] = useState('')
  const [blockReason, setBlockReason] = useState('')

  const { data: blockedData, isLoading: loadingBlocked } = useQuery({
    queryKey: ['blocked-dates'],
    queryFn: availabilityAPI.getBlocked,
  })
  const blocked = blockedData?.blocked ?? []

  const refreshBlocked = () => {
    queryClient.invalidateQueries({ queryKey: ['blocked-dates'] })
    queryClient.invalidateQueries({ queryKey: ['slots'] })
  }

  const addBlocked = useMutation({
    mutationFn: () => availabilityAPI.addBlocked({ date: blockDate, reason: blockReason }),
    onSuccess: () => {
      refreshBlocked()
      setBlockDate('')
      setBlockReason('')
      toast.success('Date blocked')
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'Could not block date')),
  })

  const removeBlocked = useMutation({
    mutationFn: availabilityAPI.removeBlocked,
    onSuccess: () => {
      refreshBlocked()
      toast.success('Date unblocked')
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'Could not unblock date')),
  })

  // ─── Slot pricing ──────────────────────────────────────────────────────────
  const [editingPrice, setEditingPrice] = useState(null) // the special price being changed
  const [deletingPrice, setDeletingPrice] = useState(null)

  const specials = useQuery({
    queryKey: ['price-overrides'],
    queryFn: availabilityAPI.getPriceOverrides,
  })

  const changePrices = (mutationFn, message) => ({
    mutationFn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['price-overrides'] })
      queryClient.invalidateQueries({ queryKey: ['slots'] })
      setEditingPrice(null)
      setDeletingPrice(null)
      toast.success(message)
    },
    onError: (error) => toast.error(apiErrorMessage(error)),
  })
  const savePrice = useMutation(
    changePrices((values) => availabilityAPI.setPriceOverride(values), 'Special price saved'),
  )
  const deletePrice = useMutation(
    changePrices((id) => availabilityAPI.deletePriceOverride(id), 'Special price deleted'),
  )

  const addPrice = (event) => {
    event.preventDefault()
    const form = event.currentTarget
    savePrice.mutate(Object.fromEntries(new FormData(form)), {
      // The date and amount stay, ready for that day's next busy hour.
      onSuccess: () => (form.elements.startTime.value = ''),
    })
  }

  // Saving the same date and hour again replaces the amount.
  const changePrice = (event) => {
    event.preventDefault()
    savePrice.mutate({ ...editingPrice, price: new FormData(event.currentTarget).get('price') })
  }

  const whenOf = (special) =>
    `${formatBookingDate(special.date, 'EEE, d MMM yyyy')}, ${formatTime(special.startTime)}`

  return (
    <div>
      <PageMeta title="Availability — Admin" />
      <BusySign on={loadingHours || loadingBlocked || specials.isLoading} />

      <h1 className="mb-6 font-display text-3xl">Availability &amp; Pricing</h1>

      <div role="tablist" className="mb-8 flex border-b border-line">
        {TABS.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`border-b-2 px-6 py-3 text-[13px] transition-colors ${
              tab === key
                ? 'border-gold text-gold'
                : 'border-transparent text-subtle hover:text-cream'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* ── Working hours ── */}
      {tab === 'hours' && (
        <div className="max-w-2xl">
          <p className="mb-6 text-sm text-subtle">
            Set the studio&apos;s operating hours for each day of the week. Slots are generated
            hourly between the open and close times.
          </p>

          {draftHours.map((hour) => (
            <div
              key={hour.dayOfWeek}
              className="flex flex-wrap items-center gap-4 border-b border-line py-3.5"
            >
              <label className="flex w-28 cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={hour.isOpen}
                  onChange={(event) => editHour(hour.dayOfWeek, 'isOpen', event.target.checked)}
                  className="accent-gold"
                />
                <span className={`text-sm ${hour.isOpen ? 'text-cream' : 'text-muted'}`}>
                  {DAYS[hour.dayOfWeek]}
                </span>
              </label>

              {hour.isOpen ? (
                <div className="flex items-center gap-3">
                  <select
                    value={hour.openTime}
                    aria-label={`${DAYS[hour.dayOfWeek]} opening time`}
                    onChange={(event) => editHour(hour.dayOfWeek, 'openTime', event.target.value)}
                    className="rounded-sm border border-line bg-surface-2 px-2.5 py-1.5 text-[13px] text-cream"
                  >
                    {HOUR_OPTIONS.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                  <span className="text-[13px] text-muted">to</span>
                  <select
                    value={hour.closeTime}
                    aria-label={`${DAYS[hour.dayOfWeek]} closing time`}
                    onChange={(event) => editHour(hour.dayOfWeek, 'closeTime', event.target.value)}
                    className="rounded-sm border border-line bg-surface-2 px-2.5 py-1.5 text-[13px] text-cream"
                  >
                    {HOUR_OPTIONS.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                  {hour.closeTime <= hour.openTime && (
                    <span className="text-xs text-danger">Close must be after open</span>
                  )}
                </div>
              ) : (
                <span className="text-[13px] text-muted">Closed</span>
              )}
            </div>
          ))}

          <button
            type="button"
            onClick={() => saveHours.mutate(draftHours)}
            disabled={
              saveHours.isPending ||
              draftHours.some((hour) => hour.isOpen && hour.closeTime <= hour.openTime)
            }
            className="btn btn-gold mt-6"
          >
            {saveHours.isPending ? (
              <Spinner />
            ) : (
              <>
                <Save size={15} /> Save Hours
              </>
            )}
          </button>
        </div>
      )}

      {/* ── Blocked dates ── */}
      {tab === 'blocked' && (
        <div className="max-w-2xl">
          <p className="mb-6 text-sm text-subtle">
            Block specific dates — holidays, personal days, maintenance. Clients cannot book these.
          </p>

          <div className="mb-6 flex flex-wrap gap-3">
            <input
              type="date"
              value={blockDate}
              min={tomorrow()}
              onChange={(event) => setBlockDate(event.target.value)}
              aria-label="Date to block"
              className="input-field flex-1"
            />
            <input
              value={blockReason}
              onChange={(event) => setBlockReason(event.target.value)}
              className="input-field flex-2"
              placeholder="Reason (shown to clients, optional)"
              aria-label="Reason"
            />
            <button
              type="button"
              onClick={() => addBlocked.mutate()}
              disabled={!blockDate || addBlocked.isPending}
              className="btn btn-gold"
            >
              {addBlocked.isPending ? <Spinner /> : 'Block'}
            </button>
          </div>

          {blocked.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted">No blocked dates</p>
          ) : (
            <ul className="grid gap-2">
              {blocked.map((entry) => (
                <li
                  key={entry.id}
                  className="flex items-center justify-between gap-3 rounded-md border border-line bg-surface px-4 py-3"
                >
                  <div>
                    <p className="text-sm font-medium">{formatBookingDate(entry.date)}</p>
                    {entry.reason && <p className="mt-0.5 text-xs text-muted">{entry.reason}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeBlocked.mutate(entry.id)}
                    aria-label={`Unblock ${formatBookingDate(entry.date)}`}
                    className="p-1.5 text-danger hover:bg-danger/10"
                  >
                    <Trash2 size={15} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* ── Slot pricing ── */}
      {tab === 'pricing' && (
        <div className="max-w-3xl">
          <p id="price-hint" className="mb-6 text-sm leading-relaxed text-subtle">
            Charge more for a busy hour, or less for a quiet one. The amount is added to the price
            of any service or package when the session starts at that hour on that day, and clients
            see it in their cart. For a discount, type a minus first, like -5000.
          </p>

          <form onSubmit={addPrice} className="mb-8 flex flex-wrap items-end gap-3">
            <div>
              <label className="input-label" htmlFor="priceDate">
                Date
              </label>
              <input
                id="priceDate"
                name="date"
                type="date"
                required
                min={tomorrow()}
                className="input-field"
              />
            </div>
            <div>
              <label className="input-label" htmlFor="priceTime">
                Start time
              </label>
              <select id="priceTime" name="startTime" required className="input-field">
                <option value="">Select…</option>
                {HOUR_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {formatTime(option)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="input-label" htmlFor="priceAmount">
                Amount to add (₦)
              </label>
              <input
                id="priceAmount"
                name="price"
                type="number"
                step="any"
                required
                aria-describedby="price-hint"
                className="input-field"
                placeholder="e.g. 20000"
              />
            </div>
            <button type="submit" disabled={savePrice.isPending} className="btn btn-gold">
              {savePrice.isPending ? <Spinner /> : 'Add'}
            </button>
          </form>

          {specials.isError && (
            <ErrorState message={apiErrorMessage(specials.error)} onRetry={specials.refetch} />
          )}
          {specials.data?.overrides.length === 0 && (
            <p className="panel p-6 text-sm text-subtle">
              No special prices yet. Every hour costs the normal price.
            </p>
          )}
          {specials.data?.overrides.length > 0 && (
            <ul className="panel">
              {specials.data.overrides.map((special) => (
                <li
                  key={special.id}
                  className="flex items-center gap-4 border-b border-line px-5 py-3 last:border-0"
                >
                  <p className="min-w-0 flex-1 text-sm">{whenOf(special)}</p>
                  <p className="font-medium tabular-nums text-gold">
                    {special.price > 0 && '+'}
                    {naira(special.price)}
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingPrice(special)}
                      aria-label={`Change the price for ${whenOf(special)}`}
                      className="rounded-sm border border-line p-2 text-subtle transition-colors hover:border-line-strong hover:text-cream"
                    >
                      <Edit2 size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingPrice(special)}
                      aria-label={`Delete the price for ${whenOf(special)}`}
                      className="rounded-sm border border-danger/30 p-2 text-danger transition-colors hover:bg-danger/10"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-4 text-[13px] text-subtle">
            Bookings already made keep their price, also when the client moves to another hour.
          </p>

          <Modal
            open={Boolean(editingPrice)}
            onClose={() => setEditingPrice(null)}
            title="Change special price"
            size="sm"
          >
            <form onSubmit={changePrice}>
              <p className="mb-5 text-sm">{editingPrice && whenOf(editingPrice)}</p>
              <label className="input-label" htmlFor="newPrice">
                Amount to add (₦)
              </label>
              <input
                id="newPrice"
                name="price"
                type="number"
                step="any"
                required
                defaultValue={editingPrice?.price}
                className="input-field"
              />
              <div className="mt-8 flex justify-end gap-3">
                <button type="button" onClick={() => setEditingPrice(null)} className="btn btn-ghost btn-sm">
                  Cancel
                </button>
                <button type="submit" disabled={savePrice.isPending} className="btn btn-gold btn-sm">
                  {savePrice.isPending ? <Spinner /> : 'Save'}
                </button>
              </div>
            </form>
          </Modal>

          <ConfirmDialog
            open={Boolean(deletingPrice)}
            onCancel={() => setDeletingPrice(null)}
            onConfirm={() => deletePrice.mutate(deletingPrice.id)}
            busy={deletePrice.isPending}
            destructive
            title="Delete special price?"
            confirmLabel="Delete"
            message={`${deletingPrice && whenOf(deletingPrice)} will cost the normal price again.`}
          />
        </div>
      )}
    </div>
  )
}
