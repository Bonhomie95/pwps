import crypto from 'node:crypto'
import mongoose from 'mongoose'
import { packageSchema } from './Service.js'

export const BOOKING_STATUSES = ['CONFIRMED', 'COMPLETED', 'NO_SHOW', 'CANCELLED']
export const PAYMENT_METHODS = ['TRANSFER', 'CASH', 'CARD', 'OTHER']

// Ambiguous characters (I, O, 0, 1) are excluded so refs can be read aloud.
const REF_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const REF_LENGTH = 8

export const generateBookingRef = () =>
  Array.from(
    crypto.randomBytes(REF_LENGTH),
    (byte) => REF_ALPHABET[byte % REF_ALPHABET.length],
  ).join('')

// Additional services bought with the session, and what its hour added or took off.
// A copy, like the package.
const extraSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    price: { type: Number, required: true }, // below zero for a discount
    quantity: { type: Number, required: true, min: 1 },
  },
  { _id: false },
)

// Money the studio has recorded as received.
const paymentSchema = new mongoose.Schema({
  amount: { type: Number, required: true, min: 1 },
  method: { type: String, enum: PAYMENT_METHODS, required: true },
  note: { type: String, trim: true, default: null },
  paidAt: { type: Date, required: true }, // UTC midnight, like every other date here
})

const bookingSchema = new mongoose.Schema(
  {
    bookingRef: {
      type: String, required: true, unique: true, uppercase: true, index: true,
      default: generateBookingRef,
    },

    // Null for guest bookings.
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    guestFirstName: { type: String, trim: true },
    guestLastName: { type: String, trim: true },
    guestEmail: { type: String, required: true, lowercase: true, trim: true },
    guestPhone: { type: String, required: true, trim: true },

    service: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', required: true, index: true },
    // A copy, not a reference: editing or deleting the package later must not change
    // what this client was promised. Null for services without packages.
    package: { type: packageSchema, default: null },
    extras: { type: [extraSchema], default: [] },

    // Always stored at UTC midnight — see src/utils/date.js.
    scheduledDate: { type: Date, required: true, index: true },
    startTime: { type: String, required: true }, // "13:00"
    endTime: { type: String, required: true }, // "14:00"
    totalPrice: { type: Number, required: true, min: 0 },
    payments: { type: [paymentSchema], default: [] },

    // 1, 2, 3… for the day's studio shoots; null for anything else. See the index below.
    studioSeat: { type: Number, default: null },
    reminderSentAt: { type: Date, default: null },

    status: { type: String, enum: BOOKING_STATUSES, default: 'CONFIRMED', index: true },
    notes: { type: String, default: null },
    adminNotes: { type: String, default: null },
  },
  { timestamps: true },
)

// Double-booking guard enforced by the database, not just by an application-level
// check-then-insert (which two concurrent requests can both pass). Partial, so
// cancelled/no-show slots are freed for rebooking.
bookingSchema.index(
  { scheduledDate: 1, startTime: 1 },
  { unique: true, partialFilterExpression: { status: 'CONFIRMED' } },
)

// The same guard for the daily limit on studio shoots. Two clients taking the last
// place at the same moment both pick the same number, and only one of them can save it.
bookingSchema.index(
  { scheduledDate: 1, studioSeat: 1 },
  { unique: true, partialFilterExpression: { status: 'CONFIRMED', studioSeat: { $gt: 0 } } },
)

bookingSchema.index({ scheduledDate: 1, startTime: 1, status: 1 })

bookingSchema.virtual('amountPaid').get(function amountPaid() {
  return (this.payments ?? []).reduce((sum, payment) => sum + payment.amount, 0)
})

export default mongoose.model('Booking', bookingSchema)
