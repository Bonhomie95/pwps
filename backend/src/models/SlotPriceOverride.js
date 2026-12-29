import mongoose from 'mongoose'

// What one hour on one day adds to the price of any service or package. Below zero, it
// is a discount.
const slotPriceOverrideSchema = new mongoose.Schema(
  {
    date: { type: Date, required: true }, // UTC midnight
    startTime: { type: String, required: true }, // "13:00"
    price: { type: Number, required: true },
    note: { type: String, default: null },
  },
  { timestamps: true },
)

slotPriceOverrideSchema.index({ date: 1, startTime: 1 }, { unique: true })

export default mongoose.model('SlotPriceOverride', slotPriceOverrideSchema)
