import mongoose from 'mongoose'

export const MEDIA_TYPES = ['IMAGE', 'VIDEO']

const mediaItemSchema = new mongoose.Schema(
  {
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
    type: { type: String, enum: MEDIA_TYPES, default: 'IMAGE' },
    cloudinaryId: { type: String, required: true, unique: true },
    url: { type: String, required: true },
    thumbnailUrl: { type: String, default: null },
    caption: { type: String, default: null },
    altText: { type: String, default: null },
    isFeatured: { type: Boolean, default: false, index: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true },
)

mediaItemSchema.index({ category: 1, isFeatured: -1, sortOrder: 1, createdAt: -1 })

export default mongoose.model('MediaItem', mediaItemSchema)
