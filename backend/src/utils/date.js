// src/utils/date.js — all booking dates are stored as UTC midnight.
//
// The previous implementation used `new Date(str)` + `setHours(0,0,0,0)`, which
// normalises to the *server's* local midnight. That silently shifted every
// booking by a day whenever the server's timezone (UTC on Render) differed from
// the studio's (WAT, UTC+1). Everything here is UTC-based so the stored day is
// the day the client actually picked.

/**
 * Normalise a "YYYY-MM-DD" string or Date to UTC midnight.
 * @returns {Date|null} null when the input is not a valid date.
 */
export const startOfUTCDay = (value) => {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null
    return new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()))
  }

  if (typeof value === 'string') {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value.trim())
    if (match) {
      const [, y, m, d] = match
      const date = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)))
      return Number.isNaN(date.getTime()) ? null : date
    }
  }

  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return null
  return new Date(Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate()))
}

// Lagos is one hour ahead of UTC all year; Nigeria has no daylight saving.
const STUDIO_OFFSET_MS = 60 * 60 * 1000

/** Today in Lagos, as UTC midnight like every stored date. */
export const studioToday = () => startOfUTCDay(new Date(Date.now() + STUDIO_OFFSET_MS))

/** The UTC day after `date`. */
export const addUTCDays = (date, days) => {
  const next = new Date(date)
  next.setUTCDate(next.getUTCDate() + days)
  return next
}

/** 0 = Sunday … 6 = Saturday, in UTC. */
export const utcDayOfWeek = (date) => date.getUTCDay()

/** "YYYY-MM-DD" for a UTC-midnight date. */
export const toDateString = (date) => date.toISOString().slice(0, 10)

/** "13:00" -> 13. Returns NaN for malformed input. */
export const hourOf = (time) => Number.parseInt(String(time).split(':')[0], 10)

/** 13 -> "13:00", 14.5 -> "14:30", 25 -> "01:00" */
export const formatHour = (hour) => {
  const minutes = Math.round((hour % 24) * 60)
  return [Math.floor(minutes / 60), minutes % 60].map((n) => String(n).padStart(2, '0')).join(':')
}

/** The moment a stored date and start time stand for, e.g. 13:00 in Lagos. */
export const sessionStart = (date, startTime) =>
  new Date(date.getTime() + hourOf(startTime) * 60 * 60 * 1000 - STUDIO_OFFSET_MS)
