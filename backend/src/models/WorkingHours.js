import mongoose from 'mongoose'

const workingHoursSchema = new mongoose.Schema({
  dayOfWeek: { type: Number, required: true, unique: true, min: 0, max: 6 }, // 0 = Sunday
  isOpen: { type: Boolean, default: true },
  openTime: { type: String, default: '09:00' },
  closeTime: { type: String, default: '18:00' },
})

export default mongoose.model('WorkingHours', workingHoursSchema)
