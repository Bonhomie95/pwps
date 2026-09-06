import mongoose from 'mongoose'

const slotPriceOverrideSchema = new mongoose.Schema(
  {
    date: { type: Date, required: true }, // UTC midnight
    startTime: { type: String, required: true }, // "13:00"
    price: { type: Number, required: true, min: 0 },
    note: { type: String, default: null },
  },
  { timestamps: true },
)

slotPriceOverrideSchema.index({ date: 1, startTime: 1 }, { unique: true })

export default mongoose.model('SlotPriceOverride', slotPriceOverrideSchema)
