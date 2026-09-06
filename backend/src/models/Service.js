import mongoose from 'mongoose'

const serviceSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, index: true },
    description: { type: String, default: null },
    basePrice: { type: Number, required: true, min: 0 },
    duration: { type: Number, default: 60 }, // minutes
    isActive: { type: Boolean, default: true, index: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true },
)

serviceSchema.index({ isActive: 1, sortOrder: 1 })

export default mongoose.model('Service', serviceSchema)
