// src/routes/booking.routes.js
import { Router } from 'express'
import { body, param, query } from 'express-validator'
import {
  addPayment, adminGetBookings, adminUpdateBookingStatus, createBooking, getAvailableSlots,
  getBookingByRef, getCalendar, getMyBookings, moveBooking, removePayment,
} from '../controllers/booking.controller.js'
import { authenticate, optionalAuth, requireAdmin } from '../middleware/auth.middleware.js'
import { validate } from '../middleware/validate.middleware.js'
import { BOOKING_STATUSES, PAYMENT_METHODS } from '../models/Booking.js'

const router = Router()

const slotRules = [
  body('scheduledDate').matches(/^\d{4}-\d{2}-\d{2}/).withMessage('Please choose a date'),
  body('startTime').matches(/^\d{2}:00$/).withMessage('Please choose a time slot'),
]

// ─── PUBLIC ──────────────────────────────────────────────────────────────────
router.get(
  '/calendar/:month',
  [
    param('month').matches(/^\d{4}-(0[1-9]|1[0-2])$/).withMessage('Month must be YYYY-MM'),
    query('service').optional().isMongoId(),
  ],
  validate,
  getCalendar,
)

router.get(
  '/slots/:date',
  [
    param('date').matches(/^\d{4}-\d{2}-\d{2}$/).withMessage('Date must be YYYY-MM-DD'),
    query('service').optional().isMongoId(),
  ],
  validate,
  getAvailableSlots,
)

router.get('/ref/:ref', optionalAuth, getBookingByRef)

router.post(
  '/ref/:ref/move',
  optionalAuth,
  [
    // Normalised exactly as it was when the booking was made, or the two may not match.
    body('email')
      .optional({ values: 'falsy' })
      .isEmail()
      .normalizeEmail()
      .withMessage('Please enter the email you booked with'),
    ...slotRules,
  ],
  validate,
  moveBooking,
)

router.post(
  '/',
  optionalAuth,
  [
    body('serviceId').isMongoId().withMessage('Please choose a service'),
    body('packageId').optional({ values: 'falsy' }).isMongoId().withMessage('Please choose a package'),
    body('extras').optional().isArray({ max: 30 }).withMessage('Please choose your extras again'),
    body('extras.*.id').isMongoId().withMessage('Please choose your extras again'),
    body('extras.*.quantity').isInt({ min: 1, max: 50 }).toInt().withMessage('Choose between 1 and 50'),
    ...slotRules,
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
    body('totalPrice').optional().isFloat({ min: 0, max: 1_000_000_000 }).toFloat().withMessage('Enter the new total'),
  ],
  validate,
  adminUpdateBookingStatus,
)
router.post(
  '/admin/:id/payments',
  authenticate,
  requireAdmin,
  [
    param('id').isMongoId(),
    body('amount').isFloat({ min: 1, max: 1_000_000_000 }).toFloat().withMessage('Enter the amount received'),
    body('method').isIn(PAYMENT_METHODS).withMessage('Choose how it was paid'),
    body('note').optional({ values: 'falsy' }).trim().isLength({ max: 200 }).withMessage('Keep the note under 200 characters'),
    body('paidAt').optional({ values: 'falsy' }).matches(/^\d{4}-\d{2}-\d{2}$/).withMessage('Choose the payment date'),
    body('sendReceipt').optional().isBoolean().toBoolean(),
  ],
  validate,
  addPayment,
)
router.delete(
  '/admin/:id/payments/:paymentId',
  authenticate,
  requireAdmin,
  [param('id').isMongoId(), param('paymentId').isMongoId()],
  validate,
  removePayment,
)

export default router
