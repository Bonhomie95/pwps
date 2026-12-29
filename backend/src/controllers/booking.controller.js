// src/controllers/booking.controller.js
import { Booking, Extra, Service, SlotPriceOverride } from '../models/index.js'
import {
  countDays, getBookingRules, getDay, getDays, saveInSlot,
} from '../services/availability.service.js'
import { notifyMovedBooking, notifyNewBooking, sendReceipt } from '../services/notification.service.js'
import ApiError from '../utils/ApiError.js'
import asyncHandler from '../utils/asyncHandler.js'
import {
  addUTCDays, formatHour, hourOf, startOfUTCDay, studioToday, toDateString,
} from '../utils/date.js'

// ─── SHARED ──────────────────────────────────────────────────────────────────

/** The date and time fields that always change together. */
const sessionTimes = (scheduledDate, startTime, chosenPackage) => ({
  scheduledDate,
  startTime,
  endTime: formatHour(hourOf(startTime) + (chosenPackage?.coverageHours ?? 1)),
  // The email about a new or moved booking already does the job of a next-day reminder.
  reminderSentAt: scheduledDate <= addUTCDays(studioToday(), 1) ? new Date() : null,
})

/** Names and prices always come from the database, never from the request. */
const priceExtras = async (wanted) => {
  if (!wanted?.length) return []
  const offered = await Extra.find({ _id: { $in: wanted.map((w) => w.id) }, isActive: true })

  return wanted.map(({ id, quantity }) => {
    const extra = offered.find((o) => o.id === id)
    if (!extra) {
      throw ApiError.badRequest('One of your extras is no longer available. Please choose again.')
    }
    return { name: extra.name, price: extra.price, quantity }
  })
}

/** What a special hour adds or takes off, as a line of its own in the cart and on the booking. */
const peakLine = (special) =>
  special
    ? { name: special.price > 0 ? 'Peak time' : 'Off-peak discount', price: special.price, quantity: 1 }
    : null

const canMoveWithoutEmail = (booking, viewer) =>
  Boolean(viewer && (viewer.role === 'ADMIN' || booking.user?._id.equals(viewer._id)))

/**
 * A booking as its client sees it. Anyone holding the reference can open it, so contact
 * details, the studio's notes and individual payments stay out.
 */
const clientView = (booking, { rules, viewer }) => {
  const {
    id, bookingRef, status, guestFirstName, guestLastName, service, extras,
    scheduledDate, startTime, endTime, totalPrice, amountPaid, package: chosenPackage,
  } = booking.toJSON()

  return {
    id, bookingRef, status, guestFirstName, guestLastName, service, package: chosenPackage, extras,
    scheduledDate, startTime, endTime, totalPrice, amountPaid,
    canMove:
      status === 'CONFIRMED' &&
      (viewer?.role === 'ADMIN' ||
        booking.scheduledDate >= addUTCDays(studioToday(), rules.rescheduleNoticeDays)),
    moveNoticeDays: rules.rescheduleNoticeDays,
    // Lets the page skip asking a signed-in owner for the booking's email.
    isMine: canMoveWithoutEmail(booking, viewer),
  }
}

const isStudioShoot = async (serviceId) =>
  Boolean(serviceId && (await Service.findById(serviceId).select('isStudioShoot'))?.isStudioShoot)

// ─── CREATE BOOKING ──────────────────────────────────────────────────────────
export const createBooking = asyncHandler(async (req, res) => {
  const {
    serviceId, packageId, extras, scheduledDate, startTime, firstName, lastName, email, phone, notes,
  } = req.body

  const service = await Service.findOne({ _id: serviceId, isActive: true })
  if (!service) throw ApiError.notFound('Service not found')

  const chosenPackage = packageId ? service.packages.id(packageId) : null
  if (!chosenPackage && (packageId || service.packages.length)) {
    throw ApiError.badRequest(
      packageId ? 'That package is no longer available. Please choose another.' : 'Please choose a package',
    )
  }

  const bookingDate = startOfUTCDay(scheduledDate)
  if (!bookingDate) throw ApiError.badRequest('Invalid date')

  const sessionPrice = chosenPackage?.price ?? service.basePrice
  const peak = peakLine(await SlotPriceOverride.findOne({ date: bookingDate, startTime }))
  const added = [...(await priceExtras(extras)), ...(peak ? [peak] : [])]

  const booking = new Booking({
    user: req.user?._id ?? null,
    guestFirstName: firstName,
    guestLastName: lastName,
    guestEmail: email,
    guestPhone: phone,
    service: service._id,
    package: chosenPackage?.toObject() ?? null,
    extras: added,
    // A discount can bring a booking down to nothing, never below it.
    totalPrice: Math.max(0, added.reduce((sum, e) => sum + e.price * e.quantity, sessionPrice)),
    notes: notes || null,
    ...sessionTimes(bookingDate, startTime, chosenPackage),
  })
  await saveInSlot(booking, { studioShoot: service.isStudioShoot })
  await booking.populate([{ path: 'service' }, { path: 'user' }])

  // Notifications must never fail the booking itself.
  notifyNewBooking(booking).catch((err) => console.error('Notification failed:', err.message))

  res.status(201).json({
    booking: clientView(booking, { rules: await getBookingRules(), viewer: req.user }),
    message: 'Your session is reserved.',
  })
})

// ─── CALENDAR ────────────────────────────────────────────────────────────────
/** Which days of a month can be booked, for the service being booked. */
export const getCalendar = asyncHandler(async (req, res) => {
  const from = startOfUTCDay(`${req.params.month}-01`)
  const to = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth() + 1, 0))
  const days = await getDays(from, to, { studioShoot: await isStudioShoot(req.query.service) })

  res.json({ days: [...days.values()].map(({ date, reason, full }) => ({ date, reason, full })) })
})

// ─── AVAILABLE SLOTS FOR A DATE ──────────────────────────────────────────────
export const getAvailableSlots = asyncHandler(async (req, res) => {
  const bookingDate = startOfUTCDay(req.params.date)
  if (!bookingDate) throw ApiError.badRequest('Invalid date')

  const [day, specials] = await Promise.all([
    getDay(bookingDate, { studioShoot: await isStudioShoot(req.query.service) }),
    SlotPriceOverride.find({ date: bookingDate }).lean(),
  ])
  if (day.reason) return res.json({ slots: [], reason: day.reason })

  res.json({
    slots: day.times.map((startTime) => {
      const endTime = formatHour(hourOf(startTime) + 1)
      return {
        startTime,
        endTime,
        available: !day.takenTimes.has(startTime),
        peak: peakLine(specials.find((s) => s.startTime === startTime)),
        label: `${startTime} – ${endTime}`,
      }
    }),
  })
})

// ─── CLIENT: MY BOOKINGS ─────────────────────────────────────────────────────
export const getMyBookings = asyncHandler(async (req, res) => {
  const [bookings, rules] = await Promise.all([
    Booking.find({ user: req.user._id }).populate('service').sort({ scheduledDate: -1 }),
    getBookingRules(),
  ])

  res.json({ bookings: bookings.map((b) => clientView(b, { rules, viewer: req.user })) })
})

// ─── PUBLIC: LOOK UP BY REFERENCE ────────────────────────────────────────────
const findByRef = async (ref) => {
  const booking = await Booking.findOne({ bookingRef: ref.toUpperCase() }).populate('service')
  if (!booking) throw ApiError.notFound('Booking not found')
  return booking
}

export const getBookingByRef = asyncHandler(async (req, res) => {
  const booking = await findByRef(req.params.ref)
  res.json({ booking: clientView(booking, { rules: await getBookingRules(), viewer: req.user }) })
})

// ─── CLIENT: MOVE A BOOKING ──────────────────────────────────────────────────
export const moveBooking = asyncHandler(async (req, res) => {
  const booking = await findByRef(req.params.ref)
  const rules = await getBookingRules()

  // 403, never 401: the website signs people out when it sees a 401.
  if (!canMoveWithoutEmail(booking, req.user) && req.body.email !== booking.guestEmail) {
    throw ApiError.forbidden('That is not the email this booking was made with')
  }
  if (booking.status !== 'CONFIRMED') {
    throw ApiError.badRequest('This booking can no longer be moved')
  }
  if (
    req.user?.role !== 'ADMIN' &&
    booking.scheduledDate < addUTCDays(studioToday(), rules.rescheduleNoticeDays)
  ) {
    throw ApiError.badRequest(
      `Bookings can be moved up to ${countDays(rules.rescheduleNoticeDays)} before the session. Please contact us.`,
    )
  }

  const { startTime } = req.body
  const scheduledDate = startOfUTCDay(req.body.scheduledDate)
  const before = { scheduledDate: booking.scheduledDate, startTime: booking.startTime }
  if (scheduledDate.getTime() === before.scheduledDate.getTime() && startTime === before.startTime) {
    throw ApiError.badRequest('That is already your date and time')
  }

  // The price was agreed when the client booked, so it stays as it was.
  booking.set(sessionTimes(scheduledDate, startTime, booking.package))
  await saveInSlot(booking, { studioShoot: booking.service?.isStudioShoot })

  notifyMovedBooking(booking, before).catch((err) => console.error('Notification failed:', err.message))

  res.json({ booking: clientView(booking, { rules, viewer: req.user }), message: 'Your booking has been moved.' })
})

// ─── ADMIN: LIST BOOKINGS ────────────────────────────────────────────────────
export const adminGetBookings = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1)
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20))

  const filter = {}
  if (req.query.status) filter.status = req.query.status
  if (req.query.date) {
    const date = startOfUTCDay(req.query.date)
    if (!date) throw ApiError.badRequest('Invalid date filter')
    filter.scheduledDate = date
  }
  if (req.query.from || req.query.to) {
    filter.scheduledDate = filter.scheduledDate ?? {}
    if (req.query.from) filter.scheduledDate.$gte = startOfUTCDay(req.query.from)
    if (req.query.to) filter.scheduledDate.$lt = addUTCDays(startOfUTCDay(req.query.to), 1)
  }

  // Clients quote their reference when they write to pay, so that has to lead to the
  // booking. Every word must match something, so "Ada Obi" finds a first and last name.
  const words = String(req.query.search ?? '').split(/[\s#]+/).filter(Boolean).slice(0, 5)
  if (words.length) {
    filter.$and = words.map((word) => ({
      $or: ['bookingRef', 'guestFirstName', 'guestLastName', 'guestEmail', 'guestPhone'].map(
        (field) => ({
          [field]: { $regex: word.replace(/[^\p{L}\p{N}]/gu, '\\$&'), $options: 'i' },
        }),
      ),
    }))
  }

  // A schedule reads forwards from its first day; everything else, latest first.
  const order = req.query.from || req.query.date ? 1 : -1

  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .populate('service')
      .populate('user')
      .sort({ scheduledDate: order, startTime: order })
      .skip((page - 1) * limit)
      .limit(limit),
    Booking.countDocuments(filter),
  ])

  res.json({
    bookings: bookings.map((b) => b.toJSON()),
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  })
})

const findBooking = async (id) => {
  const booking = await Booking.findById(id).populate('service')
  if (!booking) throw ApiError.notFound('Booking not found')
  return booking
}

// ─── ADMIN: UPDATE STATUS, NOTES OR TOTAL ────────────────────────────────────
export const adminUpdateBookingStatus = asyncHandler(async (req, res) => {
  const { status, adminNotes, totalPrice } = req.body
  const booking = await findBooking(req.params.id)

  // Only confirmed bookings hold their hour, so one coming back has to win it again.
  const returning = status === 'CONFIRMED' && booking.status !== 'CONFIRMED'
  if (status !== undefined) booking.status = status
  if (adminNotes !== undefined) booking.adminNotes = adminNotes
  if (totalPrice !== undefined) booking.totalPrice = totalPrice

  if (returning) {
    await saveInSlot(booking, { studioShoot: booking.service?.isStudioShoot, byStudio: true })
  } else {
    await booking.save()
  }

  res.json({ booking: booking.toJSON() })
})

// ─── ADMIN: PAYMENTS ─────────────────────────────────────────────────────────
export const addPayment = asyncHandler(async (req, res) => {
  const { amount, method, note } = req.body
  const paidAt = startOfUTCDay(req.body.paidAt || toDateString(studioToday()))
  if (paidAt > studioToday()) throw ApiError.badRequest('The payment date can’t be in the future')

  const booking = await Booking.findByIdAndUpdate(
    req.params.id,
    { $push: { payments: { amount, method, note: note || null, paidAt } } },
    { returnDocument: 'after', runValidators: true },
  ).populate('service')
  if (!booking) throw ApiError.notFound('Booking not found')

  // Waited for, so the studio knows whether the client has the receipt or still needs one.
  const receiptSent = req.body.sendReceipt ? await sendReceipt(booking, booking.payments.at(-1)) : null

  res.status(201).json({ booking: booking.toJSON(), receiptSent })
})

export const removePayment = asyncHandler(async (req, res) => {
  const booking = await Booking.findByIdAndUpdate(
    req.params.id,
    { $pull: { payments: { _id: req.params.paymentId } } },
    { returnDocument: 'after' },
  ).populate('service')
  if (!booking) throw ApiError.notFound('Booking not found')

  res.json({ booking: booking.toJSON() })
})
