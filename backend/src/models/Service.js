import mongoose from 'mongoose'

/**
 * One tier of a service: Basic, Standard, Premium, Luxury, or whatever the studio
 * calls it. Embedded because a package is only ever read with its service. Booking
 * reuses this schema to keep a copy of the package exactly as it was sold.
 */
export const packageSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  price: { type: Number, required: true, min: 0 },
  // null = doesn't apply. Weddings have coverage hours; studio shoots have outfits.
  editedPhotos: { type: Number, min: 0, default: null },
  outfits: { type: Number, min: 0, default: null },
  coverageHours: { type: Number, min: 0, default: null },
  includes: { type: [String], default: [] }, // services included
  benefits: { type: [String], default: [] }, // extras on top
})

const serviceSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, index: true },
    description: { type: String, default: null },
    basePrice: { type: Number, required: true, min: 0 },
    // Cheapest first. Empty = the service is booked at basePrice, as before.
    packages: { type: [packageSchema], default: [] },
    duration: { type: Number, default: 60 }, // minutes
    // Counts towards the daily limit on studio shoots. Off for weddings and other events.
    isStudioShoot: { type: Boolean, default: true },
    isActive: { type: Boolean, default: true, index: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true },
)

// Sorting by price makes tiers read Basic → Luxury however the studio entered them.
// "From ₦…" is read off basePrice all over the site, so it follows the cheapest one.
serviceSchema.pre('validate', function sortPackages() {
  if (!this.packages.length) return
  this.packages.sort((a, b) => a.price - b.price)
  this.basePrice = this.packages[0].price
})

serviceSchema.index({ isActive: 1, sortOrder: 1 })

export default mongoose.model('Service', serviceSchema)
