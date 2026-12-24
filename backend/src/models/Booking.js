import mongoose from 'mongoose'
import { packageSchema } from './Service.js'

export const BOOKING_STATUSES = ['CONFIRMED', 'COMPLETED', 'NO_SHOW', 'CANCELLED']

const bookingSchema = new mongoose.Schema(
  {
    bookingRef: { type: String, required: true, unique: true, uppercase: true, index: true },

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

    // Always stored at UTC midnight — see src/utils/date.js.
    scheduledDate: { type: Date, required: true, index: true },
    startTime: { type: String, required: true }, // "13:00"
    endTime: { type: String, required: true }, // "14:00"
    totalPrice: { type: Number, required: true, min: 0 },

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

bookingSchema.index({ scheduledDate: 1, startTime: 1, status: 1 })

export default mongoose.model('Booking', bookingSchema)
