import mongoose from 'mongoose'

const blockedDateSchema = new mongoose.Schema(
  {
    date: { type: Date, required: true, unique: true }, // UTC midnight
    reason: { type: String, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
)

export default mongoose.model('BlockedDate', blockedDateSchema)
