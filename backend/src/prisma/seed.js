// src/prisma/seed.js
// Run: node src/prisma/seed.js

import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import slugify from 'slugify'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding Prince White Photography Studio database...')

  // ─── ADMIN USER ─────────────────────────────────────────────────────────
  const adminPassword = await bcrypt.hash('PrinceWhite2024!', 12)
  await prisma.user.upsert({
    where: { email: 'admin@princewhitestudio.com' },
    update: {},
    create: {
      email: 'admin@princewhitestudio.com',
      passwordHash: adminPassword,
      firstName: 'Prince',
      lastName: 'White',
      role: 'ADMIN',
      isVerified: true,
    },
  })
  console.log('✅ Admin user created')

  // ─── SERVICES ────────────────────────────────────────────────────────────
  const services = [
    { name: 'Wedding Photography', description: 'Full wedding day coverage — ceremony, reception, and everything in between.', basePrice: 250000, sortOrder: 1 },
    { name: 'Pre-Wedding Shoot', description: 'Romantic engagement and pre-wedding sessions in-studio or on location.', basePrice: 80000, sortOrder: 2 },
    { name: 'Birthday Shoot', description: 'Celebrate your special day with a stunning studio session.', basePrice: 50000, sortOrder: 3 },
    { name: 'Naming Ceremony', description: 'Beautifully documented naming ceremonies and family portraits.', basePrice: 120000, sortOrder: 4 },
    { name: 'Burial & Remembrance', description: 'Dignified and respectful coverage of funeral and remembrance services.', basePrice: 100000, sortOrder: 5 },
    { name: 'Model Shoot', description: 'Professional model portfolios, comp cards, and test shoots.', basePrice: 70000, sortOrder: 6 },
    { name: 'Corporate & Branding', description: 'Executive portraits, team photos, and brand identity shoots.', basePrice: 90000, sortOrder: 7 },
    { name: 'Maternity Shoot', description: 'Elegant and intimate maternity sessions celebrating new life.', basePrice: 55000, sortOrder: 8 },
    { name: 'Graduation Shoot', description: 'Mark your achievement with a professional graduation portrait session.', basePrice: 45000, sortOrder: 9 },
    { name: 'Music Video & Content', description: 'High-end music video production and creative content creation.', basePrice: 200000, sortOrder: 10 },
    { name: 'Private Jet Interior Shoot', description: 'Exclusive shoots inside our iconic private jet set with premium props.', basePrice: 150000, sortOrder: 11 },
    { name: 'Fashion Editorial', description: 'Magazine-quality editorial shoots for brands and independent creatives.', basePrice: 120000, sortOrder: 12 },
  ]

  for (const s of services) {
    const slug = slugify(s.name, { lower: true, strict: true })
    await prisma.service.upsert({
      where: { slug },
      update: {},
      create: { ...s, slug },
    })
  }
  console.log('✅ Services seeded')

  // ─── GALLERY CATEGORIES ──────────────────────────────────────────────────
  const categories = [
    { name: 'Wedding', description: 'Wedding photography and videography', sortOrder: 1 },
    { name: 'Pre-Wedding', description: 'Engagement and pre-wedding sessions', sortOrder: 2 },
    { name: 'Birthday', description: 'Birthday celebrations and parties', sortOrder: 3 },
    { name: 'Naming Ceremony', description: 'Naming ceremonies and christenings', sortOrder: 4 },
    { name: 'Burial & Remembrance', description: 'Funeral and memorial coverage', sortOrder: 5 },
    { name: 'Model Shoots', description: 'Portfolio and modelling work', sortOrder: 6 },
    { name: 'Corporate', description: 'Corporate and branding photography', sortOrder: 7 },
    { name: 'Maternity', description: 'Maternity and newborn sessions', sortOrder: 8 },
    { name: 'Graduation', description: 'Graduation portraits', sortOrder: 9 },
    { name: 'Music & Content', description: 'Music videos and content creation', sortOrder: 10 },
    { name: 'Private Jet Set', description: 'Our signature private jet interior shoots', sortOrder: 11 },
    { name: 'Fashion Editorial', description: 'Fashion and editorial photography', sortOrder: 12 },
  ]

  for (const c of categories) {
    const slug = slugify(c.name, { lower: true, strict: true })
    await prisma.category.upsert({
      where: { slug },
      update: {},
      create: { ...c, slug },
    })
  }
  console.log('✅ Gallery categories seeded')

  // ─── WORKING HOURS ───────────────────────────────────────────────────────
  const workingHours = [
    { dayOfWeek: 0, isOpen: false, openTime: '09:00', closeTime: '17:00' }, // Sunday
    { dayOfWeek: 1, isOpen: true,  openTime: '09:00', closeTime: '18:00' }, // Monday
    { dayOfWeek: 2, isOpen: true,  openTime: '09:00', closeTime: '18:00' }, // Tuesday
    { dayOfWeek: 3, isOpen: true,  openTime: '09:00', closeTime: '18:00' }, // Wednesday
    { dayOfWeek: 4, isOpen: true,  openTime: '09:00', closeTime: '18:00' }, // Thursday
    { dayOfWeek: 5, isOpen: true,  openTime: '09:00', closeTime: '18:00' }, // Friday
    { dayOfWeek: 6, isOpen: true,  openTime: '10:00', closeTime: '16:00' }, // Saturday
  ]

  for (const wh of workingHours) {
    await prisma.workingHours.upsert({
      where: { dayOfWeek: wh.dayOfWeek },
      update: {},
      create: wh,
    })
  }
  console.log('✅ Working hours seeded')

  // ─── SITE SETTINGS ───────────────────────────────────────────────────────
  const settings = [
    { key: 'studio_name', value: 'Prince White Photography Studio' },
    { key: 'studio_tagline', value: 'Where Every Moment Becomes Art' },
    { key: 'studio_phone', value: '+234 000 000 0000' },
    { key: 'studio_email', value: 'hello@princewhitestudio.com' },
    { key: 'studio_whatsapp', value: '+234 000 000 0000' },
    { key: 'studio_address', value: 'Lagos, Nigeria' },
    { key: 'studio_instagram', value: 'https://instagram.com/princewhitestudio' },
    { key: 'studio_facebook', value: 'https://facebook.com/princewhitestudio' },
    { key: 'studio_twitter', value: 'https://twitter.com/princewhitestudio' },
    { key: 'booking_deposit_required', value: 'false' },
    { key: 'booking_advance_days', value: '1' }, // min days in advance to book
    { key: 'booking_max_future_days', value: '180' }, // how far ahead clients can book
  ]

  for (const s of settings) {
    await prisma.siteSetting.upsert({
      where: { key: s.key },
      update: {},
      create: s,
    })
  }
  console.log('✅ Site settings seeded')

  console.log('\n🎉 Database seeded successfully!')
  console.log('   Admin email: admin@princewhitestudio.com')
  console.log('   Admin password: PrinceWhite2024!')
  console.log('   ⚠️  Change the admin password after first login!')
}

main()
  .catch((e) => { console.error(e); process.exit(1) })
  .finally(async () => { await prisma.$disconnect() })
