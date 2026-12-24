// Boots the API against a throwaway in-memory MongoDB, seeded with demo data.
// For local UI work without installing MongoDB: `node tests/dev-server.mjs`
import { MongoMemoryReplSet } from 'mongodb-memory-server'

const replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } })

process.env.MONGODB_URI = replSet.getUri('pwps_dev')
process.env.JWT_SECRET ||= 'local-dev-secret-that-is-long-enough-for-zod'
process.env.NODE_ENV = 'development'
process.env.FRONTEND_URL = 'http://localhost:5173,http://127.0.0.1:5173'
process.env.PORT = '5050'
// Blanked, not deleted: dotenv refills a missing key from .env, and demo bookings would
// then send real emails and WhatsApp messages.
for (const key of ['TWILIO_ACCOUNT_SID', 'SMTP_HOST', 'CLOUDINARY_CLOUD_NAME']) process.env[key] = ''

const { connectDB } = await import('../src/config/db.js')
const app = (await import('../src/app.js')).default
const models = await import('../src/models/index.js')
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
await models.Service.insertMany(
  serviceSeed.map(([name, description, basePrice, kind], i) => ({
    name, slug: slug(name), description, basePrice, sortOrder: i + 1,
    packages: kind ? packagesFor(kind, basePrice) : [],
  })),
)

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

app.listen(5050, () => {
  console.log('\n🎬 Dev API on http://localhost:5050  (in-memory MongoDB)')
  console.log('   admin@princewhitestudio.com / DevPass123!\n')
})
