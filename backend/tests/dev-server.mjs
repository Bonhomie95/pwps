// Boots the API against a throwaway in-memory MongoDB, seeded with demo data.
// For local UI work without installing MongoDB: `node tests/dev-server.mjs`
import cors from 'cors'
import express from 'express'
import { MongoMemoryReplSet } from 'mongodb-memory-server'
import multer from 'multer'

const replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } })

process.env.MONGODB_URI = replSet.getUri('pwps_dev')
process.env.JWT_SECRET ||= 'local-dev-secret-that-is-long-enough-for-zod'
process.env.NODE_ENV = 'development'
process.env.FRONTEND_URL = 'http://localhost:5173,http://127.0.0.1:5173'
process.env.PORT = '5050'
// Blanked, not deleted: dotenv refills a missing key from .env, and demo bookings would
// then send real emails and WhatsApp messages.
for (const key of ['TWILIO_ACCOUNT_SID', 'BREVO_API_KEY', 'SMTP_HOST']) process.env[key] = ''
process.env.SITE_URL = 'http://localhost:5173' // where links in emails and galleries lead
// Made up for the same reason: the stand-in further down answers instead of Cloudinary.
for (const key of ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET']) process.env[key] = 'demo'

const { connectDB } = await import('../src/config/db.js')
const app = (await import('../src/app.js')).default
const models = await import('../src/models/index.js')
const { default: cloudinary } = await import('../src/services/cloudinary.service.js')
const { addUTCDays, studioToday, utcDayOfWeek } = await import('../src/utils/date.js')
const bcrypt = (await import('bcryptjs')).default

await connectDB()

// ── Seed ──────────────────────────────────────────────────────────────────────
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

await models.User.create({
  email: 'admin@princewhitestudio.com',
  passwordHash: await bcrypt.hash('DevPass123!', 12),
  firstName: 'Prince', lastName: 'White', role: 'ADMIN', isVerified: true,
})

await models.WorkingHours.create([
  { dayOfWeek: 0, isOpen: false, openTime: '09:00', closeTime: '17:00' },
  ...[1, 2, 3, 4, 5].map((d) => ({ dayOfWeek: d, isOpen: true, openTime: '09:00', closeTime: '18:00' })),
  { dayOfWeek: 6, isOpen: true, openTime: '10:00', closeTime: '16:00' },
])

// Invented packages, so every page has something to show. The studio enters its real
// ones in Admin → Services; never copy these prices into src/seed.js.
const TIERS = ['Basic', 'Standard', 'Premium', 'Luxury']
const EVENT = {
  coverageHours: [4, 8, 10, 14],
  editedPhotos: [40, 80, 150, 300],
  includes: [
    ['One photographer', 'Private online gallery'],
    ['Two photographers', 'Private online gallery', 'Family portraits'],
    ['Two photographers', 'Private online gallery', 'Family portraits', 'Highlight video'],
    ['Three photographers', 'Private online gallery', 'Family portraits', 'Full-length film', 'Drone coverage'],
  ],
  benefits: [
    [],
    ['10 printed photos'],
    ['20-page photo book', 'Large framed print'],
    ['40-page photo book', 'Two large framed prints', 'Next-day preview photos'],
  ],
}
const STUDIO = {
  outfits: [1, 2, 3, 5],
  editedPhotos: [5, 10, 20, 35],
  includes: [
    ['One backdrop', 'Posing guidance'],
    ['Two backdrops', 'Posing guidance', 'Studio props'],
    ['Any backdrop', 'Posing guidance', 'Premium props', 'Makeup artist'],
    ['Private Jet set', 'Posing guidance', 'Premium props', 'Makeup artist', 'Stylist on set'],
  ],
  benefits: [
    [],
    ['5 printed photos'],
    ['Large framed print', 'Behind-the-scenes clip'],
    ['Photo book', 'Two large framed prints', 'Same-day preview photos'],
  ],
}
const packagesFor = (kind, basePrice) =>
  TIERS.map((name, i) => ({
    name,
    price: Math.round((basePrice * [1, 1.7, 2.8, 4.5][i]) / 5000) * 5000,
    ...Object.fromEntries(Object.entries(kind).map(([field, values]) => [field, values[i]])),
  }))

const serviceSeed = [
  ['Wedding Photography', 'Full wedding day coverage — ceremony, reception, and everything in between.', 250000, EVENT],
  ['Birthday Shoot', 'Celebrate your special day with a stunning studio session.', 50000, STUDIO],
  ['Pre-Wedding Shoot', 'Romantic engagement and pre-wedding sessions in-studio or on location.', 80000, STUDIO],
  ['Convocation Shoot', 'Mark your achievement with a professional convocation portrait session.', 45000, STUDIO],
  ['Maternity Shoot', 'Elegant and intimate maternity sessions celebrating new life.', 55000, STUDIO],
  ['Naming Ceremony', 'Beautifully documented naming ceremonies and family portraits.', 120000, EVENT],
  ['Corporate & Branding', 'Executive portraits, team photos, and brand identity shoots.', 90000, STUDIO],
  ['Model & Fashion Shoot', 'Portfolios, comp cards and magazine-quality editorials.', 70000, STUDIO],
  // No packages on purpose: shows a service that is still booked at its base price.
  ['Music Video & Content', 'High-end music video production and creative content creation.', 200000, null],
]
const services = await models.Service.insertMany(
  serviceSeed.map(([name, description, basePrice, kind], i) => ({
    name, slug: slug(name), description, basePrice, sortOrder: i + 1, isStudioShoot: kind !== EVENT,
    packages: kind ? packagesFor(kind, basePrice) : [],
  })),
)

// Invented as well: the studio enters its own extras and prices.
await models.Extra.insertMany([
  ['Extra edited picture', 'On top of the ones in your package.', 3000],
  ['Extra outfit', 'One more change of clothes during your session.', 10000],
  ['Makeup', 'Done at the studio, before your session.', 25000],
  ['Styling', 'A stylist helps you choose and fit your outfits.', 30000],
  ['Printed picture', 'Printed on photo paper, ready to frame.', 5000],
  ['Photo album', '20 pages with a hard cover.', 60000],
  ['Express editing', 'Your pictures first in the queue.', 20000],
  ['Behind-the-scenes video', 'A short clip of your session.', 35000],
].map(([name, description, price], sortOrder) => ({ name, description, price, sortOrder })))

// Sessions in the past and future, some paid, so schedules and revenue have numbers.
const today = studioToday()
/** Galleries close at the end of a day in Lagos, which is an hour ahead of UTC. */
const closing = (days) => new Date(addUTCDays(today, days).getTime() + 23 * 60 * 60 * 1000 - 1000)
const nextOpenDay = (days) => {
  const date = addUTCDays(today, days)
  return utcDayOfWeek(date) === 0 ? addUTCDays(date, 1) : date
}
const demoBooking = ([days, hour, serviceIndex, tier, first, last, paidShare, status = 'CONFIRMED'], i) => {
  const service = services[serviceIndex]
  const pkg = service.packages[tier]
  const date = nextOpenDay(days)
  const totalPrice = pkg?.price ?? service.basePrice
  return {
    guestFirstName: first, guestLastName: last,
    guestEmail: `${first.toLowerCase()}@example.com`, guestPhone: `0803 555 01${String(i).padStart(2, '0')}`,
    service: service._id, package: pkg?.toObject() ?? null, totalPrice, status,
    scheduledDate: date, startTime: `${String(hour).padStart(2, '0')}:00`, endTime: `${String(hour + 1).padStart(2, '0')}:00`,
    studioSeat: service.isStudioShoot && status === 'CONFIRMED' ? (hour - 8) : null,
    reminderSentAt: new Date(),
    payments: paidShare
      ? [{ amount: totalPrice * paidShare, method: i % 2 ? 'TRANSFER' : 'CASH', paidAt: date < today ? date : today }]
      : [],
  }
}
await models.Booking.create([
  [-150, 10, 1, 1, 'Bola', 'Ajayi', 1, 'COMPLETED'], [-148, 12, 4, 2, 'Chidi', 'Eze', 1, 'COMPLETED'],
  [-120, 10, 6, 3, 'Dayo', 'Bello', 1, 'COMPLETED'], [-92, 11, 0, 2, 'Efe', 'Okoro', 1, 'COMPLETED'],
  [-90, 13, 1, 0, 'Femi', 'Ola', 0, 'NO_SHOW'], [-61, 10, 7, 2, 'Gbemi', 'Sule', 1, 'COMPLETED'],
  [-60, 12, 3, 1, 'Hauwa', 'Musa', 1, 'COMPLETED'], [-33, 15, 2, 3, 'Ife', 'Lawal', 1, 'COMPLETED'],
  [-31, 9, 5, 1, 'Jide', 'Cole', 0.5, 'COMPLETED'], [-6, 10, 1, 2, 'Kemi', 'Ade', 1, 'COMPLETED'],
  [-5, 14, 3, 0, 'Lola', 'Dada', 0, 'CANCELLED'], [0, 16, 6, 1, 'Musa', 'Garba', 1],
  // One day with all five studio shoots taken, and a wedding beside them.
  [7, 9, 1, 0, 'Ngozi', 'Obi', 1], [7, 10, 1, 1, 'Ola', 'Peters', 0.5], [7, 11, 2, 2, 'Peju', 'Alao', 0],
  [7, 12, 4, 1, 'Rita', 'Udo', 1], [7, 13, 7, 0, 'Sade', 'Ige', 0], [7, 14, 0, 3, 'Tobi', 'West', 0.3],
  [12, 10, 3, 2, 'Uche', 'Nna', 0], [20, 10, 0, 1, 'Vera', 'Bright', 0.5],
].map(demoBooking))
await models.BlockedDate.create({ date: nextOpenDay(10), reason: 'The studio is on a location shoot' })

const galleryPhoto = (name, i) => ({
  publicId: `demo-gallery-${i}`, version: 1, format: 'jpg', name,
  bytes: 6_400_000 + i * 310_000, width: i % 3 ? 1600 : 2400, height: i % 3 ? 2400 : 1600,
})
await models.Delivery.create([
  { title: 'Kemi’s Birthday', clientName: 'Kemi', clientEmail: 'kemi@example.com', clientPhone: '0803 555 0109',
    token: 'demo'.repeat(8), code: '246810', expiresAt: closing(30),
    photos: Array.from({ length: 14 }, (_, i) => galleryPhoto(`PWS_${String(i + 1).padStart(4, '0')}`, i)) },
  { title: 'Hauwa’s Convocation', clientName: 'Hauwa', clientPhone: '0803 555 0106', expiresAt: closing(-3),
    photos: Array.from({ length: 5 }, (_, i) => galleryPhoto(`PWS_${String(i + 61).padStart(4, '0')}`, i + 20)) },
])

const categorySeed = ['Wedding', 'Pre-Wedding', 'Model Shoots', 'Private Jet Set', 'Fashion Editorial', 'Corporate']
const categories = await models.Category.insertMany(
  categorySeed.map((name, i) => ({ name, slug: slug(name), description: `${name} photography`, sortOrder: i + 1 })),
)

// Placeholder imagery so the gallery and homepage render like the real thing.
// The home page hero reveals the first featured model photo, so that one is a portrait.
const photo = (id, w = 800, h = 1000) =>
  `https://picsum.photos/${id === 'model-shoots-0' ? 'id/1027' : `seed/${id}`}/${w}/${h}`
await models.MediaItem.insertMany(
  categories.flatMap((category, ci) =>
    Array.from({ length: 6 }, (_, i) => ({
      category: category._id,
      type: 'IMAGE',
      cloudinaryId: `demo-${ci}-${i}`,
      url: photo(`${category.slug}-${i}`),
      thumbnailUrl: photo(`${category.slug}-${i}`, 400, 500),
      caption: `${category.name} session ${i + 1}`,
      altText: `${category.name} photography`,
      isFeatured: i < 2,
      sortOrder: i,
    })),
  ),
)
await Promise.all(
  categories.map((c, i) => models.Category.updateOne({ _id: c._id }, { coverImage: photo(`${c.slug}-0`, 800, 600) })),
)

await models.BlogPost.create({
  title: 'Inside the Private Jet Set',
  slug: 'inside-the-private-jet-set',
  excerpt: 'How we built Nigeria’s most recognisable studio set, and how to shoot in it.',
  content: '<p>The jet set began as a sketch on the back of a call sheet.</p><h2>Lighting the cabin</h2><p>Porthole windows do most of the work — we key through them with a <strong>2x3 softbox</strong> and let the overhead panels fill.</p><ul><li>Shoot at f/2.8 for separation</li><li>Keep the aisle clear for the wide</li></ul>',
  coverImage: photo('jet-set-cover', 1200, 675),
  isPublished: true,
  publishedAt: new Date(),
  tags: [{ name: 'Behind the Scenes', slug: 'behind-the-scenes' }, { name: 'Lighting', slug: 'lighting' }],
})

await models.Inquiry.create({
  firstName: 'Ada', lastName: 'Obi', email: 'ada@example.com', phone: '+234 801 234 5678',
  service: 'Wedding', subject: 'December wedding',
  message: 'Hi! We are planning a December wedding in Lekki and would love a quote for full day coverage.',
})

await models.SiteSetting.insertMany([
  { key: 'studio_name', value: 'Prince White Photography Studio' },
  { key: 'studio_tagline', value: 'Where Every Moment Becomes Art' },
  { key: 'studio_phone', value: '+234 801 234 5678' },
  { key: 'studio_email', value: 'hello@princewhitestudio.com' },
  { key: 'studio_whatsapp', value: '+234 801 234 5678' },
  { key: 'studio_address', value: 'Victoria Island, Lagos, Nigeria' },
  { key: 'studio_instagram', value: 'https://instagram.com/princewhitestudio' },
  { key: 'studio_facebook', value: 'https://facebook.com/princewhitestudio' },
])

await Promise.all(
  Object.values(models).filter((m) => typeof m?.syncIndexes === 'function').map((m) => m.syncIndexes()),
)

// ── Stand-in for Cloudinary ───────────────────────────────────────────────────
// Keeps uploaded client photos in memory, so photo delivery can be tried without an account.
const CLOUD = 'http://localhost:5050/demo-cloud'
const uploads = new Map()
cloudinary.config({ upload_prefix: CLOUD })
cloudinary.url = (id, { width = 1600, flags = '' }) =>
  `${CLOUD}/photo?${new URLSearchParams({ id, width, name: flags.replace('attachment:', '') })}`
cloudinary.uploader.destroy = async (id) => uploads.delete(id)
cloudinary.api.delete_resources_by_prefix = async () => {}

const server = express()
server.use('/demo-cloud', cors())
server.post('/demo-cloud/v1_1/demo/image/upload', multer().single('file'), (req, res) => {
  uploads.set(req.body.public_id, req.file)
  res.json({ public_id: req.body.public_id, version: 1, format: 'jpg', bytes: req.file.size, width: 1600, height: 2000 })
})
server.get('/demo-cloud/photo', async (req, res) => {
  const { id, width, name } = req.query
  const file = uploads.get(id)
  if (name) res.attachment(`${name}.jpg`)
  res.type(file?.mimetype ?? 'image/jpeg')
  if (file) return res.send(file.buffer)
  const picture = await fetch(`https://picsum.photos/seed/${id}/${width}/${width * (id.endsWith('3') ? 0.7 : 1.4)}`)
  res.send(Buffer.from(await picture.arrayBuffer()))
})
server.use(app)

server.listen(5050, () => {
  console.log('\n🎬 Dev API on http://localhost:5050  (in-memory MongoDB)')
  console.log('   admin@princewhitestudio.com / DevPass123!\n')
})
