// End-to-end smoke test of the whole API.
import assert from 'node:assert/strict'
import { boot } from './setup.mjs'

const { models, call, check, finish } = await boot()

// ── Seed baseline data ───────────────────────────────────────────────────────
const service = await models.Service.create({ name: 'Model Shoot', slug: 'model-shoot', basePrice: 70000, sortOrder: 1 })
const category = await models.Category.create({ name: 'Model Shoots', slug: 'model-shoots', sortOrder: 1 })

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
  assert.equal(typeof r.body.stats.todayBookings, 'number')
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
const SPECIAL = '/availability/price-overrides'
const setSpecial = (date, startTime, price, token = adminToken) =>
  call('POST', SPECIAL, { token, body: { date, startTime, price } })
const specials = async () => (await call('GET', SPECIAL, { token: adminToken })).body.overrides

r = await setSpecial(dateStr, '11:00', 20000, clientToken)
check('a client cannot set a special price', () => assert.equal(r.status, 403))
for (const price of [0, '', 'free', 2_000_000_000]) {
  r = await setSpecial(dateStr, '11:00', price)
  check(`a special price of ${JSON.stringify(price)} is refused`, () => assert.equal(r.status, 400))
}
r = await setSpecial(dateStr, '11:00', 20000)
check('admin can add a special price', () => assert.equal(r.status, 200))

r = await call('GET', `/bookings/slots/${dateStr}`)
check('only that hour says what it adds', () => {
  const [at11, at12] = ['11:00', '12:00'].map((time) => r.body.slots.find((s) => s.startTime === time))
  assert.deepEqual(at11.peak, { name: 'Peak time', price: 20000, quantity: 1 })
  assert.equal(at12.peak, null)
})

r = await call('POST', '/bookings', { body: { ...bookingBody, startTime: '11:00' } })
const peakRef = r.body.booking?.bookingRef
check('the amount is added to the price, as a line of its own', () => {
  assert.equal(r.status, 201)
  assert.equal(r.body.booking.totalPrice, 70000 + 20000)
  assert.deepEqual(r.body.booking.extras, [{ name: 'Peak time', price: 20000, quantity: 1 }])
})

r = await setSpecial(dateStr, '11:00', 35000)
check('saving the same hour again changes it', () => assert.equal(r.body.override.price, 35000))
await setSpecial(dateStr, '12:00', -5000)
// Another day, because this one is about to reach its five studio shoots.
const quietDate = new Date(future.getTime() + 28 * 86400_000).toISOString().slice(0, 10)
await setSpecial(quietDate, '17:00', -999999)
await setSpecial('2020-01-06', '11:00', 1000)
let saved = await specials()
check('admin sees every special price still to come, in order', () =>
  assert.deepEqual(saved.map((s) => [s.startTime, s.price]), [['11:00', 35000], ['12:00', -5000], ['17:00', -999999]]))
r = await call('GET', SPECIAL, { token: clientToken })
check('clients cannot list them', () => assert.equal(r.status, 403))

r = await call('POST', '/bookings', { body: { ...bookingBody, startTime: '12:00' } })
check('a minus amount is a discount', () => {
  assert.equal(r.body.booking.totalPrice, 70000 - 5000)
  assert.equal(r.body.booking.extras[0].name, 'Off-peak discount')
})
r = await call('POST', '/bookings', { body: { ...bookingBody, scheduledDate: quietDate, startTime: '17:00' } })
check('a discount never takes the total below zero', () => {
  assert.equal(r.status, 201, JSON.stringify(r.body))
  assert.equal(r.body.booking.totalPrice, 0)
})

r = await call('DELETE', `${SPECIAL}/${saved[0].id}`, { token: clientToken })
check('a client cannot delete a special price', () => assert.equal(r.status, 403))
r = await call('DELETE', `${SPECIAL}/${saved[0].id}`, { token: adminToken })
check('admin can delete a special price', () => assert.equal(r.status, 200))
r = await call('GET', `/bookings/slots/${dateStr}`)
check('the hour then costs what it always did', () =>
  assert.equal(r.body.slots.find((s) => s.startTime === '11:00').peak, null))
r = await call('GET', `/bookings/ref/${peakRef}`)
check('changing or deleting it leaves bookings already made alone', () =>
  assert.equal(r.body.booking.totalPrice, 90000))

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

await setSpecial(packageDate, '13:00', 99000)
r = await call('POST', '/bookings', { body: { ...weddingBooking, packageId: premium.id } })
const weddingRef = r.body.booking?.bookingRef
check('a special price is added to the package chosen', () => {
  assert.equal(r.status, 201, JSON.stringify(r.body))
  assert.equal(r.body.booking.totalPrice, 600000 + 99000)
})
check('a package booking ends when its coverage does', () => assert.equal(r.body.booking.endTime, '23:00'))

await call('PUT', `/services/${wedding.id}`, { token: adminToken, body: { packages: [{ ...basic, price: 1 }] } })
r = await call('GET', `/bookings/ref/${weddingRef}`)
check('a booking keeps the package as sold after it is deleted from the service', () => {
  assert.equal(r.body.booking.package.name, 'Premium')
  assert.deepEqual(r.body.booking.package.benefits, ['Photo book'])
  assert.equal(r.body.booking.totalPrice, 699000)
})

// ── 6c. Deleting services ────────────────────────────────────────────────────
const adminServices = async () => (await call('GET', '/services/admin/all', { token: adminToken })).body.services
r = await call('DELETE', `/services/${wedding.id}`, { token: clientToken })
check('a client cannot delete a service', () => assert.equal(r.status, 403))
r = await call('DELETE', `/services/${wedding.id}`, { token: adminToken })
let left = await adminServices()
check('a service with bookings is hidden, not deleted, and the studio is told', () => {
  assert.match(r.body.message, /hidden/)
  assert.equal(left.find((s) => s.id === wedding.id).isActive, false)
})
r = await call('GET', '/services/weddings')
check('a hidden service has no public page', () => assert.equal(r.status, 404))
r = await call('GET', `/bookings/ref/${weddingRef}`)
check('and its bookings still say what was booked', () => assert.equal(r.body.booking.service.name, 'Weddings'))

const unused = { name: 'Never Booked', basePrice: 1000 }
r = await call('POST', '/services', { token: adminToken, body: unused })
await call('DELETE', `/services/${r.body.service.id}`, { token: adminToken })
left = await adminServices()
check('a service nobody booked is really deleted', () => assert.ok(!left.some((s) => s.name === unused.name)))
r = await call('POST', '/services', { token: adminToken, body: unused })
check('and its name can be used again', () => assert.equal(r.status, 201))
await call('DELETE', `/services/${r.body.service.id}`, { token: adminToken })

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
// Grab a specific one, so the assertion below is about a slot we actually changed.
const target = r.body.bookings.find((b) => b.scheduledDate.startsWith(dateStr) && b.startTime === '13:00')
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

await finish()
