import mongoose from 'mongoose'

export const ROLES = ['ADMIN', 'CLIENT']

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    // `select: false` keeps the hash out of every query result by default, so it
    // can never leak through a response that forgot to strip it.
    passwordHash: { type: String, required: true, select: false },
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    phone: { type: String, trim: true, default: null },
    role: { type: String, enum: ROLES, default: 'CLIENT', index: true },
    isVerified: { type: Boolean, default: false },
  },
  { timestamps: true },
)

userSchema.virtual('fullName').get(function fullName() {
  return `${this.firstName} ${this.lastName}`.trim()
})

export default mongoose.model('User', userSchema)
