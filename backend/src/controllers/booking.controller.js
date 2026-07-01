// src/controllers/booking.controller.js
import { validationResult } from 'express-validator'
import { v4 as uuidv4 } from 'uuid'
import prisma from '../config/db.js'
import { notifyNewBooking } from '../services/notification.service.js'

// Generate a short booking reference
const generateBookingRef = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  return Array.from({ length: 8 }, () => chars[Math.floor(Math.random() * chars.length)]).join('')
}

// ─── CREATE BOOKING ──────────────────────────────────────────────────────────
export const createBooking = async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) return res.status(422).json({ errors: errors.array() })

  const {
    serviceId, scheduledDate, startTime,
    firstName, lastName, email, phone, notes,
  } = req.body

  try {
    // 1. Check service exists
    const service = await prisma.service.findUnique({ where: { id: serviceId, isActive: true } })
    if (!service) return res.status(404).json({ error: 'Service not found' })

    // 2. Parse and validate date
    const bookingDate = new Date(scheduledDate)
    bookingDate.setHours(0, 0, 0, 0)
    const today = new Date(); today.setHours(0, 0, 0, 0)
    if (bookingDate <= today) return res.status(400).json({ error: 'Please book at least 1 day in advance' })

    // 3. Check date not blocked
    const isBlocked = await prisma.blockedDate.findUnique({ where: { date: bookingDate } })
    if (isBlocked) return res.status(400).json({ error: 'Studio is not available on this date' })

    // 4. Check working hours for this day
    const dayOfWeek = bookingDate.getDay()
    const workingHours = await prisma.workingHours.findUnique({ where: { dayOfWeek } })
    if (!workingHours?.isOpen) return res.status(400).json({ error: 'Studio is closed on this day' })

    // 5. Validate time slot is within working hours
    const [startHour] = startTime.split(':').map(Number)
    const [openHour] = workingHours.openTime.split(':').map(Number)
    const [closeHour] = workingHours.closeTime.split(':').map(Number)
    if (startHour < openHour || startHour >= closeHour) {
      return res.status(400).json({ error: `Slots available from ${workingHours.openTime} to ${workingHours.closeTime}` })
    }

    // 6. Check slot is not already booked
    const [endHour] = [startHour + 1]
    const endTime = `${String(endHour).padStart(2, '0')}:00`
    const existingBooking = await prisma.booking.findFirst({
      where: {
        scheduledDate: bookingDate,
        startTime,
        status: { in: ['CONFIRMED', 'COMPLETED'] },
      },
    })
    if (existingBooking) return res.status(409).json({ error: 'This time slot is already booked' })

    // 7. Determine price (check for override first)
    const priceOverride = await prisma.slotPriceOverride.findUnique({
      where: { date_startTime: { date: bookingDate, startTime } }
    })
    const totalPrice = priceOverride ? priceOverride.price : service.basePrice

    // 8. Create booking
    let bookingRef
    let unique = false
    while (!unique) {
      bookingRef = generateBookingRef()
      const existing = await prisma.booking.findUnique({ where: { bookingRef } })
      if (!existing) unique = true
    }

    const booking = await prisma.booking.create({
      data: {
        bookingRef,
        userId: req.user?.id || null,
        guestFirstName: firstName,
        guestLastName: lastName,
        guestEmail: email,
        guestPhone: phone,
        serviceId,
        scheduledDate: bookingDate,
        startTime,
        endTime,
        totalPrice,
        notes,
        status: 'CONFIRMED',
      },
      include: { service: true, user: true },
    })

    // 9. Send notifications (non-blocking)
    notifyNewBooking(booking).catch(console.error)

    res.status(201).json({ booking, message: 'Booking confirmed! Check your email for details.' })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Booking failed. Please try again.' })
  }
}

// ─── GET AVAILABLE SLOTS FOR A DATE ──────────────────────────────────────────
export const getAvailableSlots = async (req, res) => {
  const { date } = req.params
  try {
    const bookingDate = new Date(date)
    bookingDate.setHours(0, 0, 0, 0)

    const today = new Date(); today.setHours(0, 0, 0, 0)
    if (bookingDate <= today) return res.json({ slots: [], reason: 'Past date' })

    // Check blocked
    const isBlocked = await prisma.blockedDate.findUnique({ where: { date: bookingDate } })
    if (isBlocked) return res.json({ slots: [], reason: isBlocked.reason || 'Studio unavailable' })

    // Check working hours
    const dayOfWeek = bookingDate.getDay()
    const workingHours = await prisma.workingHours.findUnique({ where: { dayOfWeek } })
    if (!workingHours?.isOpen) return res.json({ slots: [], reason: 'Studio closed' })

    // Generate all 1hr slots
    const [openHour] = workingHours.openTime.split(':').map(Number)
    const [closeHour] = workingHours.closeTime.split(':').map(Number)
    const allSlots = []
    for (let h = openHour; h < closeHour; h++) {
      allSlots.push(`${String(h).padStart(2, '0')}:00`)
    }

    // Get booked slots
    const booked = await prisma.booking.findMany({
      where: {
        scheduledDate: bookingDate,
        status: { in: ['CONFIRMED'] },
      },
      select: { startTime: true },
    })
    const bookedTimes = new Set(booked.map(b => b.startTime))

    // Get price overrides for this date
    const overrides = await prisma.slotPriceOverride.findMany({
      where: { date: bookingDate },
    })
    const overrideMap = Object.fromEntries(overrides.map(o => [o.startTime, o.price]))

    // Build slot list
    const slots = allSlots.map(time => {
      const [h] = time.split(':').map(Number)
      const endTime = `${String(h + 1).padStart(2, '0')}:00`
      return {
        startTime: time,
        endTime,
        available: !bookedTimes.has(time),
        priceOverride: overrideMap[time] || null,
        label: `${time} – ${endTime}`,
      }
    })

    res.json({ slots, workingHours })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to fetch available slots' })
  }
}

// ─── GET MY BOOKINGS (authenticated client) ───────────────────────────────────
export const getMyBookings = async (req, res) => {
  try {
    const bookings = await prisma.booking.findMany({
      where: { userId: req.user.id },
      include: { service: true },
      orderBy: { scheduledDate: 'desc' },
    })
    res.json({ bookings })
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch bookings' })
  }
}

// ─── GET BOOKING BY REF (public, for confirmation page) ──────────────────────
export const getBookingByRef = async (req, res) => {
  const { ref } = req.params
  try {
    const booking = await prisma.booking.findUnique({
      where: { bookingRef: ref.toUpperCase() },
      include: { service: true },
    })
    if (!booking) return res.status(404).json({ error: 'Booking not found' })
    // Only return non-sensitive fields for public lookup
    const { adminNotes, userId, ...safeBooking } = booking
    res.json({ booking: safeBooking })
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch booking' })
  }
}

// ─── ADMIN: GET ALL BOOKINGS ──────────────────────────────────────────────────
export const adminGetBookings = async (req, res) => {
  const { status, date, page = 1, limit = 20 } = req.query
  try {
    const where = {}
    if (status) where.status = status
    if (date) {
      const d = new Date(date); d.setHours(0,0,0,0)
      where.scheduledDate = d
    }
    const [bookings, total] = await Promise.all([
      prisma.booking.findMany({
        where,
        include: { service: true, user: true },
        orderBy: [{ scheduledDate: 'asc' }, { startTime: 'asc' }],
        skip: (page - 1) * limit,
        take: Number(limit),
      }),
      prisma.booking.count({ where }),
    ])
    res.json({ bookings, total, page: Number(page), totalPages: Math.ceil(total / limit) })
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch bookings' })
  }
}

// ─── ADMIN: UPDATE BOOKING STATUS ────────────────────────────────────────────
export const adminUpdateBookingStatus = async (req, res) => {
  const { id } = req.params
  const { status, adminNotes } = req.body
  try {
    const booking = await prisma.booking.update({
      where: { id },
      data: { status, adminNotes },
      include: { service: true },
    })
    res.json({ booking })
  } catch (err) {
    res.status(500).json({ error: 'Update failed' })
  }
}
