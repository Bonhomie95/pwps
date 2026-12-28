// src/components/booking/SlotPicker.jsx
import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { addMonths, format, getDaysInMonth, parseISO, startOfMonth } from 'date-fns'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { apiErrorMessage, bookingAPI } from '../../lib/api'
import { useStudio } from '../../lib/useStudio'
import { whatsappLink } from '../../lib/whatsapp'
import ErrorState from '../ui/ErrorState'
import Spinner from '../ui/Spinner'

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

// Other people are booking too, so availability goes stale far sooner than page content.
const FRESH = { staleTime: 30_000 }

/**
 * The studio's calendar and the times of the chosen day, for booking and for moving a
 * booking. `date` is "yyyy-MM-dd", `slot` one of that day's slots.
 */
export default function SlotPicker({ serviceId, coverageHours, date, slot, onChange }) {
  const [month, setMonth] = useState(() => startOfMonth(date ? parseISO(date) : new Date()))
  const monthKey = format(month, 'yyyy-MM')
  const today = format(new Date(), 'yyyy-MM-dd')
  const studio = useStudio()

  const calendar = useQuery({
    queryKey: ['calendar', serviceId, monthKey],
    queryFn: () => bookingAPI.getCalendar(monthKey, serviceId),
    ...FRESH,
  })
  const slots = useQuery({
    queryKey: ['slots', serviceId, date],
    queryFn: () => bookingAPI.getSlots(date, serviceId),
    enabled: Boolean(date),
    ...FRESH,
  })

  // On a phone the times sit below the calendar, out of sight of the day just tapped.
  const timesRef = useRef(null)
  const justPicked = useRef(false)
  useEffect(() => {
    if (justPicked.current && slots.data) {
      justPicked.current = false
      timesRef.current?.scrollIntoView({ block: 'nearest' })
    }
  }, [slots.data])

  return (
    <>
      <div className="grid gap-8 md:grid-cols-2">
        {/* Calendar */}
        <div>
          <div className="mb-3 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setMonth((m) => addMonths(m, -1))}
              disabled={monthKey <= today.slice(0, 7)}
              aria-label="Previous month"
              className="flex size-11 items-center justify-center text-subtle hover:text-cream disabled:opacity-30"
            >
              <ChevronLeft size={20} />
            </button>
            <p aria-live="polite" className="font-display text-lg">
              {format(month, 'MMMM yyyy')}
            </p>
            <button
              type="button"
              onClick={() => setMonth((m) => addMonths(m, 1))}
              aria-label="Next month"
              className="flex size-11 items-center justify-center text-subtle hover:text-cream"
            >
              <ChevronRight size={20} />
            </button>
          </div>

          {calendar.isError ? (
            <ErrorState message={apiErrorMessage(calendar.error)} onRetry={calendar.refetch} />
          ) : (
            <div className="grid grid-cols-7 gap-1" aria-busy={calendar.isPending}>
              {WEEKDAYS.map((day) => (
                <div key={day} aria-hidden="true" className="py-1 text-center text-[11px] text-subtle">
                  {day.charAt(0)}
                </div>
              ))}

              {Array.from({ length: month.getDay() }, (_, i) => (
                <div key={`blank-${i}`} />
              ))}

              {Array.from({ length: getDaysInMonth(month) }, (_, i) => {
                const key = `${monthKey}-${String(i + 1).padStart(2, '0')}`
                const day = calendar.data?.days.find((d) => d.date === key)
                const isSelected = key === date
                const isPast = key < today

                return (
                  <button
                    key={key}
                    type="button"
                    // An unavailable day can still be tapped: its reason then shows beside it.
                    disabled={!day || isPast}
                    aria-label={`${format(parseISO(key), 'EEEE, d MMMM yyyy')}${
                      day?.reason && !isPast ? `. Not available: ${day.reason}` : ''
                    }`}
                    aria-pressed={isSelected}
                    onClick={() => {
                      justPicked.current = true
                      onChange({ date: key, slot: null })
                    }}
                    className={`aspect-square rounded-sm border text-[13px] transition-colors ${
                      isSelected
                        ? 'border-gold bg-gold font-medium text-ink'
                        : !day || isPast
                          ? 'cursor-default border-transparent text-line-strong'
                          : day.reason
                            ? 'border-transparent text-muted line-through hover:border-line'
                            : 'border-line bg-surface-2 text-cream hover:border-gold'
                    } ${day ? '' : 'animate-pulse'}`}
                  >
                    {i + 1}
                  </button>
                )
              })}
            </div>
          )}

          <p className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-subtle">
            {calendar.isPending ? (
              'Checking the studio’s calendar…'
            ) : (
              <>
                <span className="flex items-center gap-2">
                  <span className="size-4 rounded-sm border border-line bg-surface-2" /> Available
                </span>
                <span className="flex items-center gap-2">
                  <span className="text-muted line-through">12</span> Not available
                </span>
              </>
            )}
          </p>
        </div>

        {/* Times */}
        <div ref={timesRef} className="scroll-mb-28 scroll-mt-24">
          <p className="mb-4 text-[13px] text-subtle md:pt-3">
            {date
              ? `${format(parseISO(date), 'EEEE, d MMMM')}, Lagos time`
              : 'Choose a day to see its times.'}
          </p>

          {date && slots.isPending && <Spinner />}
          {slots.isError && (
            <ErrorState message={apiErrorMessage(slots.error)} onRetry={slots.refetch} />
          )}
          {slots.data?.reason && (
            <p role="status" className="text-sm">
              {slots.data.reason}
            </p>
          )}

          <div className="grid grid-cols-2 gap-2">
            {slots.data?.slots.map((option) => {
              const isSelected = slot?.startTime === option.startTime
              // A slot is one hour long; with hours of coverage, only its start time is true.
              const time = coverageHours ? option.startTime : option.label
              return (
                <button
                  key={option.startTime}
                  type="button"
                  disabled={!option.available}
                  aria-label={option.available ? undefined : `${time}, taken`}
                  aria-pressed={isSelected}
                  onClick={() => onChange({ date, slot: option })}
                  className={`min-h-11 rounded-sm border p-2.5 text-center text-[13px] transition-colors ${
                    isSelected
                      ? 'border-gold bg-gold/15 text-cream'
                      : option.available
                        ? 'border-line bg-surface-2 text-cream hover:border-gold'
                        : 'cursor-default border-transparent text-muted line-through'
                  }`}
                >
                  {time}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {studio.whatsapp && (
        <p className="mt-6 text-[13px] text-subtle">
          Can&apos;t find a day that suits you?{' '}
          <a
            href={whatsappLink(studio.whatsapp, 'Hello, I would like to book a session on another date.')}
            target="_blank"
            rel="noreferrer noopener"
            className="text-gold underline-offset-4 hover:underline"
          >
            Message us on WhatsApp
          </a>
        </p>
      )}
    </>
  )
}
