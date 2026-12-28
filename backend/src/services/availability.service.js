// src/services/availability.service.js
//
// One place that answers "can this day and hour be booked, and if not, why?". The
// calendar, the time slots, new bookings and moved bookings all ask here, so they can
// never disagree.
import { BlockedDate, Booking, SiteSetting, WorkingHours } from '../models/index.js'
import { generateBookingRef } from '../models/Booking.js'
import ApiError from '../utils/ApiError.js'
import {
  addUTCDays, formatHour, hourOf, studioToday, toDateString, utcDayOfWeek,
} from '../utils/date.js'

// Edited in Admin → Settings. A blank setting falls back to the value here.
const DEFAULT_RULES = {
  booking_advance_days: 1,
  booking_max_future_days: 0, // 0 = no maximum
  booking_daily_studio_limit: 5, // 0 = no limit
  booking_reschedule_notice_days: 1,
}

export const getBookingRules = async () => {
  const saved = await SiteSetting.find({ key: { $in: Object.keys(DEFAULT_RULES) } }).lean()
  const rule = (key) => {
    const value = Number.parseInt(saved.find((s) => s.key === key)?.value, 10)
    return value >= 0 ? value : DEFAULT_RULES[key]
  }

  return {
    // Same-day sessions would need every hour checked against the clock, so 1 is the least.
    advanceDays: Math.max(1, rule('booking_advance_days')),
    maxFutureDays: rule('booking_max_future_days'),
    dailyStudioLimit: rule('booking_daily_studio_limit') || Infinity,
    rescheduleNoticeDays: Math.max(1, rule('booking_reschedule_notice_days')),
  }
}

export const countDays = (n) => `${n} day${n === 1 ? '' : 's'}`

/**
 * Every day from `from` to `to`, both included, keyed by "YYYY-MM-DD".
 *
 * `reason` is null on a day that can be booked. `full` tells days lost to other
 * bookings apart from days the studio never offered.
 *
 * @param {{ studioShoot?: boolean, ignoreBooking?: import('mongoose').Types.ObjectId }} options
 *   `ignoreBooking` leaves one booking out of the count, so moving it can't clash with itself.
 */
export const getDays = async (from, to, { studioShoot = false, ignoreBooking = null } = {}) => {
  const range = { $gte: from, $lte: to }
  const [rules, blockedDates, workingHours, bookings] = await Promise.all([
    getBookingRules(),
    BlockedDate.find({ date: range }).lean(),
    WorkingHours.find({ isOpen: true }).lean(),
    Booking.find({ scheduledDate: range, status: 'CONFIRMED', _id: { $ne: ignoreBooking } })
      .select('scheduledDate startTime studioSeat service')
      .populate('service', 'isStudioShoot')
      .lean(),
  ])

  const firstDate = addUTCDays(studioToday(), rules.advanceDays)
  const lastDate = rules.maxFutureDays ? addUTCDays(studioToday(), rules.maxFutureDays) : null
  const days = new Map()

  for (let date = from; date <= to; date = addUTCDays(date, 1)) {
    const key = toDateString(date)
    const blocked = blockedDates.find((b) => toDateString(b.date) === key)
    const hours = workingHours.find((h) => h.dayOfWeek === utcDayOfWeek(date))
    const booked = bookings.filter((b) => toDateString(b.scheduledDate) === key)
    // Counted from the service as it is now, so ticking or unticking it takes effect at once.
    const studioShoots = booked.filter((b) => b.service?.isStudioShoot !== false).length

    const takenTimes = new Set(booked.map((b) => b.startTime))
    const times = []
    for (let hour = hourOf(hours?.openTime); hour < hourOf(hours?.closeTime); hour += 1) {
      times.push(formatHour(hour))
    }

    let reason = null
    let full = false
    if (date < firstDate) {
      reason = `Please book at least ${countDays(rules.advanceDays)} in advance`
    } else if (lastDate && date > lastDate) {
      reason = `Online booking is open for the next ${countDays(rules.maxFutureDays)}. Contact us for a later date.`
    } else if (blocked) {
      reason = blocked.reason || 'The studio is not available on this date'
    } else if (!hours) {
      reason = 'The studio is closed on this day'
    } else if (
      times.every((time) => takenTimes.has(time)) ||
      (studioShoot && studioShoots >= rules.dailyStudioLimit)
    ) {
      reason = 'This day is fully booked'
      full = true
    }

    days.set(key, {
      date: key, reason, full, hours, times, takenTimes,
      takenSeats: new Set(booked.map((b) => b.studioSeat)),
    })
  }

  return days
}

export const getDay = async (date, options) =>
  (await getDays(date, date, options)).get(toDateString(date))

const lowestFree = (taken) => {
  let seat = 1
  while (taken.has(seat)) seat += 1
  return seat
}

/**
 * Saves a booking onto its date and time, or throws when it can't have them.
 *
 * Reading first gives the client a clear reason, but two of them can read "free" at the
 * same moment. The unique indexes on Booking decide who really gets the place.
 *
 * @param {{ studioShoot: boolean, byStudio?: boolean }} options `byStudio` skips the
 *   opening rules, for when the studio puts back a booking it had cancelled.
 */
export const saveInSlot = async (booking, { studioShoot, byStudio = false }) => {
  // Every lost race means someone else took a place, so a day fills long before 30 tries.
  for (let attempt = 0; attempt < 30; attempt += 1) {
    const day = await getDay(booking.scheduledDate, { studioShoot, ignoreBooking: booking._id })

    if (!byStudio) {
      if (day.reason) throw day.full ? ApiError.conflict(day.reason) : ApiError.badRequest(day.reason)
      if (!day.times.includes(booking.startTime)) {
        throw ApiError.badRequest(`Slots are available from ${day.hours.openTime} to ${day.hours.closeTime}`)
      }
    }
    if (day.takenTimes.has(booking.startTime)) {
      throw ApiError.conflict('This time slot is already booked')
    }

    booking.studioSeat = studioShoot ? lowestFree(day.takenSeats) : null
    try {
      return await booking.save()
    } catch (err) {
      if (err?.code !== 11000) throw err
      if (err.keyPattern?.bookingRef) booking.bookingRef = generateBookingRef()
      // Otherwise someone took this hour or this place a moment ago: look again.
    }
  }
  throw ApiError.conflict('Many people are booking this day right now. Please try again.')
}
