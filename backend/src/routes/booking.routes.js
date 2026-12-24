// src/routes/booking.routes.js
import { Router } from 'express'
import { body, param } from 'express-validator'
import {
  adminGetBookings, adminUpdateBookingStatus, createBooking,
  getAvailableSlots, getBookingByRef, getMyBookings,
} from '../controllers/booking.controller.js'
import { authenticate, optionalAuth, requireAdmin } from '../middleware/auth.middleware.js'
import { validate } from '../middleware/validate.middleware.js'
import { BOOKING_STATUSES } from '../models/Booking.js'

const router = Router()

// ─── PUBLIC ──────────────────────────────────────────────────────────────────
router.get(
  '/slots/:date',
  [param('date').matches(/^\d{4}-\d{2}-\d{2}$/).withMessage('Date must be YYYY-MM-DD')],
  validate,
  getAvailableSlots,
)

router.get('/ref/:ref', getBookingByRef)

router.post(
  '/',
  optionalAuth,
  [
    body('serviceId').isMongoId().withMessage('Please choose a service'),
    body('packageId').optional({ values: 'falsy' }).isMongoId().withMessage('Please choose a package'),
    body('scheduledDate').matches(/^\d{4}-\d{2}-\d{2}/).withMessage('Please choose a date'),
    body('startTime').matches(/^\d{2}:00$/).withMessage('Please choose a time slot'),
    body('firstName').trim().notEmpty().withMessage('First name is required'),
    body('lastName').trim().notEmpty().withMessage('Last name is required'),
    body('email').isEmail().normalizeEmail().withMessage('A valid email is required'),
    body('phone').trim().notEmpty().withMessage('Phone number is required'),
    body('notes').optional({ values: 'falsy' }).trim().isLength({ max: 2000 }),
  ],
  validate,
  createBooking,
)

// ─── CLIENT ──────────────────────────────────────────────────────────────────
router.get('/mine', authenticate, getMyBookings)

// ─── ADMIN ───────────────────────────────────────────────────────────────────
router.get('/admin', authenticate, requireAdmin, adminGetBookings)
router.put(
  '/admin/:id/status',
  authenticate,
  requireAdmin,
  [
    param('id').isMongoId(),
    body('status').optional().isIn(BOOKING_STATUSES).withMessage('Unknown status'),
    body('adminNotes').optional({ values: 'null' }).isLength({ max: 2000 }),
  ],
  validate,
  adminUpdateBookingStatus,
)

export default router
