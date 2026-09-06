import mongoose from 'mongoose'

const siteSettingSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, index: true },
    value: { type: String, default: '' },
  },
  { timestamps: { createdAt: false, updatedAt: true } },
)

export default mongoose.model('SiteSetting', siteSettingSchema)
