// Email through Brevo: what is sent, to whom, and what happens when Brevo says no.
import assert from 'node:assert/strict'
import { boot } from './setup.mjs'

// Nothing leaves this computer: every request meant for Brevo ends here.
const sent = []
let answer = 201
const realFetch = globalThis.fetch
globalThis.fetch = (url, options) => {
  if (!String(url).startsWith('https://api.brevo.com/')) return realFetch(url, options)
  sent.push({ url, key: options.headers['api-key'], ...JSON.parse(options.body) })
  return Promise.resolve(new Response('{}', { status: answer }))
}

const { models, call, check, finish } = await boot({
  BREVO_API_KEY: 'test-key',
  EMAIL_FROM: 'Prince White Studio <studio@example.com>',
  ADMIN_EMAIL: 'owner@example.com',
})

const service = await models.Service.create({ name: 'Birthday Shoot', slug: 'birthday', basePrice: 50000 })
const day = new Date(Date.now() + 7 * 86400000)
while ([0, 6].includes(day.getUTCDay())) day.setUTCDate(day.getUTCDate() + 1)

const { body } = await call('POST', '/bookings', {
  body: {
    serviceId: service.id, scheduledDate: day.toISOString().slice(0, 10), startTime: '10:00',
    firstName: 'Tolu', lastName: 'Ade', email: 'tolu@example.com', phone: '0803 555 0101',
    notes: '<b>Bring</b> {{ contact.EMAIL }}',
  },
})
// Emails go out after the booking has been answered.
for (let i = 0; i < 100 && sent.length < 2; i += 1) await new Promise((resolve) => setTimeout(resolve, 20))
const [toStudio, toClient] = sent

check('a booking emails the studio and the client', () => {
  assert.deepEqual(sent.map((mail) => mail.to), [[{ email: 'owner@example.com' }], [{ email: 'tolu@example.com' }]])
  for (const mail of sent) {
    assert.equal(mail.url, 'https://api.brevo.com/v3/smtp/email')
    assert.equal(mail.key, 'test-key')
    assert.deepEqual(mail.sender, { name: 'Prince White Studio', email: 'studio@example.com' })
  }
})
check('the client gets the reference and a link to the booking', () => {
  assert.ok(toClient.subject.startsWith('Your session is reserved: Birthday Shoot'))
  assert.ok(toClient.htmlContent.includes(`/booking/confirmed/${body.booking.bookingRef}"`))
})
check('what a client types stays plain text', () => {
  assert.ok(toStudio.htmlContent.includes('&#60;b&#62;Bring&#60;/b&#62; &#123;&#123; contact.EMAIL &#125;&#125;'))
  assert.ok(sent.every((mail) => !/[{}]/.test(mail.subject + mail.htmlContent.replace(/<style[^]*?<\/style>/g, ''))))
})

const admin = await call('POST', '/auth/login', { body: { email: 'admin@test.com', password: 'AdminPass123!' } })
const pay = () =>
  call('POST', `/bookings/admin/${body.booking.id}/payments`, {
    token: admin.body.token,
    body: { amount: 20000, method: 'TRANSFER', sendReceipt: true },
  })

const paid = await pay()
check('recording a payment emails a receipt', () => {
  assert.equal(paid.body.receiptSent, true)
  assert.ok(sent.at(-1).subject.startsWith('Payment received: ₦20,000'))
})

answer = 401
const refused = await pay()
check('when Brevo refuses, the payment is kept and the studio is told', () => {
  assert.equal(refused.status, 201)
  assert.equal(refused.body.receiptSent, false)
  assert.equal(refused.body.booking.amountPaid, 40000)
})

await finish()
