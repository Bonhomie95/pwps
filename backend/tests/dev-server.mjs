// Boots the API against a throwaway in-memory MongoDB, seeded with demo data.
// For local UI work without installing MongoDB: `node tests/dev-server.mjs`
import { MongoMemoryReplSet } from 'mongodb-memory-server'

const replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } })

process.env.MONGODB_URI = replSet.getUri('pwps_dev')
process.env.JWT_SECRET ||= 'local-dev-secret-that-is-long-enough-for-zod'
process.env.NODE_ENV = 'development'
process.env.FRONTEND_URL = 'http://localhost:5173,http://127.0.0.1:5173'
process.env.PORT = '5050'
for (const key of ['TWILIO_ACCOUNT_SID', 'SMTP_HOST', 'CLOUDINARY_CLOUD_NAME']) delete process.env[key]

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

const serviceSeed = [
  ['Wedding Photography', 'Full wedding day coverage — ceremony, reception, and everything in between.', 250000],
  ['Pre-Wedding Shoot', 'Romantic engagement and pre-wedding sessions in-studio or on location.', 80000],
  ['Birthday Shoot', 'Celebrate your special day with a stunning studio session.', 50000],
  ['Model Shoot', 'Professional model portfolios, comp cards, and test shoots.', 70000],
  ['Private Jet Interior Shoot', 'Exclusive shoots inside our iconic private jet set with premium props.', 150000],
  ['Fashion Editorial', 'Magazine-quality editorial shoots for brands and independent creatives.', 120000],
]
await models.Service.insertMany(
  serviceSeed.map(([name, description, basePrice], i) => ({
    name, slug: slug(name), description, basePrice, sortOrder: i + 1,
  })),
)

const categorySeed = ['Wedding', 'Pre-Wedding', 'Model Shoots', 'Private Jet Set', 'Fashion Editorial', 'Corporate']
const categories = await models.Category.insertMany(
  categorySeed.map((name, i) => ({ name, slug: slug(name), description: `${name} photography`, sortOrder: i + 1 })),
)

// Placeholder imagery so the gallery and homepage render like the real thing.
const photo = (id, w = 800, h = 1000) => `https://picsum.photos/seed/${id}/${w}/${h}`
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
