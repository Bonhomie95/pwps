// src/lib/format.js — shared formatting so currency and dates read the same
// everywhere (they were hand-rolled per page before).
import { format, parseISO } from 'date-fns'

export const naira = (amount) =>
  `${amount < 0 ? '−' : ''}₦${Math.abs(amount || 0).toLocaleString('en-NG')}`

const toDate = (value) => (typeof value === 'string' ? parseISO(value) : new Date(value))

/**
 * Booking dates are stored at UTC midnight. Formatting them in the browser's
 * local zone can render the previous day west of UTC, so read UTC parts.
 */
export const formatBookingDate = (value, pattern = 'EEEE, d MMMM yyyy') => {
  if (!value) return ''
  const utc = toDate(value)
  const local = new Date(utc.getUTCFullYear(), utc.getUTCMonth(), utc.getUTCDate())
  return format(local, pattern)
}

export const formatDateTime = (value, pattern = 'd MMM yyyy, HH:mm') => {
  if (!value) return ''
  return format(toDate(value), pattern)
}

export const formatDate = (value, pattern = 'd MMM yyyy') => {
  if (!value) return ''
  return format(toDate(value), pattern)
}

/** Today in Lagos as "yyyy-MM-dd", wherever the studio's laptop thinks it is. */
export const studioToday = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Lagos' })

export const fileSize = (bytes) =>
  bytes >= 1e9 ? `${(bytes / 1e9).toFixed(1)} GB` : `${Math.ceil(bytes / 1e6)} MB`

/** "13:00" -> "1:00 PM" */
export const formatTime = (time) => {
  const [h] = String(time).split(':').map(Number)
  if (Number.isNaN(h)) return time
  const suffix = h >= 12 ? 'PM' : 'AM'
  const hour = h % 12 === 0 ? 12 : h % 12
  return `${hour}:00 ${suffix}`
}

/** "Wedding Photography — Premium": what was booked, with the package if there is one. */
export const bookingTitle = (booking) =>
  [booking.service?.name, booking.package?.name].filter(Boolean).join(' — ')

export const initials = (first = '', last = '') =>
  `${first.charAt(0)}${last.charAt(0)}`.toUpperCase() || '?'
