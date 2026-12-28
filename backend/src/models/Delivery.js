import crypto from 'node:crypto'
import mongoose from 'mongoose'

const photoSchema = new mongoose.Schema({
  publicId: { type: String, required: true },
  version: { type: Number, required: true },
  format: { type: String, required: true },
  name: { type: String, required: true }, // what the file is called when downloaded, no extension
  bytes: { type: Number, default: 0 },
  width: { type: Number, default: null },
  height: { type: Number, default: null },
})

/** One client's private gallery, opened with a secret link and an access code. */
const deliverySchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    clientName: { type: String, required: true, trim: true },
    clientEmail: { type: String, lowercase: true, trim: true, default: null },
    clientPhone: { type: String, trim: true, default: null },

    // Nobody can guess the link; the code stops one that was forwarded from opening alone.
    token: { type: String, unique: true, default: () => crypto.randomBytes(16).toString('hex') },
    // Kept readable so the studio can send it again.
    code: { type: String, default: () => String(crypto.randomInt(1_000_000)).padStart(6, '0') },
    expiresAt: { type: Date, default: null }, // null = no expiry

    photos: { type: [photoSchema], default: [] },

    failedTries: { type: Number, default: 0 },
    lastTryAt: { type: Date, default: null },
    openedAt: { type: Date, default: null }, // last time the client got in
  },
  { timestamps: true },
)

export default mongoose.model('Delivery', deliverySchema)
