// src/seed.js — idempotent seed. Safe to re-run: it only fills in what's missing.
// Run: npm run seed
import crypto from 'node:crypto'
import bcrypt from 'bcryptjs'
import slugify from 'slugify'
import { connectDB, disconnectDB } from './config/db.js'
import { env } from './config/env.js'
import * as models from './models/index.js'

const { Category, Service, SiteSetting, User, WorkingHours } = models

const toSlug = (name) => slugify(name, { lower: true, strict: true })

const SERVICES = [
  ['Wedding Photography', 'Full wedding day coverage — ceremony, reception, and everything in between.', 250000],
  ['Pre-Wedding Shoot', 'Romantic engagement and pre-wedding sessions in-studio or on location.', 80000],
  ['Birthday Shoot', 'Celebrate your special day with a stunning studio session.', 50000],
  ['Naming Ceremony', 'Beautifully documented naming ceremonies and family portraits.', 120000],
  ['Burial & Remembrance', 'Dignified and respectful coverage of funeral and remembrance services.', 100000],
  ['Model Shoot', 'Professional model portfolios, comp cards, and test shoots.', 70000],
  ['Corporate & Branding', 'Executive portraits, team photos, and brand identity shoots.', 90000],
  ['Maternity Shoot', 'Elegant and intimate maternity sessions celebrating new life.', 55000],
  ['Graduation Shoot', 'Mark your achievement with a professional graduation portrait session.', 45000],
  ['Music Video & Content', 'High-end music video production and creative content creation.', 200000],
  ['Private Jet Interior Shoot', 'Exclusive shoots inside our iconic private jet set with premium props.', 150000],
  ['Fashion Editorial', 'Magazine-quality editorial shoots for brands and independent creatives.', 120000],
]

const CATEGORIES = [
  ['Wedding', 'Wedding photography and videography'],
  ['Pre-Wedding', 'Engagement and pre-wedding sessions'],
  ['Birthday', 'Birthday celebrations and parties'],
  ['Naming Ceremony', 'Naming ceremonies and christenings'],
  ['Burial & Remembrance', 'Funeral and memorial coverage'],
  ['Model Shoots', 'Portfolio and modelling work'],
  ['Corporate', 'Corporate and branding photography'],
  ['Maternity', 'Maternity and newborn sessions'],
  ['Graduation', 'Graduation portraits'],
  ['Music & Content', 'Music videos and content creation'],
  ['Private Jet Set', 'Our signature private jet interior shoots'],
  ['Fashion Editorial', 'Fashion and editorial photography'],
]

const WORKING_HOURS = [
  { dayOfWeek: 0, isOpen: false, openTime: '09:00', closeTime: '17:00' }, // Sunday
  { dayOfWeek: 1, isOpen: true, openTime: '09:00', closeTime: '18:00' },
  { dayOfWeek: 2, isOpen: true, openTime: '09:00', closeTime: '18:00' },
  { dayOfWeek: 3, isOpen: true, openTime: '09:00', closeTime: '18:00' },
  { dayOfWeek: 4, isOpen: true, openTime: '09:00', closeTime: '18:00' },
  { dayOfWeek: 5, isOpen: true, openTime: '09:00', closeTime: '18:00' },
  { dayOfWeek: 6, isOpen: true, openTime: '10:00', closeTime: '16:00' }, // Saturday
]

const SETTINGS = {
  studio_name: 'Prince White Photography Studio',
  studio_tagline: 'Where Every Moment Becomes Art',
  studio_phone: '+234 000 000 0000',
  studio_email: 'hello@princewhitestudio.com',
  studio_whatsapp: '+234 000 000 0000',
  studio_address: 'Lagos, Nigeria',
  studio_instagram: 'https://instagram.com/princewhitestudio',
  studio_facebook: 'https://facebook.com/princewhitestudio',
  studio_twitter: 'https://twitter.com/princewhitestudio',
  booking_deposit_required: 'false',
  booking_advance_days: '1',
  booking_max_future_days: '180',
}

const seedAdmin = async () => {
  const email = env.SEED_ADMIN_EMAIL
  const existing = await User.findOne({ email })

  if (existing) {
    console.log(`✅ Admin already exists (${email}) — password left unchanged`)
    return
  }

  // The old seed hard-coded a password in the repo. Generate a strong one unless
  // SEED_ADMIN_PASSWORD is supplied, and print it exactly once.
  const password = env.SEED_ADMIN_PASSWORD || crypto.randomBytes(12).toString('base64url')
  await User.create({
    email,
    passwordHash: await bcrypt.hash(password, 12),
    firstName: 'Prince',
    lastName: 'White',
    role: 'ADMIN',
    isVerified: true,
  })

  console.log(`✅ Admin created: ${email}`)
  if (!env.SEED_ADMIN_PASSWORD) {
    console.log(`\n   🔑 Generated password: ${password}`)
    console.log(`   Save it now — it is not stored anywhere and will not be shown again.\n`)
  }
}

const main = async () => {
  console.log('🌱 Seeding Prince White Photography Studio…\n')
  await connectDB()

  await seedAdmin()

  await Service.bulkWrite(
    SERVICES.map(([name, description, basePrice], index) => ({
      updateOne: {
        filter: { slug: toSlug(name) },
        // $setOnInsert only — re-seeding never overwrites prices the studio has edited.
        update: {
          $setOnInsert: {
            name, slug: toSlug(name), description, basePrice,
            sortOrder: index + 1, isActive: true, duration: 60,
          },
        },
        upsert: true,
      },
    })),
  )
  console.log(`✅ ${SERVICES.length} services seeded`)

  await Category.bulkWrite(
    CATEGORIES.map(([name, description], index) => ({
      updateOne: {
        filter: { slug: toSlug(name) },
        update: {
          $setOnInsert: {
            name, slug: toSlug(name), description, sortOrder: index + 1, isActive: true,
          },
        },
        upsert: true,
      },
    })),
  )
  console.log(`✅ ${CATEGORIES.length} gallery categories seeded`)

  await WorkingHours.bulkWrite(
    WORKING_HOURS.map((hours) => ({
      updateOne: { filter: { dayOfWeek: hours.dayOfWeek }, update: { $setOnInsert: hours }, upsert: true },
    })),
  )
  console.log('✅ Working hours seeded')

  await SiteSetting.bulkWrite(
    Object.entries(SETTINGS).map(([key, value]) => ({
      updateOne: { filter: { key }, update: { $setOnInsert: { key, value } }, upsert: true },
    })),
  )
  console.log('✅ Site settings seeded')

  // Build the unique/partial indexes declared on the schemas.
  const allModels = Object.values(models).filter((m) => typeof m?.syncIndexes === 'function')
  await Promise.all(allModels.map((m) => m.syncIndexes()))
  console.log('✅ Indexes synced')

  console.log('\n🎉 Done.')
}

main()
  .catch((err) => {
    console.error('\n❌ Seed failed:', err)
    process.exitCode = 1
  })
  .finally(() => disconnectDB())
