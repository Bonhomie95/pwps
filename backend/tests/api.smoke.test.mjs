// Temporary end-to-end smoke test against an in-memory MongoDB replica set.
import assert from 'node:assert/strict'
import { MongoMemoryReplSet } from 'mongodb-memory-server'

const replSet = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: 'wiredTiger' } })

process.env.MONGODB_URI = replSet.getUri('pwps_test')
process.env.JWT_SECRET = 'test-secret-that-is-definitely-long-enough-ok'
process.env.NODE_ENV = 'test'
process.env.FRONTEND_URL = 'http://localhost:5173'
process.env.PORT = '5599'
// Ignore the developer's local .env for these vars so the test is self-contained.
// Blanked, not deleted: dotenv refills a missing key from .env, and these tests would
// then send real emails and WhatsApp messages.
for (const k of ['TWILIO_ACCOUNT_SID', 'TWILIO_AUTH_TOKEN', 'TWILIO_WHATSAPP_FROM', 'ADMIN_WHATSAPP', 'SMTP_HOST', 'SMTP_USER', 'SMTP_PASS', 'CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET']) process.env[k] = ''

const { connectDB, disconnectDB } = await import('../src/config/db.js')
const app = (await import('../src/app.js')).default
const models = await import('../src/models/index.js')
const { emailEnabled, whatsappEnabled, cloudinaryEnabled } = await import('../src/config/env.js')
assert.ok(!emailEnabled && !whatsappEnabled && !cloudinaryEnabled, 'tests must never reach real services')
const bcrypt = (await import('bcryptjs')).default

await connectDB()
await Promise.all(
  Object.values(models).filter((m) => typeof m?.syncIndexes === 'function').map((m) => m.syncIndexes()),
)

const server = app.listen(5599)
const BASE = 'http://127.0.0.1:5599/api'

const call = async (method, path, { body, token, raw } = {}) => {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      ...(body && !raw ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: raw ? body : body ? JSON.stringify(body) : undefined,
  })
  const text = await res.text()
  let json
  try { json = JSON.parse(text) } catch { json = text }
  return { status: res.status, body: json }
}

const results = []
const check = (name, fn) => {
  try { fn(); results.push(['PASS', name]) }
  catch (err) { results.push(['FAIL', `${name} → ${err.message}`]) }
}

// ── Seed baseline data ───────────────────────────────────────────────────────
await models.WorkingHours.create([
  { dayOfWeek: 0, isOpen: false, openTime: '09:00', closeTime: '17:00' },
  ...[1, 2, 3, 4, 5].map((d) => ({ dayOfWeek: d, isOpen: true, openTime: '09:00', closeTime: '18:00' })),
  { dayOfWeek: 6, isOpen: true, openTime: '10:00', closeTime: '16:00' },
])
const service = await models.Service.create({ name: 'Model Shoot', slug: 'model-shoot', basePrice: 70000, sortOrder: 1 })
const category = await models.Category.create({ name: 'Model Shoots', slug: 'model-shoots', sortOrder: 1 })
await models.User.create({
  email: 'admin@test.com', passwordHash: await bcrypt.hash('AdminPass123!', 12),
  firstName: 'Prince', lastName: 'White', role: 'ADMIN', isVerified: true,
})

// ── 1. Health ────────────────────────────────────────────────────────────────
let r = await call('GET', '/health')
check('health returns ok + connected db', () => {
  assert.equal(r.status, 200)
  assert.equal(r.body.database, 'connected')
})

// ── 2. Auth ──────────────────────────────────────────────────────────────────
r = await call('POST', '/auth/register', { body: { email: 'client@test.com', password: 'short', firstName: 'A', lastName: 'B' } })
check('register rejects short password with 422', () => assert.equal(r.status, 422))

r = await call('POST', '/auth/register', { body: { email: 'client@test.com', password: 'ClientPass123!', firstName: 'Ada', lastName: 'Obi', phone: '+2348012345678' } })
const clientToken = r.body.token
check('register returns 201 + token', () => { assert.equal(r.status, 201); assert.ok(clientToken) })
check('register never leaks passwordHash', () => assert.equal(r.body.user.passwordHash, undefined))
check('register exposes id, not _id', () => { assert.ok(r.body.user.id); assert.equal(r.body.user._id, undefined) })

r = await call('POST', '/auth/register', { body: { email: 'client@test.com', password: 'ClientPass123!', firstName: 'Ada', lastName: 'Obi' } })
check('duplicate email returns 409', () => assert.equal(r.status, 409))

r = await call('POST', '/auth/login', { body: { email: 'admin@test.com', password: 'wrong-password' } })
check('login with wrong password returns 401', () => assert.equal(r.status, 401))

r = await call('POST', '/auth/login', { body: { email: 'admin@test.com', password: 'AdminPass123!' } })
const adminToken = r.body.token
check('admin login succeeds', () => { assert.equal(r.status, 200); assert.ok(adminToken) })
check('login never leaks passwordHash', () => assert.equal(r.body.user.passwordHash, undefined))

r = await call('GET', '/auth/me', { token: adminToken })
check('GET /auth/me returns the admin', () => { assert.equal(r.status, 200); assert.equal(r.body.user.role, 'ADMIN') })

r = await call('GET', '/auth/me')
check('GET /auth/me without token returns 401', () => assert.equal(r.status, 401))

// ── 3. Admin authorisation ───────────────────────────────────────────────────
r = await call('GET', '/admin/dashboard', { token: clientToken })
check('client cannot reach admin dashboard (403)', () => assert.equal(r.status, 403))

r = await call('GET', '/admin/dashboard', { token: adminToken })
check('admin dashboard returns stats', () => {
  assert.equal(r.status, 200)
  assert.equal(typeof r.body.stats.monthRevenue, 'number')
})

// ── 4. Services & gallery ────────────────────────────────────────────────────
r = await call('GET', '/services')
check('GET /services returns the seeded service', () => {
  assert.equal(r.status, 200)
  assert.equal(r.body.services[0].name, 'Model Shoot')
  assert.equal(typeof r.body.services[0].basePrice, 'number')
})

r = await call('GET', '/gallery/categories')
check('categories include mediaCount', () => {
  assert.equal(r.status, 200)
  assert.equal(r.body.categories[0].mediaCount, 0)
})

r = await call('POST', '/services', { token: adminToken, body: { name: 'Jet Set Shoot', basePrice: 150000, sortOrder: 2 } })
check('admin can create a service (slugified)', () => {
  assert.equal(r.status, 201)
  assert.equal(r.body.service.slug, 'jet-set-shoot')
})

// ── 5. Booking flow ──────────────────────────────────────────────────────────
const future = new Date(Date.now() + 7 * 86400_000)
// Weekdays only: Sunday is closed and Saturday's short hours don't cover every slot used below.
while ([0, 6].includes(future.getUTCDay())) future.setUTCDate(future.getUTCDate() + 1)
const dateStr = future.toISOString().slice(0, 10)

r = await call('GET', `/bookings/slots/${dateStr}`)
const slotCount = r.body.slots?.length ?? 0
check('slots are generated for an open day', () => { assert.equal(r.status, 200); assert.ok(slotCount > 0) })
check('all slots start available', () => assert.ok(r.body.slots.every((s) => s.available)))

r = await call('GET', '/bookings/slots/not-a-date')
check('malformed slot date returns 422', () => assert.equal(r.status, 422))

const bookingBody = {
  serviceId: service.id, scheduledDate: dateStr, startTime: '13:00',
  firstName: 'Ada', lastName: 'Obi', email: 'ada@test.com', phone: '+2348012345678',
}
r = await call('POST', '/bookings', { body: bookingBody })
const ref = r.body.booking?.bookingRef
check('guest booking succeeds', () => {
  assert.equal(r.status, 201)
  assert.ok(ref, JSON.stringify(r.body))
  assert.equal(r.body.booking.totalPrice, 70000)
  assert.equal(r.body.booking.endTime, '14:00')
  assert.equal(r.body.booking.service.name, 'Model Shoot')
})
check('stored date is the exact day requested (no TZ drift)', () =>
  assert.equal(r.body.booking.scheduledDate.slice(0, 10), dateStr))

r = await call('POST', '/bookings', { body: bookingBody })
check('double booking the same slot returns 409', () => assert.equal(r.status, 409))

// Concurrency: five simultaneous attempts on one free slot -> exactly one wins.
const concurrent = await Promise.all(
  Array.from({ length: 5 }, () => call('POST', '/bookings', { body: { ...bookingBody, startTime: '15:00' } })),
)
check('5 concurrent bookings on one slot -> exactly 1 succeeds', () => {
  const created = concurrent.filter((x) => x.status === 201).length
  const conflicts = concurrent.filter((x) => x.status === 409).length
  assert.equal(created, 1, `created=${created} conflicts=${conflicts}`)
})

r = await call('GET', `/bookings/slots/${dateStr}`)
check('booked slots now show unavailable', () => {
  const taken = r.body.slots.filter((s) => !s.available).map((s) => s.startTime)
  assert.deepEqual(taken.sort(), ['13:00', '15:00'])
})

r = await call('GET', `/bookings/ref/${ref.toLowerCase()}`)
check('lookup by ref is case-insensitive', () => assert.equal(r.status, 200))
check('public ref lookup hides adminNotes and user', () => {
  assert.equal(r.body.booking.adminNotes, undefined)
  assert.equal(r.body.booking.user, undefined)
})

r = await call('POST', '/bookings', { body: { ...bookingBody, scheduledDate: new Date().toISOString().slice(0, 10) } })
check('same-day booking is rejected', () => assert.equal(r.status, 400))

r = await call('POST', '/bookings', { body: { ...bookingBody, startTime: '22:00' } })
check('slot outside working hours is rejected', () => assert.equal(r.status, 400))

r = await call('POST', '/bookings', { body: { ...bookingBody, email: 'not-an-email' } })
check('invalid email returns 422', () => assert.equal(r.status, 422))

r = await call('POST', '/bookings', { body: { ...bookingBody, serviceId: 'nope' } })
check('invalid serviceId returns 422 (not a 500 cast error)', () => assert.equal(r.status, 422))

// Authenticated booking is linked to the account.
r = await call('POST', '/bookings', { token: clientToken, body: { ...bookingBody, startTime: '16:00' } })
check('authenticated booking succeeds', () => assert.equal(r.status, 201))
r = await call('GET', '/bookings/mine', { token: clientToken })
check('GET /bookings/mine returns only that client\'s booking', () => {
  assert.equal(r.status, 200)
  assert.equal(r.body.bookings.length, 1)
  assert.equal(r.body.bookings[0].startTime, '16:00')
})

// ── 6. Price overrides ───────────────────────────────────────────────────────
r = await call('POST', '/availability/price-overrides', { token: adminToken, body: { date: dateStr, startTime: '11:00', price: 99000, note: 'Peak' } })
check('admin can set a slot price override', () => assert.equal(r.status, 200))

r = await call('GET', `/bookings/slots/${dateStr}`)
check('override surfaces on the slot list', () => {
  const slot = r.body.slots.find((s) => s.startTime === '11:00')
  assert.equal(slot.priceOverride, 99000)
})

r = await call('POST', '/bookings', { body: { ...bookingBody, startTime: '11:00' } })
check('booking an overridden slot charges the override price', () => {
  assert.equal(r.status, 201)
  assert.equal(r.body.booking.totalPrice, 99000)
})

// ── 6b. Packages ─────────────────────────────────────────────────────────────
r = await call('POST', '/services', { token: adminToken, body: { name: 'Weddings', packages: [{ name: 'Basic' }] } })
check('a package without a price is rejected with 422', () => assert.equal(r.status, 422))

r = await call('POST', '/services', { token: adminToken, body: {
  name: 'Weddings',
  packages: [
    { name: 'Premium', price: 600000, editedPhotos: 150, coverageHours: 10, includes: ['Two photographers'], benefits: ['Photo book'] },
    { name: 'Basic', price: 250000, editedPhotos: 40, outfits: null, coverageHours: null },
  ],
} })
const wedding = r.body.service
check('admin can create a service with packages, no base price needed', () => {
  assert.equal(r.status, 201, JSON.stringify(r.body))
  assert.deepEqual(wedding.packages.map((p) => p.name), ['Basic', 'Premium'], 'cheapest first')
  assert.ok(wedding.packages.every((p) => p.id && p._id === undefined))
})
check('base price follows the cheapest package', () => assert.equal(wedding.basePrice, 250000))

const [basic, premium] = wedding.packages
r = await call('PUT', `/services/${wedding.id}`, { token: adminToken, body: { packages: [premium, { ...basic, price: 300000 }] } })
check('editing a package keeps its id and moves the base price', () => {
  assert.equal(r.status, 200, JSON.stringify(r.body))
  assert.deepEqual(r.body.service.packages.map((p) => p.id), [basic.id, premium.id])
  assert.equal(r.body.service.basePrice, 300000)
})
r = await call('PUT', `/services/${wedding.id}`, { token: adminToken, body: { description: 'Full day' } })
check('an edit that omits packages leaves them alone', () => assert.equal(r.body.service.packages.length, 2))

r = await call('GET', '/services/weddings')
check('public service page returns its packages', () => assert.equal(r.body.service.packages[0].editedPhotos, 40))

const packageDate = new Date(future.getTime() + 21 * 86400_000).toISOString().slice(0, 10) // same weekday
const weddingBooking = { ...bookingBody, serviceId: wedding.id, scheduledDate: packageDate }
r = await call('POST', '/bookings', { body: weddingBooking })
check('a service with packages cannot be booked without one', () => assert.equal(r.status, 400))
r = await call('POST', '/bookings', { body: { ...bookingBody, scheduledDate: packageDate, packageId: premium.id } })
check('a package from another service is rejected', () => assert.equal(r.status, 400))

await call('POST', '/availability/price-overrides', { token: adminToken, body: { date: packageDate, startTime: '13:00', price: 99000 } })
r = await call('POST', '/bookings', { body: { ...weddingBooking, packageId: premium.id } })
const weddingRef = r.body.booking?.bookingRef
check('a package booking charges the package price, not the slot override', () => {
  assert.equal(r.status, 201, JSON.stringify(r.body))
  assert.equal(r.body.booking.totalPrice, 600000)
})
check('a package booking ends when its coverage does', () => assert.equal(r.body.booking.endTime, '23:00'))

await call('PUT', `/services/${wedding.id}`, { token: adminToken, body: { packages: [{ ...basic, price: 1 }] } })
r = await call('GET', `/bookings/ref/${weddingRef}`)
check('a booking keeps the package as sold after it is deleted from the service', () => {
  assert.equal(r.body.booking.package.name, 'Premium')
  assert.deepEqual(r.body.booking.package.benefits, ['Photo book'])
  assert.equal(r.body.booking.totalPrice, 600000)
})

await call('DELETE', `/services/${wedding.id}`, { token: adminToken })
r = await call('GET', '/services/weddings')
check('a deactivated service has no public page', () => assert.equal(r.status, 404))

const { formatHour } = await import('../src/utils/date.js')
check('formatHour handles half hours and midnight', () =>
  assert.deepEqual([9, 14.5, 24, 25].map(formatHour), ['09:00', '14:30', '00:00', '01:00']))

// ── 7. Blocked dates ─────────────────────────────────────────────────────────
const blockedDay = new Date(Date.now() + 14 * 86400_000).toISOString().slice(0, 10)
r = await call('POST', '/availability/blocked', { token: adminToken, body: { date: blockedDay, reason: 'Studio maintenance' } })
check('admin can block a date', () => assert.equal(r.status, 201))
r = await call('GET', `/bookings/slots/${blockedDay}`)
check('blocked date returns no slots with a reason', () => {
  assert.deepEqual(r.body.slots, [])
  assert.equal(r.body.reason, 'Studio maintenance')
})

// ── 8. Admin booking management ──────────────────────────────────────────────
r = await call('GET', '/bookings/admin', { token: adminToken })
// Bookings sort by (date, startTime); grab a specific one so the assertion below
// is about a slot we actually changed.
const target = r.body.bookings.find((b) => b.startTime === '13:00')
const firstBookingId = target?.id
check('admin booking list paginates', () => {
  assert.equal(r.status, 200)
  assert.equal(r.body.page, 1)
  assert.ok(r.body.total >= 4)
})
r = await call('PUT', `/bookings/admin/${firstBookingId}/status`, { token: adminToken, body: { status: 'COMPLETED', adminNotes: 'Great session' } })
check('admin can update booking status', () => { assert.equal(r.status, 200); assert.equal(r.body.booking.status, 'COMPLETED') })
r = await call('PUT', `/bookings/admin/${firstBookingId}/status`, { token: adminToken, body: { status: 'BOGUS' } })
check('invalid status is rejected with 422', () => assert.equal(r.status, 422))

// Only CONFIRMED bookings hold a slot, so moving one off CONFIRMED frees it.
r = await call('GET', `/bookings/slots/${dateStr}`)
check('slot is freed once its booking leaves CONFIRMED', () => {
  assert.equal(r.body.slots.find((s) => s.startTime === '13:00').available, true)
  assert.equal(r.body.slots.find((s) => s.startTime === '15:00').available, false)
})
r = await call('POST', '/bookings', { body: bookingBody })
check('a freed slot can be rebooked', () => assert.equal(r.status, 201))

// ── 9. Blog ──────────────────────────────────────────────────────────────────
r = await call('POST', '/blog', { token: adminToken, body: { title: 'Behind the Jet Set', content: 'Long form content here.', excerpt: 'A peek', isPublished: true, tags: ['Behind the Scenes', 'behind the scenes', ' Lagos '] } })
const postId = r.body.post?.id
check('admin can publish a post', () => { assert.equal(r.status, 201); assert.ok(r.body.post.publishedAt) })
check('tags are de-duplicated and slugified', () => {
  assert.equal(r.body.post.tags.length, 2)
  assert.deepEqual(r.body.post.tags.map((t) => t.slug), ['behind-the-scenes', 'lagos'])
})
r = await call('GET', '/blog')
check('public blog list returns the post', () => assert.equal(r.body.posts.length, 1))
r = await call('GET', '/blog?tag=lagos')
check('blog filters by tag slug', () => assert.equal(r.body.posts.length, 1))
r = await call('GET', '/blog?tag=nonexistent')
check('unknown tag returns no posts', () => assert.equal(r.body.posts.length, 0))
r = await call('GET', '/blog/tags')
check('GET /blog/tags aggregates tag counts', () => assert.equal(r.body.tags.length, 2))
r = await call('GET', '/blog/behind-the-jet-set')
check('post fetched by slug', () => assert.equal(r.status, 200))
r = await call('PUT', `/blog/${postId}`, { token: adminToken, body: { isPublished: false } })
check('post can be unpublished', () => assert.equal(r.body.post.isPublished, false))
r = await call('GET', '/blog/behind-the-jet-set')
check('unpublished post is 404 for the public', () => assert.equal(r.status, 404))

// ── 10. Inquiries ────────────────────────────────────────────────────────────
r = await call('POST', '/inquiries', { body: { firstName: 'Ken', lastName: 'A', email: 'ken@test.com', message: 'Hi, I would like a quote for a wedding shoot.' } })
check('inquiry submitted', () => assert.equal(r.status, 201))
r = await call('POST', '/inquiries', { body: { firstName: 'Ken', lastName: 'A', email: 'ken@test.com', message: 'short' } })
check('too-short inquiry message returns 422', () => assert.equal(r.status, 422))
r = await call('GET', '/inquiries', { token: adminToken })
check('admin sees inquiries + unread count', () => { assert.equal(r.body.total, 1); assert.equal(r.body.unreadCount, 1) })

// ── 11. Settings ─────────────────────────────────────────────────────────────
r = await call('PUT', '/admin/settings', { token: adminToken, body: { settings: { studio_phone: '+234 801 111 2222', 'bad key!': 'x' } } })
check('settings update accepts valid keys and drops invalid ones', () => {
  assert.equal(r.status, 200)
  assert.equal(r.body.settings.studio_phone, '+234 801 111 2222')
  assert.equal(r.body.settings['bad key!'], undefined)
})
r = await call('GET', '/admin/public-settings')
check('public settings expose studio_* without auth', () => assert.equal(r.body.settings.studio_phone, '+234 801 111 2222'))

// ── 12. Misc ─────────────────────────────────────────────────────────────────
r = await call('GET', '/nope')
check('unknown route returns 404 JSON', () => { assert.equal(r.status, 404); assert.ok(r.body.error) })
r = await call('POST', '/gallery/upload', { token: adminToken })
check('upload without a file returns 400', () => assert.equal(r.status, 400))

// ── Report ───────────────────────────────────────────────────────────────────
const failed = results.filter(([s]) => s === 'FAIL')
for (const [status, name] of results) console.log(`${status === 'PASS' ? '  ✅' : '  ❌'} ${name}`)
console.log(`\n${results.length - failed.length}/${results.length} passed`)

server.close()
await disconnectDB()
await replSet.stop()
process.exit(failed.length ? 1 : 0)
