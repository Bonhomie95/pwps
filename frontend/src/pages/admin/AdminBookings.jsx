// src/pages/admin/AdminBookings.jsx — the studio's schedule: what is ahead, one day, or all.
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { addDays, format, parseISO } from 'date-fns'
import { CalendarDays, ChevronLeft, ChevronRight, Search } from 'lucide-react'
import { apiErrorMessage, bookingAPI } from '../../lib/api'
import { STATUS_BADGE, STATUS_LABELS } from '../../lib/bookingStatus'
import { bookingTitle, formatBookingDate, naira, studioToday } from '../../lib/format'
import BookingDetails from '../../components/admin/BookingDetails'
import PageMeta from '../../components/ui/PageMeta'
import { BusySign, PageLoader } from '../../components/ui/Spinner'
import EmptyState from '../../components/ui/EmptyState'
import ErrorState from '../../components/ui/ErrorState'

const chip = (isActive) =>
  `min-h-10 rounded-sm border px-4 text-xs transition-colors ${
    isActive
      ? 'border-gold bg-gold/15 text-gold'
      : 'border-line text-subtle hover:border-line-strong hover:text-cream'
  }`

/** What the client still owes; for a cancelled booking, what the studio has had from them. */
const money = ({ status, totalPrice, amountPaid }) => {
  if (status === 'CANCELLED') return amountPaid > 0 ? `${naira(amountPaid)} was paid` : ''
  if (amountPaid >= totalPrice) return 'Paid'
  return amountPaid > 0 ? `${naira(totalPrice - amountPaid)} left to pay` : 'Not paid'
}

export default function AdminBookings() {
  // Kept in the address, so a day can be linked to and "back" returns to the same list.
  const [params, setParams] = useSearchParams()
  const { show = '', status = '', search = '', page = '1' } = Object.fromEntries(params)
  const [opened, setOpened] = useState(null)

  const today = studioToday()
  const day = /^\d{4}-\d{2}-\d{2}$/.test(show) ? show : null

  /** Any change but the page number itself starts again from page one. */
  const go = (changes) =>
    setParams(
      Object.fromEntries(
        Object.entries({ show, status, search, ...changes }).filter(([, value]) => value),
      ),
    )
  const goToDay = (step) => go({ show: format(addDays(parseISO(day), step), 'yyyy-MM-dd') })

  const { data, isPending, isPlaceholderData, error, refetch } = useQuery({
    queryKey: ['admin-bookings', show, status, search, page],
    queryFn: () =>
      bookingAPI.adminGetAll({
        ...(search ? { search } : day ? { date: day } : show === 'all' ? {} : { from: today }),
        status: status || undefined,
        page,
        limit: 30,
      }),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  })

  const days = []
  for (const booking of data?.bookings ?? []) {
    if (days.at(-1)?.date !== booking.scheduledDate) {
      days.push({ date: booking.scheduledDate, bookings: [] })
    }
    days.at(-1).bookings.push(booking)
  }

  return (
    <div>
      <PageMeta title="Bookings — Admin" />
      <BusySign on={isPlaceholderData} />

      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl">Bookings</h1>
          {data && (
            <p className="mt-1 text-[13px] text-subtle">
              {data.total} {data.total === 1 ? 'booking' : 'bookings'}
            </p>
          )}
        </div>
        <form
          role="search"
          onSubmit={(event) => {
            event.preventDefault()
            go({ search: new FormData(event.currentTarget).get('search').trim() })
          }}
          className="flex w-full gap-2 sm:w-auto"
        >
          <input
            key={search}
            type="search"
            name="search"
            defaultValue={search}
            aria-label="Find a booking"
            placeholder="Reference, name or phone"
            className="input-field !py-2.5 sm:w-64"
          />
          <button type="submit" className="btn btn-outline btn-sm" aria-label="Search">
            <Search size={15} />
          </button>
        </form>
      </header>

      <div className="mb-6 flex flex-wrap gap-x-8 gap-y-3">
        {search ? (
          <button type="button" onClick={() => go({ search: '' })} className={chip(true)}>
            Results for “{search}” ✕
          </button>
        ) : (
          <div role="group" aria-label="Which days" className="flex flex-wrap gap-2">
            <button type="button" aria-pressed={!show} onClick={() => go({ show: '' })} className={chip(!show)}>
              Upcoming
            </button>
            <button
              type="button"
              aria-pressed={Boolean(day)}
              onClick={() => go({ show: today })}
              className={chip(Boolean(day))}
            >
              One day
            </button>
            <button
              type="button"
              aria-pressed={show === 'all'}
              onClick={() => go({ show: 'all' })}
              className={chip(show === 'all')}
            >
              All
            </button>
          </div>
        )}

        <div role="group" aria-label="Status" className="flex flex-wrap gap-2">
          {Object.entries({ '': 'Any status', ...STATUS_LABELS }).map(([value, name]) => (
            <button
              key={value}
              type="button"
              aria-pressed={status === value}
              onClick={() => go({ status: value })}
              className={chip(status === value)}
            >
              {name}
            </button>
          ))}
        </div>
      </div>

      {day && !search && (
        <div className="mb-6 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => goToDay(-1)}
            aria-label="Previous day"
            className="flex size-11 items-center justify-center rounded-sm border border-line text-subtle hover:text-cream"
          >
            <ChevronLeft size={18} />
          </button>
          <input
            type="date"
            value={day}
            onChange={(event) => event.target.value && go({ show: event.target.value })}
            aria-label="Day to show"
            className="input-field !w-auto !py-2.5 scheme-dark"
          />
          <button
            type="button"
            onClick={() => goToDay(1)}
            aria-label="Next day"
            className="flex size-11 items-center justify-center rounded-sm border border-line text-subtle hover:text-cream"
          >
            <ChevronRight size={18} />
          </button>
          {day !== today && (
            <button type="button" onClick={() => go({ show: today })} className={chip(false)}>
              Today
            </button>
          )}
        </div>
      )}

      {isPending ? (
        <PageLoader label="Loading bookings…" />
      ) : error ? (
        <ErrorState message={apiErrorMessage(error)} onRetry={refetch} />
      ) : days.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title={day && !search ? `Nothing on ${format(parseISO(day), 'EEEE, d MMMM')}` : 'No bookings here'}
          description={
            search
              ? 'Try the booking reference on its own.'
              : status
                ? `Nothing with the status “${STATUS_LABELS[status]}”.`
                : 'New bookings appear here by themselves.'
          }
        />
      ) : (
        days.map(({ date, bookings }) => (
          <section key={date} className="mb-6">
            <h2 className="mb-2 font-display text-xl">{formatBookingDate(date)}</h2>
            <ul className="panel overflow-hidden">
              {bookings.map((booking) => (
                <li key={booking.id} className="border-b border-line last:border-0">
                  <button
                    type="button"
                    onClick={() => setOpened(booking)}
                    className="grid w-full grid-cols-[3.25rem_1fr_auto] items-center gap-4 px-4 py-3.5 text-left text-[13px] transition-colors hover:bg-surface-2 sm:grid-cols-[6.5rem_1fr_auto] sm:px-5"
                  >
                    <span className="tabular-nums">
                      {booking.startTime}
                      <span className="hidden sm:inline"> – {booking.endTime}</span>
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[15px]">
                        {booking.guestFirstName} {booking.guestLastName}
                      </span>
                      <span className="block text-subtle">{bookingTitle(booking)}</span>
                    </span>
                    <span className="text-right">
                      <span className={`badge ${STATUS_BADGE[booking.status] ?? 'badge-grey'}`}>
                        {STATUS_LABELS[booking.status]}
                      </span>
                      <span className="mt-1 block text-subtle">{money(booking)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}

      {data?.totalPages > 1 && (
        <nav aria-label="Pages" className="mt-6 flex flex-wrap justify-center gap-2">
          {Array.from({ length: data.totalPages }, (_, index) => {
            const number = String(index + 1)
            return (
              <button
                key={number}
                type="button"
                onClick={() => go({ page: number })}
                aria-current={page === number ? 'page' : undefined}
                className={chip(page === number)}
              >
                {number}
              </button>
            )
          })}
        </nav>
      )}

      {opened && (
        <BookingDetails booking={opened} onChange={setOpened} onClose={() => setOpened(null)} />
      )}
    </div>
  )
}
