// src/controllers/admin.controller.js
import { Booking, Inquiry, SiteSetting, User } from '../models/index.js'
import ApiError from '../utils/ApiError.js'
import asyncHandler from '../utils/asyncHandler.js'
import { addUTCDays, todayUTC } from '../utils/date.js'

export const getDashboardStats = asyncHandler(async (req, res) => {
  const today = todayUTC()
  const tomorrow = addUTCDays(today, 1)
  const monthStart = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1))

  const [todayBookings, upcomingBookings, revenue, totalClients, unreadInquiries, recentBookings] =
    await Promise.all([
      Booking.countDocuments({
        scheduledDate: { $gte: today, $lt: tomorrow },
        status: 'CONFIRMED',
      }),
      Booking.countDocuments({ scheduledDate: { $gte: tomorrow }, status: 'CONFIRMED' }),
      // Sum in the database rather than pulling every booking into Node.
      Booking.aggregate([
        {
          $match: {
            scheduledDate: { $gte: monthStart },
            status: { $in: ['CONFIRMED', 'COMPLETED'] },
          },
        },
        { $group: { _id: null, total: { $sum: '$totalPrice' } } },
      ]),
      User.countDocuments({ role: 'CLIENT' }),
      Inquiry.countDocuments({ isRead: false }),
      Booking.find().populate('service').sort({ createdAt: -1 }).limit(10),
    ])

  res.json({
    stats: {
      todayBookings,
      upcomingBookings,
      monthRevenue: revenue[0]?.total ?? 0,
      totalClients,
      unreadInquiries,
    },
    recentBookings: recentBookings.map((b) => b.toJSON()),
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

/** Public subset — the footer/contact page needs these without a login. */
export const getPublicSettings = asyncHandler(async (req, res) => {
  const settings = await SiteSetting.find({
    key: { $regex: /^studio_/ },
  }).lean()

  res.json({ settings: Object.fromEntries(settings.map((s) => [s.key, s.value])) })
})
