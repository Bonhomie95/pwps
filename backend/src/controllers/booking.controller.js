// src/controllers/booking.controller.js
import crypto from 'node:crypto'
import { Booking, BlockedDate, Service, SlotPriceOverride, WorkingHours } from '../models/index.js'
import { notifyNewBooking } from '../services/notification.service.js'
import ApiError from '../utils/ApiError.js'
import asyncHandler from '../utils/asyncHandler.js'
import {
  addUTCDays, formatHour, hourOf, startOfUTCDay, todayUTC, utcDayOfWeek,
} from '../utils/date.js'

// Ambiguous characters (I, O, 0, 1) are excluded so refs can be read aloud.
const REF_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const REF_LENGTH = 8

const generateBookingRef = () =>
  Array.from(
    crypto.randomBytes(REF_LENGTH),
    (byte) => REF_ALPHABET[byte % REF_ALPHABET.length],
  ).join('')

// ─── CREATE BOOKING ──────────────────────────────────────────────────────────
export const createBooking = asyncHandler(async (req, res) => {
  const {
    serviceId, packageId, scheduledDate, startTime, firstName, lastName, email, phone, notes,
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
  if (bookingDate <= todayUTC()) throw ApiError.badRequest('Please book at least 1 day in advance')

  const blocked = await BlockedDate.findOne({ date: bookingDate })
  if (blocked) throw ApiError.badRequest(blocked.reason || 'Studio is not available on this date')

  const workingHours = await WorkingHours.findOne({ dayOfWeek: utcDayOfWeek(bookingDate) })
  if (!workingHours?.isOpen) throw ApiError.badRequest('Studio is closed on this day')

  const startHour = hourOf(startTime)
  const openHour = hourOf(workingHours.openTime)
  const closeHour = hourOf(workingHours.closeTime)
  if (Number.isNaN(startHour) || startHour < openHour || startHour >= closeHour) {
    throw ApiError.badRequest(
      `Slots are available from ${workingHours.openTime} to ${workingHours.closeTime}`,
    )
  }
  const endTime = formatHour(startHour + (chosenPackage?.coverageHours ?? 1))

  // A package costs what its card says. A slot override is one flat figure for every
  // service, so applying it here could sell the top package for a fraction of its price.
  const override = await SlotPriceOverride.findOne({ date: bookingDate, startTime })
  const totalPrice = chosenPackage?.price ?? override?.price ?? service.basePrice

  // The unique partial index on (scheduledDate, startTime) for CONFIRMED bookings
  // is what actually prevents a double booking; two concurrent requests can both
  // pass a findOne() check, but only one insert can win. Retry only on a ref
  // collision, and surface a slot collision as a 409.
  let booking
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      booking = await Booking.create({
        bookingRef: generateBookingRef(),
        user: req.user?._id ?? null,
        guestFirstName: firstName,
        guestLastName: lastName,
        guestEmail: email,
        guestPhone: phone,
        service: service._id,
        package: chosenPackage?.toObject() ?? null,
        scheduledDate: bookingDate,
        startTime,
        endTime,
        totalPrice,
        notes: notes || null,
        status: 'CONFIRMED',
      })
      break
    } catch (err) {
      if (err?.code !== 11000) throw err
      if (err.keyPattern?.scheduledDate) throw ApiError.conflict('This time slot is already booked')
      // Otherwise it was a bookingRef collision — generate a new one and retry.
    }
  }
  if (!booking) throw new Error('Could not allocate a unique booking reference')

  await booking.populate([{ path: 'service' }, { path: 'user' }])

  // Notifications must never fail the booking itself.
  notifyNewBooking(booking).catch((err) => console.error('Notification failed:', err.message))

  res.status(201).json({
    booking: booking.toJSON(),
    message: 'Booking confirmed! Check your email for details.',
  })
})

// ─── AVAILABLE SLOTS FOR A DATE ──────────────────────────────────────────────
export const getAvailableSlots = asyncHandler(async (req, res) => {
  const bookingDate = startOfUTCDay(req.params.date)
  if (!bookingDate) throw ApiError.badRequest('Invalid date')

  if (bookingDate <= todayUTC()) return res.json({ slots: [], reason: 'Past date' })

  const blocked = await BlockedDate.findOne({ date: bookingDate })
  if (blocked) return res.json({ slots: [], reason: blocked.reason || 'Studio unavailable' })

  const workingHours = await WorkingHours.findOne({ dayOfWeek: utcDayOfWeek(bookingDate) })
  if (!workingHours?.isOpen) return res.json({ slots: [], reason: 'Studio closed' })

  const [booked, overrides] = await Promise.all([
    Booking.find({ scheduledDate: bookingDate, status: 'CONFIRMED' }).select('startTime').lean(),
    SlotPriceOverride.find({ date: bookingDate }).lean(),
  ])

  const bookedTimes = new Set(booked.map((b) => b.startTime))
  const overrideMap = new Map(overrides.map((o) => [o.startTime, o.price]))

  const openHour = hourOf(workingHours.openTime)
  const closeHour = hourOf(workingHours.closeTime)

  const slots = []
  for (let hour = openHour; hour < closeHour; hour += 1) {
    const startTime = formatHour(hour)
    const endTime = formatHour(hour + 1)
    slots.push({
      startTime,
      endTime,
      available: !bookedTimes.has(startTime),
      priceOverride: overrideMap.get(startTime) ?? null,
      label: `${startTime} – ${endTime}`,
    })
  }

  res.json({ slots, workingHours: workingHours.toJSON() })
})

// ─── CLIENT: MY BOOKINGS ─────────────────────────────────────────────────────
export const getMyBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({ user: req.user._id })
    .populate('service')
    .sort({ scheduledDate: -1 })

  res.json({ bookings: bookings.map((b) => b.toJSON()) })
})

// ─── PUBLIC: LOOK UP BY REFERENCE ────────────────────────────────────────────
export const getBookingByRef = asyncHandler(async (req, res) => {
  const booking = await Booking.findOne({ bookingRef: req.params.ref.toUpperCase() })
    .populate('service')
    .select('-adminNotes -user')

  if (!booking) throw ApiError.notFound('Booking not found')
  res.json({ booking: booking.toJSON() })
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

  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .populate('service')
      .populate('user')
      .sort({ scheduledDate: 1, startTime: 1 })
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

// ─── ADMIN: UPDATE STATUS ────────────────────────────────────────────────────
export const adminUpdateBookingStatus = asyncHandler(async (req, res) => {
  const { status, adminNotes } = req.body

  const update = {}
  if (status !== undefined) update.status = status
  if (adminNotes !== undefined) update.adminNotes = adminNotes

  const booking = await Booking.findByIdAndUpdate(req.params.id, update, {
    new: true,
    runValidators: true,
  }).populate('service')

  if (!booking) throw ApiError.notFound('Booking not found')
  res.json({ booking: booking.toJSON() })
})
