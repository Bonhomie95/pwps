// src/routes/booking.routes.js
import { Router } from 'express'
import { body } from 'express-validator'
import {
  createBooking, getAvailableSlots, getMyBookings, getBookingByRef,
  adminGetBookings, adminUpdateBookingStatus,
} from '../controllers/booking.controller.js'
import { authenticate, requireAdmin, optionalAuth } from '../middleware/auth.middleware.js'

const router = Router()

// Public
router.get('/slots/:date', getAvailableSlots)
router.get('/ref/:ref', getBookingByRef)

// Create booking (guest or authenticated)
router.post('/', optionalAuth, [
  body('serviceId').notEmpty(),
  body('scheduledDate').isISO8601(),
  body('startTime').matches(/^\d{2}:00$/),
  body('firstName').trim().notEmpty(),
  body('lastName').trim().notEmpty(),
  body('email').isEmail().normalizeEmail(),
  body('phone').trim().notEmpty(),
], createBooking)

// Client
router.get('/mine', authenticate, getMyBookings)

// Admin
router.get('/admin', authenticate, requireAdmin, adminGetBookings)
router.put('/admin/:id/status', authenticate, requireAdmin, adminUpdateBookingStatus)

export default router
