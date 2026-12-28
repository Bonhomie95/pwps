// Bookings made before extras, payments and daily places existed must keep working.
import assert from 'node:assert/strict'
import { boot } from './setup.mjs'

const { models, call, check, finish } = await boot()
const { default: mongoose, checkIndexes } = await import('../src/config/db.js')
const { addUTCDays, studioToday, toDateString } = await import('../src/utils/date.js')
const { sendDueReminders } = await import('../src/services/reminder.service.js')
const { Booking, Service } = models

const today = studioToday()
const weekdayFrom = (days) => {
  let date = addUTCDays(today, days)
  while ([0, 6].includes(date.getUTCDay())) date = addUTCDays(date, 1)
  return date
}

// Written straight to the database, because Mongoose would add today's fields.
const { insertedId: service } = await Service.collection.insertOne({
  name: 'Birthday Shoot', slug: 'birthday', basePrice: 50000, isActive: true, sortOrder: 0,
})
const old = (bookingRef, scheduledDate, hour, status = 'CONFIRMED') => ({
  bookingRef, scheduledDate, status, service, user: null,
  startTime: `${hour}:00`, endTime: `${hour + 1}:00`, totalPrice: 50000,
  guestFirstName: 'Tolu', guestLastName: 'Ade', guestEmail: 'tolu@example.com', guestPhone: '08031234567',
  notes: null, adminNotes: null, createdAt: new Date(), updatedAt: new Date(),
})
const fullDay = weekdayFrom(14)
await Booking.collection.insertMany([
  ...[10, 11, 12, 13, 14].map((hour) => old(`OLDDAY${hour}`, fullDay, hour)),
  old('OLDSOON2', addUTCDays(today, 1), 10),
  old('OLDDONE2', addUTCDays(today, -3), 10, 'COMPLETED'),
])

let r = await call('POST', '/auth/login', { body: { email: 'admin@test.com', password: 'AdminPass123!' } })
const token = r.body.token

r = await call('GET', '/bookings/admin?limit=100', { token })
const listed = r.body.bookings
check('the studio sees them, with nothing extra and nothing paid', () => {
  assert.equal(listed.length, 7)
  for (const b of listed) assert.deepEqual([b.extras, b.payments, b.amountPaid], [[], [], 0])
})
r = await call('GET', '/bookings/ref/OLDDAY10')
check('the client’s booking page still opens', () => {
  assert.equal(r.status, 200)
  assert.deepEqual([r.body.booking.extras, r.body.booking.amountPaid, r.body.booking.canMove], [[], 0, true])
})
r = await call('GET', '/admin/performance', { token })
check('they count as money still to collect', () => assert.equal(r.body.toCollect, 6 * 50000))
r = await call('GET', '/admin/dashboard', { token })
check('the dashboard opens', () => assert.equal(r.body.recentBookings?.length, 7))

const unsent = await sendDueReminders() // email is off here, but the message is still written
const reminded = await sendDueReminders(async () => true)
check('tomorrow’s client gets a reminder', () => assert.deepEqual([unsent, reminded], [0, 1]))

r = await call('GET', `/bookings/calendar/${toDateString(fullDay).slice(0, 7)}?service=${service}`)
check('five of them fill a day', () =>
  assert.equal(r.body.days.find((d) => d.date === toDateString(fullDay)).full, true))

r = await call('POST', '/bookings/ref/OLDDAY14/move', {
  body: { email: 'tolu@example.com', scheduledDate: toDateString(weekdayFrom(21)), startTime: '10:00' },
})
check('one can be moved', () => assert.equal(r.status, 200, JSON.stringify(r.body)))

const race = await Promise.all(['14:00', '15:00', '16:00'].map((startTime) =>
  call('POST', '/bookings', { body: {
    serviceId: service, scheduledDate: toDateString(fullDay), startTime,
    firstName: 'Ada', lastName: 'Obi', email: 'ada@example.com', phone: '08031234567',
  } })))
check('of three clients after the place it left, one gets it', () =>
  assert.deepEqual(race.map((res) => res.status).sort(), [201, 409, 409]))

const { id } = listed.find((b) => b.bookingRef === 'OLDDAY10')
r = await call('POST', `/bookings/admin/${id}/payments`, { token, body: { amount: 20000, method: 'CASH' } })
check('a payment can be recorded', () => assert.equal(r.body.booking?.amountPaid, 20000, JSON.stringify(r.body)))
r = await call('PUT', `/bookings/admin/${id}/status`, { token, body: { status: 'COMPLETED' } })
check('and the session completed', () => assert.equal(r.body.booking?.status, 'COMPLETED', JSON.stringify(r.body)))

// ── Old data that breaks a rule ──────────────────────────────────────────────
await mongoose.connection.collection('clashes').insertMany([{ email: 'ada@example.com' }, { email: 'ada@example.com' }])
mongoose.model('Clash', new mongoose.Schema({ email: { type: String, unique: true } }, { collection: 'clashes' }))
const logged = []
const { error } = console
console.error = (line) => logged.push(line)
await checkIndexes()
console.error = error
check('an index that cannot be built is named in the log, without anyone’s details', () => {
  assert.equal(logged.length, 1)
  assert.match(logged[0], /Clash: .*email_1/)
  assert.doesNotMatch(logged[0], /ada@/)
})

await finish()
