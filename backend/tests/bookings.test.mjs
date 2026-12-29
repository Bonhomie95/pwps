// Extras, the daily limit, moving a booking, payments, reminders and revenue.
import assert from 'node:assert/strict'
import { boot } from './setup.mjs'

const { models, call, check, finish } = await boot()
const { addUTCDays, studioToday, toDateString } = await import('../src/utils/date.js')
const { sendDueReminders } = await import('../src/services/reminder.service.js')
const { Booking, Service, SiteSetting } = models

const today = studioToday()
/** The given weekday (1 = Monday), `weeks` full weeks from today, so never too soon. */
const weekday = (day, weeks) => {
  const base = addUTCDays(today, weeks * 7)
  return toDateString(addUTCDays(base, (day - base.getUTCDay() + 7) % 7))
}
const setting = (key, value) =>
  SiteSetting.updateOne({ key }, { $set: { value: String(value) } }, { upsert: true })
const statuses = (responses, status) => responses.filter((r) => r.status === status).length

const studio = await Service.create({ name: 'Birthday Shoot', slug: 'birthday', basePrice: 50000 })
const wedding = await Service.create({ name: 'Wedding', slug: 'wedding', basePrice: 250000, isStudioShoot: false })

let r = await call('POST', '/auth/login', { body: { email: 'admin@test.com', password: 'AdminPass123!' } })
const admin = r.body.token
r = await call('POST', '/auth/register', { body: { email: 'ada@test.com', password: 'ClientPass123!', firstName: 'Ada', lastName: 'Obi' } })
const ada = r.body.token
r = await call('POST', '/auth/register', { body: { email: 'eve@test.com', password: 'ClientPass123!', firstName: 'Eve', lastName: 'Ojo' } })
const eve = r.body.token

const book = (date, startTime, more = {}, token) =>
  call('POST', '/bookings', { token, body: {
    serviceId: studio.id, scheduledDate: date, startTime,
    firstName: 'Tolu', lastName: 'Ade', email: 'tolu.ade@gmail.com', phone: '08031234567', ...more,
  } })

// ── Extras ───────────────────────────────────────────────────────────────────
r = await call('POST', '/extras', { token: ada, body: { name: 'Makeup', price: 1 } })
check('a client cannot create extras', () => assert.equal(r.status, 403))
r = await call('POST', '/extras', { token: admin, body: { name: 'Makeup', price: 20000 } })
const makeup = r.body.extra
check('admin can create an extra', () => { assert.equal(r.status, 201); assert.ok(makeup.id) })
r = await call('POST', '/extras', { token: admin, body: { name: 'Extra picture', price: 3000 } })
const picture = r.body.extra
r = await call('POST', '/extras', { token: admin, body: { name: 'Album', price: 40000, isActive: false } })
const hidden = r.body.extra
r = await call('GET', '/extras')
check('clients only see active extras', () =>
  assert.deepEqual(r.body.extras.map((e) => e.name), ['Extra picture', 'Makeup']))

const extrasDay = weekday(2, 2)
r = await book(extrasDay, '09:00', { extras: [
  { id: makeup.id, quantity: 1, price: 1, name: 'Free makeup' }, { id: picture.id, quantity: 5 },
] })
const withExtras = r.body.booking
check('extras are priced by the server, not the request', () => {
  assert.equal(r.status, 201, JSON.stringify(r.body))
  assert.equal(withExtras.totalPrice, 50000 + 20000 + 5 * 3000)
  assert.deepEqual(withExtras.extras[0], { name: 'Makeup', price: 20000, quantity: 1 })
})
r = await book(extrasDay, '10:00', { extras: [{ id: hidden.id, quantity: 1 }] })
check('an extra that is switched off cannot be booked', () => assert.equal(r.status, 400))
r = await book(extrasDay, '10:00', { extras: [{ id: makeup.id, quantity: 0 }] })
check('a quantity of zero is rejected', () => assert.equal(r.status, 422))
await call('DELETE', `/extras/${makeup.id}`, { token: admin })
r = await call('GET', `/bookings/ref/${withExtras.bookingRef}`)
check('a booking keeps extras the studio later deletes', () => assert.equal(r.body.booking.extras.length, 2))
check('the public lookup shows no contact details, notes or payments', () => {
  const text = JSON.stringify(r.body)
  for (const secret of ['gmail.com', '08031234567', 'guestEmail', 'guestPhone', 'adminNotes', 'payments']) {
    assert.ok(!text.includes(secret), secret)
  }
})

// ── Five studio shoots a day ─────────────────────────────────────────────────
const busyDay = weekday(3, 2)
const hours = ['09', '10', '11', '12', '13', '14', '15', '16', '17'].map((h) => `${h}:00`)
const rush = await Promise.all(hours.map((time) => book(busyDay, time)))
check('nine clients at once, nine free hours: exactly five studio shoots get in', () => {
  assert.equal(statuses(rush, 201), 5, JSON.stringify(rush.map((x) => x.status)))
  assert.equal(statuses(rush, 409), 4)
})
const month = (date, service) => call('GET', `/bookings/calendar/${date.slice(0, 7)}?service=${service.id}`)
const dayOf = (response, date) => response.body.days.find((d) => d.date === date)
r = await month(busyDay, studio)
check('the calendar shows that day as full for studio shoots', () => {
  assert.equal(dayOf(r, busyDay).full, true)
  assert.match(dayOf(r, busyDay).reason, /fully booked/)
})
r = await month(busyDay, wedding)
check('and still open for a wedding', () => assert.equal(dayOf(r, busyDay).reason, null))
r = await call('GET', `/bookings/slots/${busyDay}?service=${studio.id}`)
check('no times are offered on a full day', () => assert.deepEqual(r.body.slots, []))

const winners = rush.filter((x) => x.status === 201).map((x) => x.body.booking)
const freeHours = hours.filter((h) => !winners.some((b) => b.startTime === h))
r = await book(busyDay, freeHours[0], { serviceId: wedding.id })
check('a wedding can be booked on a day that is full of studio shoots', () => assert.equal(r.status, 201))

r = await call('PUT', `/bookings/admin/${winners[0].id}/status`, { token: admin, body: { status: 'CANCELLED' } })
check('a cancelled shoot is saved as cancelled', () => assert.equal(r.body.booking.status, 'CANCELLED'))
r = await book(busyDay, freeHours[1])
check('cancelling one makes room for one more', () => assert.equal(r.status, 201))
r = await book(busyDay, winners[0].startTime)
check('but not for two', () => assert.equal(r.status, 409))
r = await call('PUT', `/bookings/admin/${winners[0].id}/status`, { token: admin, body: { status: 'CONFIRMED' } })
check('the studio itself may put the cancelled one back, over the limit', () =>
  assert.equal(r.body.booking?.status, 'CONFIRMED', JSON.stringify(r.body)))

await setting('booking_daily_studio_limit', 0)
r = await month(busyDay, studio)
check('a limit of 0 switches the limit off', () => assert.equal(dayOf(r, busyDay).reason, null))
await setting('booking_daily_studio_limit', '')

// Coming back from "cancelled" must not take an hour someone else has booked since.
const swapDay = weekday(4, 2)
const first = (await book(swapDay, '11:00')).body.booking
await call('PUT', `/bookings/admin/${first.id}/status`, { token: admin, body: { status: 'CANCELLED' } })
await book(swapDay, '11:00')
r = await call('PUT', `/bookings/admin/${first.id}/status`, { token: admin, body: { status: 'CONFIRMED' } })
check('a cancelled booking cannot take back an hour that is gone', () => assert.equal(r.status, 409))

// ── Opening rules ────────────────────────────────────────────────────────────
await setting('booking_advance_days', 3)
r = await book(toDateString(addUTCDays(today, 2)), '11:00')
check('the notice set in Settings is enforced', () => {
  assert.equal(r.status, 400)
  assert.match(r.body.error, /at least 3 days/)
})
await setting('booking_advance_days', 1)
await setting('booking_max_future_days', 30)
r = await book(weekday(3, 6), '11:00')
check('so is the furthest date', () => { assert.equal(r.status, 400); assert.match(r.body.error, /next 30 days/) })
await setting('booking_max_future_days', '')
r = await book(weekday(3, 60), '11:00')
check('a blank furthest date means no limit', () => assert.equal(r.status, 201))
await models.BlockedDate.create({ date: new Date(weekday(5, 3)), reason: 'Holiday' })
r = await month(weekday(5, 3), studio)
check('the calendar explains blocked days', () => assert.equal(dayOf(r, weekday(5, 3)).reason, 'Holiday'))
r = await month(weekday(0, 3), studio)
check('and closed days', () => assert.match(dayOf(r, weekday(0, 3)).reason, /closed/))
r = await call('GET', '/bookings/calendar/2027-13')
check('a month that does not exist is rejected', () => assert.equal(r.status, 422))

// ── Moving a booking (the limiter allows ten tries an hour) ──────────────────
const mine = (await book(weekday(1, 4), '10:00')).body.booking
const move = (ref, body, token) => call('POST', `/bookings/ref/${ref}/move`, { token, body })

r = await move(mine.bookingRef, { email: 'someone@test.com', scheduledDate: weekday(2, 4), startTime: '10:00' })
check('the wrong email cannot move a booking, and is not a 401', () => assert.equal(r.status, 403))
r = await move(mine.bookingRef, { scheduledDate: weekday(2, 4), startTime: '10:00' }, eve)
check('nor can another signed-in client', () => assert.equal(r.status, 403))
await call('POST', '/availability/price-overrides', { token: admin, body: { date: weekday(2, 4), startTime: '12:00', price: 20000 } })
r = await move(mine.bookingRef, { email: 'Tolu.Ade@Gmail.com', scheduledDate: weekday(2, 4), startTime: '12:00' })
check('the booking email can, however it is typed', () => {
  assert.equal(r.status, 200, JSON.stringify(r.body))
  assert.equal(r.body.booking.scheduledDate.slice(0, 10), weekday(2, 4))
  assert.equal(r.body.booking.endTime, '13:00')
  assert.equal(r.body.booking.totalPrice, 50000, 'even into an hour with a special price')
})
r = await call('GET', `/bookings/slots/${weekday(1, 4)}`)
check('its old hour is free again', () => assert.ok(r.body.slots.find((s) => s.startTime === '10:00').available))
r = await move(mine.bookingRef, { email: 'tolu.ade@gmail.com', scheduledDate: extrasDay, startTime: '09:00' })
check('it cannot move onto a taken hour', () => assert.equal(r.status, 409))

const onFullDay = winners[1]
r = await move(onFullDay.bookingRef, { email: 'tolu.ade@gmail.com', scheduledDate: weekday(1, 5), startTime: '09:00' })
check('a booking can leave a full day', () => assert.equal(r.status, 200, JSON.stringify(r.body)))
const stillFull = await Booking.countDocuments({ scheduledDate: new Date(busyDay), status: 'CONFIRMED', studioSeat: { $gt: 0 } })
r = await move(winners[2].bookingRef, { email: 'tolu.ade@gmail.com', scheduledDate: busyDay, startTime: onFullDay.startTime })
check('a booking can change its hour on a full day without counting itself', () => {
  assert.equal(stillFull, 5)
  assert.equal(r.status, 200, JSON.stringify(r.body))
})

const owned = (await book(weekday(4, 4), '10:00', { email: 'ada@test.com' }, ada)).body.booking
await setting('booking_reschedule_notice_days', 90)
r = await move(owned.bookingRef, { scheduledDate: weekday(5, 4), startTime: '10:00' }, ada)
check('too close to the session, the client is told to get in touch', () => {
  assert.equal(r.status, 400)
  assert.match(r.body.error, /90 days before/)
})
r = await call('GET', '/bookings/mine', { token: ada })
check('and the page knows not to offer it', () => {
  assert.equal(r.body.bookings[0].canMove, false)
  assert.equal(r.body.bookings[0].isMine, true)
  assert.equal(r.body.bookings[0].adminNotes, undefined)
})
r = await call('GET', `/bookings/ref/${owned.bookingRef}`, { token: admin })
check('the studio itself is still offered it', () => assert.equal(r.body.booking.canMove, true))
await setting('booking_reschedule_notice_days', '')
r = await move(owned.bookingRef, { scheduledDate: weekday(5, 4), startTime: '10:00' }, ada)
check('a signed-in owner needs no email', () => assert.equal(r.status, 200, JSON.stringify(r.body)))
await Booking.updateOne({ _id: owned.id }, { status: 'CANCELLED' })
r = await move(owned.bookingRef, { scheduledDate: weekday(4, 4), startTime: '10:00' }, ada)
check('a cancelled booking cannot be moved', () => assert.equal(r.status, 400))
for (let i = 0; i < 2; i += 1) r = await move(owned.bookingRef, { scheduledDate: weekday(4, 4), startTime: '10:00' }, ada)
check('an eleventh try within the hour is stopped', () => assert.equal(r.status, 429))

// ── Payments ─────────────────────────────────────────────────────────────────
const pay = (id, body, token = admin) => call('POST', `/bookings/admin/${id}/payments`, { token, body })
r = await pay(withExtras.id, { amount: 1000, method: 'CASH' }, ada)
check('a client cannot record a payment', () => assert.equal(r.status, 403))
r = await pay(withExtras.id, { amount: 0, method: 'CASH' })
check('a payment needs an amount', () => assert.equal(r.status, 422))
r = await pay(withExtras.id, { amount: 1000, method: 'CASH', paidAt: toDateString(addUTCDays(today, 1)) })
check('a payment cannot be in the future', () => assert.equal(r.status, 400))
r = await pay(withExtras.id, { amount: 40000, method: 'TRANSFER', note: 'Deposit', sendReceipt: true })
const paymentId = r.body.booking?.payments[0].id
check('a payment is added up, and the studio learns the receipt was not emailed', () => {
  assert.equal(r.status, 201, JSON.stringify(r.body))
  assert.equal(r.body.booking.amountPaid, 40000)
  assert.equal(r.body.receiptSent, false)
})
await pay(withExtras.id, { amount: 45000, method: 'CASH' })
r = await call('GET', `/bookings/ref/${withExtras.bookingRef}`)
check('the client sees how much is paid', () => assert.equal(r.body.booking.amountPaid, 85000))
r = await call('DELETE', `/bookings/admin/${withExtras.id}/payments/${paymentId}`, { token: admin })
check('a payment entered by mistake can be removed', () => assert.equal(r.body.booking.amountPaid, 45000))

// ── Changing the total ───────────────────────────────────────────────────────
const setTotal = (totalPrice, token = admin) =>
  call('PUT', `/bookings/admin/${withExtras.id}/status`, { token, body: { totalPrice } })
r = await setTotal(1, ada)
check('a client cannot change a total', () => assert.equal(r.status, 403))
const refused = [await setTotal(-1), await setTotal(''), await setTotal('free')]
check('a total has to be a number, 0 or more', () => assert.equal(statuses(refused, 422), 3))
r = await setTotal('60500')
check('the studio can change it, and nothing else about the booking', () => {
  assert.equal(r.status, 200, JSON.stringify(r.body))
  const { status, extras, startTime, amountPaid } = r.body.booking
  assert.deepEqual([status, extras.length, startTime, amountPaid], ['CONFIRMED', 2, '09:00', 45000])
})
r = await call('GET', `/bookings/ref/${withExtras.bookingRef}`)
check('the client sees the new total', () => assert.equal(r.body.booking.totalPrice, 60500))

// ── Revenue ──────────────────────────────────────────────────────────────────
const lastYear = addUTCDays(today, -365)
await Booking.create([
  { guestEmail: 'x@test.com', guestPhone: '1', service: wedding._id, scheduledDate: today, startTime: '09:00', endTime: '10:00', totalPrice: 7000, status: 'COMPLETED', payments: [{ amount: 500, method: 'CASH', paidAt: lastYear }, { amount: 6500, method: 'CASH', paidAt: today }] },
  { guestEmail: 'x@test.com', guestPhone: '1', service: wedding._id, scheduledDate: today, startTime: '10:00', endTime: '11:00', totalPrice: 9000, status: 'CANCELLED' },
])
r = await call('GET', '/admin/performance', { token: admin })
check('revenue counts six months and leaves the future out', () => {
  const { months, statuses: byStatus, services, toCollect } = r.body
  const now = toDateString(today).slice(0, 7)
  assert.equal(months.length, 6)
  assert.equal(months.at(-1).month, now)
  assert.equal(months.at(-1).received, 45000 + 6500, 'payments of this month only')
  assert.equal(months.reduce((sum, m) => sum + m.received, 0), 51500)
  assert.ok(months.at(-1).booked >= 7000)
  assert.ok(months.at(-1).booked < 250000 * 3, 'sessions beyond this month are not in it')
  assert.ok(byStatus.CANCELLED >= 1)
  assert.ok(services.every((s) => s.name))
  assert.ok(toCollect > 0)
})
r = await call('GET', '/admin/performance', { token: ada })
check('clients cannot see revenue', () => assert.equal(r.status, 403))

// ── Finding a booking ────────────────────────────────────────────────────────
const find = async (search) =>
  (await call('GET', `/bookings/admin?${new URLSearchParams({ search })}`, { token: admin })).body
r = await find(`#${withExtras.bookingRef.toLowerCase()} `)
check('a reference finds its booking, as pasted from an email', () =>
  assert.deepEqual(r.bookings.map((b) => b.bookingRef), [withExtras.bookingRef]))
const everyone = await call('GET', '/bookings/admin', { token: admin })
const [fullName, halfRight, pattern] = [await find('ade tolu'), await find('tolu nobody'), await find('.*')]
check('so does a full name, but not half of one', () => {
  const named = everyone.body.bookings.filter((b) => b.guestFirstName === 'Tolu' && b.guestLastName === 'Ade')
  assert.ok(named.length > 0 && named.length < everyone.body.total)
  assert.equal(fullName.total, named.length)
  assert.equal(halfRight.total, 0)
})
check('and nothing in a search is read as a pattern', () => assert.equal(pattern.total, 0))
const listed = everyone.body.bookings.map((b) => b.scheduledDate + b.startTime)
check('the full list starts with the latest', () => assert.deepEqual(listed, [...listed].sort().reverse()))
r = await call('GET', `/bookings/admin?from=${toDateString(today)}`, { token: admin })
const ahead = r.body.bookings.map((b) => b.scheduledDate + b.startTime)
check('the schedule starts with the next one', () => assert.deepEqual(ahead, [...ahead].sort()))

// ── Reminders ────────────────────────────────────────────────────────────────
await Booking.deleteMany({})
const tomorrow = addUTCDays(today, 1)
const session = (scheduledDate, startTime, more = {}) => ({
  guestFirstName: 'Ada', guestEmail: 'ada@test.com', guestPhone: '1', service: studio._id,
  scheduledDate, startTime, endTime: '23:59', totalPrice: 1, ...more,
})
await Booking.create([
  session(tomorrow, '10:00'),
  session(tomorrow, '11:00', { status: 'CANCELLED' }),
  session(tomorrow, '12:00', { reminderSentAt: new Date() }),
  session(addUTCDays(today, 2), '10:00'),
  session(today, '00:00'), // already over
])
const sent = []
const outbox = async (booking) => { sent.push(`${toDateString(booking.scheduledDate)} ${booking.startTime}`); return true }
await sendDueReminders(async () => false)
const unsent = await Booking.countDocuments({ scheduledDate: tomorrow, startTime: '10:00', reminderSentAt: null })
check('a reminder that fails to send stays due', () => assert.equal(unsent, 1))
await Promise.all([sendDueReminders(outbox), sendDueReminders(outbox)])
await sendDueReminders(outbox)
check('tomorrow’s session gets exactly one reminder, even from two runs at once', () =>
  assert.deepEqual(sent, [`${toDateString(tomorrow)} 10:00`]))

// ── Enquiries ────────────────────────────────────────────────────────────────
const reads = []
for (let i = 0; i < 12; i += 1) reads.push(await call('GET', '/inquiries', { token: admin }))
check('the studio can open its enquiries as often as it likes', () => assert.equal(statuses(reads, 200), 12))

await finish()
