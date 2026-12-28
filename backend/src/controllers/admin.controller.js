// src/controllers/admin.controller.js
import { Booking, Inquiry, Service, SiteSetting, User } from '../models/index.js'
import ApiError from '../utils/ApiError.js'
import asyncHandler from '../utils/asyncHandler.js'
import { addUTCDays, studioToday } from '../utils/date.js'

/** The first day of a month counted from this one: 0 is this month, -1 the last. */
const monthStart = (offset) => {
  const today = studioToday()
  return new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + offset, 1))
}

export const getDashboardStats = asyncHandler(async (req, res) => {
  const today = studioToday()
  const tomorrow = addUTCDays(today, 1)

  const [todayBookings, upcomingBookings, totalClients, unreadInquiries, recentBookings] =
    await Promise.all([
      Booking.countDocuments({
        scheduledDate: { $gte: today, $lt: tomorrow },
        status: 'CONFIRMED',
      }),
      Booking.countDocuments({ scheduledDate: { $gte: tomorrow }, status: 'CONFIRMED' }),
      User.countDocuments({ role: 'CLIENT' }),
      Inquiry.countDocuments({ isRead: false }),
      Booking.find().populate('service').sort({ createdAt: -1 }).limit(10),
    ])

  res.json({
    stats: {
      todayBookings,
      upcomingBookings,
      totalClients,
      unreadInquiries,
    },
    recentBookings: recentBookings.map((b) => b.toJSON()),
  })
})

// ─── REVENUE AND PERFORMANCE ─────────────────────────────────────────────────
const MONTHS_SHOWN = 6
const byMonth = (field) => ({ $dateToString: { format: '%Y-%m', date: field } })

/**
 * The last six months, this one included. "Received" is money recorded as paid, in the
 * month it came in; "booked" is the value of sessions, in the month they take place.
 */
export const getPerformance = asyncHandler(async (req, res) => {
  const window = { $gte: monthStart(1 - MONTHS_SHOWN), $lt: monthStart(1) }
  const takingPlace = { scheduledDate: window, status: { $in: ['CONFIRMED', 'COMPLETED'] } }
  const totals = { value: { $sum: '$totalPrice' }, bookings: { $sum: 1 } }

  const [received, booked, services, statuses, upcoming] = await Promise.all([
    Booking.aggregate([
      { $unwind: '$payments' },
      { $match: { 'payments.paidAt': window } },
      { $group: { _id: byMonth('$payments.paidAt'), total: { $sum: '$payments.amount' } } },
    ]),
    Booking.aggregate([
      { $match: takingPlace },
      { $group: { _id: byMonth('$scheduledDate'), ...totals } },
    ]),
    Booking.aggregate([
      { $match: takingPlace },
      { $group: { _id: '$service', ...totals } },
      { $sort: { bookings: -1, value: -1 } },
      { $limit: 5 },
      { $lookup: { from: Service.collection.name, localField: '_id', foreignField: '_id', as: 'service' } },
      { $project: { _id: 0, name: { $first: '$service.name' }, value: 1, bookings: 1 } },
    ]),
    Booking.aggregate([
      { $match: { scheduledDate: window } },
      { $group: { _id: '$status', bookings: { $sum: 1 } } },
    ]),
    // What clients with a session ahead of them still have to pay.
    Booking.find({ status: 'CONFIRMED', scheduledDate: { $gte: studioToday() } })
      .select('totalPrice payments'),
  ])

  res.json({
    months: Array.from({ length: MONTHS_SHOWN }, (_, i) => {
      const month = monthStart(i + 1 - MONTHS_SHOWN).toISOString().slice(0, 7)
      const sessions = booked.find((b) => b._id === month)
      return {
        month,
        received: received.find((r) => r._id === month)?.total ?? 0,
        booked: sessions?.value ?? 0,
        bookings: sessions?.bookings ?? 0,
      }
    }),
    services,
    statuses: Object.fromEntries(statuses.map((s) => [s._id, s.bookings])),
    toCollect: upcoming.reduce((sum, b) => sum + Math.max(0, b.totalPrice - b.amountPaid), 0),
  })
})

// ─── SITE SETTINGS ───────────────────────────────────────────────────────────
const SETTING_KEY = /^[a-z0-9_]{1,64}$/

export const getSettings = asyncHandler(async (req, res) => {
  const settings = await SiteSetting.find().lean()
  res.json({ settings: Object.fromEntries(settings.map((s) => [s.key, s.value])) })
})

export const updateSettings = asyncHandler(async (req, res) => {
  const { settings } = req.body
  if (!settings || typeof settings !== 'object' || Array.isArray(settings)) {
    throw ApiError.badRequest('`settings` must be an object')
  }

  // Own properties only, with a strict key shape — the keys come straight from
  // a request body and are used to build database writes.
  const entries = Object.entries(settings).filter(([key]) => SETTING_KEY.test(key))
  if (!entries.length) throw ApiError.badRequest('No valid settings supplied')

  await SiteSetting.bulkWrite(
    entries.map(([key, value]) => ({
      updateOne: {
        filter: { key },
        update: { $set: { value: String(value ?? '') } },
        upsert: true,
      },
    })),
  )

  const updated = await SiteSetting.find().lean()
  res.json({
    message: 'Settings updated',
    settings: Object.fromEntries(updated.map((s) => [s.key, s.value])),
  })
})

/** Public subset: studio details and pages, plus the booking rules those pages quote. */
export const getPublicSettings = asyncHandler(async (req, res) => {
  const settings = await SiteSetting.find({
    key: { $regex: /^(studio|booking)_/ },
  }).lean()

  res.json({ settings: Object.fromEntries(settings.map((s) => [s.key, s.value])) })
})
