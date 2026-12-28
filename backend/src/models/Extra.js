import mongoose from 'mongoose'

/** An additional service a client can add while booking: makeup, prints, extra outfits… */
const extraSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: null },
    price: { type: Number, required: true, min: 0 },
    isActive: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true },
)

export default mongoose.model('Extra', extraSchema)
