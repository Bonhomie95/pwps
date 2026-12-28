// src/pages/admin/AdminAvailability.jsx
import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { addDays, format } from 'date-fns'
import toast from 'react-hot-toast'
import { Save, Trash2 } from 'lucide-react'
import { apiErrorMessage, availabilityAPI } from '../../lib/api'
import { formatBookingDate, formatTime, naira } from '../../lib/format'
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
  const [priceDate, setPriceDate] = useState('')
  const [priceTime, setPriceTime] = useState('')
  const [priceAmount, setPriceAmount] = useState('')

  const { data: overridesData, isLoading: loadingOverrides } = useQuery({
    queryKey: ['price-overrides', priceDate],
    queryFn: () => availabilityAPI.getPriceOverrides(priceDate),
    enabled: Boolean(priceDate),
  })
  const overrides = overridesData?.overrides ?? []

  const refreshOverrides = () => {
    queryClient.invalidateQueries({ queryKey: ['price-overrides'] })
    queryClient.invalidateQueries({ queryKey: ['slots'] })
  }

  const setOverride = useMutation({
    mutationFn: () =>
      availabilityAPI.setPriceOverride({
        date: priceDate,
        startTime: priceTime,
        price: Number(priceAmount),
      }),
    onSuccess: () => {
      refreshOverrides()
      setPriceTime('')
      setPriceAmount('')
      toast.success('Price override set')
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'Could not set price')),
  })

  const deleteOverride = useMutation({
    mutationFn: availabilityAPI.deletePriceOverride,
    onSuccess: () => {
      refreshOverrides()
      toast.success('Override removed')
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'Could not remove override')),
  })

  return (
    <div>
      <PageMeta title="Availability — Admin" />
      <BusySign on={loadingHours || loadingBlocked || loadingOverrides} />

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
          <p className="mb-6 text-sm text-subtle">
            Override the price for one time slot on one date — useful for peak days. Slots without
            an override use the service&apos;s base price. Services with packages aren&apos;t
            affected: clients always pay the price of the package they choose.
          </p>

          <div className="mb-6 flex flex-wrap items-end gap-3">
            <div>
              <label className="input-label" htmlFor="priceDate">
                Date
              </label>
              <input
                id="priceDate"
                type="date"
                value={priceDate}
                min={tomorrow()}
                onChange={(event) => setPriceDate(event.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="input-label" htmlFor="priceTime">
                Time Slot
              </label>
              <select
                id="priceTime"
                value={priceTime}
                onChange={(event) => setPriceTime(event.target.value)}
                className="input-field"
              >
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
                Custom Price (₦)
              </label>
              <input
                id="priceAmount"
                type="number"
                min={0}
                step={1000}
                value={priceAmount}
                onChange={(event) => setPriceAmount(event.target.value)}
                className="input-field"
                placeholder="e.g. 80000"
              />
            </div>
            <button
              type="button"
              onClick={() => setOverride.mutate()}
              disabled={!priceDate || !priceTime || !priceAmount || setOverride.isPending}
              className="btn btn-gold"
            >
              {setOverride.isPending ? <Spinner /> : 'Set Price'}
            </button>
          </div>

          {priceDate && (
            <div>
              <p className="mb-3 text-[13px] text-subtle">
                Overrides for {formatBookingDate(priceDate, 'MMMM d, yyyy')}:
              </p>
              {overrides.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted">No overrides for this date</p>
              ) : (
                <ul className="grid gap-2">
                  {overrides.map((override) => (
                    <li
                      key={override.id}
                      className="flex items-center justify-between gap-4 rounded-md border border-line bg-surface px-4 py-2.5"
                    >
                      <span className="text-sm">{formatTime(override.startTime)} slot</span>
                      <span className="font-medium text-gold">{naira(override.price)}</span>
                      <button
                        type="button"
                        onClick={() => deleteOverride.mutate(override.id)}
                        aria-label="Remove override"
                        className="p-1.5 text-danger hover:bg-danger/10"
                      >
                        <Trash2 size={14} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
