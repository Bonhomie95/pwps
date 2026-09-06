import mongoose from 'mongoose'

const inquirySchema = new mongoose.Schema(
  {
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, default: null, trim: true },
    subject: { type: String, default: null },
    message: { type: String, required: true },
    service: { type: String, default: null },
    isRead: { type: Boolean, default: false, index: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
)

inquirySchema.index({ isRead: 1, createdAt: -1 })

export default mongoose.model('Inquiry', inquirySchema)
