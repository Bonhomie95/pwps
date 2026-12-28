// Private photo galleries: who gets in, and that deleting never reaches too far.
// Cloudinary is given made-up keys and its network calls are replaced, so nothing leaves here.
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import { boot } from './setup.mjs'

const SECRET = 'made-up-secret'
const { models, call, check, finish } = await boot({
  CLOUDINARY_CLOUD_NAME: 'made-up-cloud', CLOUDINARY_API_KEY: '123', CLOUDINARY_API_SECRET: SECRET,
})
const { default: cloudinary, deliveryFolder } = await import('../src/services/cloudinary.service.js')
const deleted = []
cloudinary.uploader.destroy = async (id, options) => { deleted.push(['file', id, options.type]) }
cloudinary.api.delete_resources_by_prefix = async (prefix, options) => { deleted.push(['folder', prefix, options.type]) }
const { Delivery } = models

let r = await call('POST', '/auth/login', { body: { email: 'admin@test.com', password: 'AdminPass123!' } })
const token = r.body.token
r = await call('POST', '/auth/register', { body: { email: 'eve@test.com', password: 'ClientPass123!', firstName: 'Eve', lastName: 'Ojo' } })
const eve = r.body.token

// ── Making a gallery ─────────────────────────────────────────────────────────
const form = { title: 'Ada’s birthday', clientName: 'Ada', clientEmail: 'ada@test.com', clientPhone: '0803', expiresOn: '2099-01-31' }
r = await call('GET', '/deliveries/admin', { token: eve })
check('clients cannot list galleries', () => assert.equal(r.status, 403))
r = await call('POST', '/deliveries/admin', { token, body: { ...form, title: ' ' } })
check('a gallery needs a title', () => assert.equal(r.status, 422))
r = await call('POST', '/deliveries/admin', { token, body: form })
const gallery = r.body.delivery
const secretLink = gallery.link.split('/').at(-1)
check('the studio gets a long secret link and a six-digit code', () => {
  assert.equal(r.status, 201, JSON.stringify(r.body))
  assert.match(gallery.link, /^https:\/\/www\.princewhite\.art\/photos\/[a-f\d]{32}$/)
  assert.match(gallery.code, /^\d{6}$/)
})
check('it closes when its last day ends in Lagos', () => assert.equal(gallery.expiresAt, '2099-01-31T22:59:59.000Z'))
const other = (await call('POST', '/deliveries/admin', { token, body: { ...form, title: 'Someone else', expiresOn: '' } })).body.delivery
check('expiry is optional', () => assert.equal(other.expiresAt, null))

// ── Uploading ────────────────────────────────────────────────────────────────
const admin = `/deliveries/admin/${gallery.id}`
r = await call('POST', `${admin}/uploads`, { token })
const upload = r.body
check('an upload is signed over exactly the fields the browser sends', () => {
  const { signature, api_key, ...fields } = upload.fields
  const text = Object.keys(fields).sort().map((key) => `${key}=${fields[key]}`).join('&')
  assert.equal(signature, crypto.createHash('sha1').update(text + SECRET).digest('hex'))
  assert.equal(api_key, '123')
  assert.equal(fields.type, 'authenticated')
  assert.ok(fields.public_id.startsWith(`pwps/deliveries/${gallery.id}/`))
  assert.ok(!JSON.stringify(r.body).includes(SECRET))
})
const photo = (publicId, name = 'IMG 10 (final).JPG') => ({ publicId, name, version: 1700000000, format: 'jpg', bytes: 5_000_000, width: 4000, height: 6000 })
r = await call('POST', `${admin}/photos`, { token, body: photo(`pwps/deliveries/${other.id}/x`) })
check('a photo outside this gallery’s folder is refused', () => assert.equal(r.status, 400))
r = await call('POST', `${admin}/photos`, { token, body: photo(upload.fields.public_id) })
check('a photo is recorded', () => assert.equal(r.status, 201, JSON.stringify(r.body)))
await call('POST', `${admin}/photos`, { token, body: photo(`pwps/deliveries/${gallery.id}/second`, 'IMG 9 — é.jpeg') })
r = await call('GET', admin, { token })
const [second, first] = r.body.delivery.photos
check('photos come back in file-name order, 9 before 10', () => {
  assert.deepEqual([second.name, first.name], ['IMG_9_.jpg', 'IMG_10_final_.jpg'])
})
check('with signed private addresses', () => {
  for (const url of [first.thumbUrl, first.url, first.downloadUrl]) {
    assert.match(url, /^https:\/\/res\.cloudinary\.com\/made-up-cloud\/image\/authenticated\/s--[\w-]{8}--\//)
  }
  assert.match(first.downloadUrl, /fl_attachment:IMG_10_final_\//)
})
r = await call('GET', '/deliveries/admin', { token })
check('the list shows photo count and space used', () => {
  const row = r.body.deliveries.find((d) => d.id === gallery.id)
  assert.equal(row.photoCount, 2)
  assert.equal(row.totalBytes, 10_000_000)
  assert.equal(row.photos, undefined)
})

// ── Getting in ───────────────────────────────────────────────────────────────
const open = (code, link = secretLink) => call('POST', `/deliveries/open/${link}`, { body: { code } })
const wrong = gallery.code === '000000' ? '111111' : '000000'
r = await call('GET', `/deliveries/open/${secretLink}`)
check('before the code, the page learns nothing about the client', () => assert.deepEqual(r.body, { expired: false }))
r = await open(gallery.code, 'f'.repeat(32))
check('an unknown link is a 404', () => assert.equal(r.status, 404))
r = await open(wrong)
check('a wrong code is refused, and is not a 401', () => { assert.equal(r.status, 403); assert.equal(r.body.delivery, undefined) })
r = await call('POST', `/deliveries/open/${secretLink}`, { body: { code: { $ne: null } } })
check('a code that is not text is rejected', () => assert.equal(r.status, 422))
r = await open(` ${gallery.code} `)
check('the right code opens the gallery, stray spaces and all', () => {
  assert.equal(r.status, 200, JSON.stringify(r.body))
  assert.equal(r.body.delivery.photos.length, 2)
  const text = JSON.stringify(r.body)
  for (const secret of ['ada@test.com', '0803', gallery.code]) assert.ok(!text.includes(secret), secret)
})

const guesses = await Promise.all(Array.from({ length: 40 }, () => open(wrong)))
check('forty guesses at once: five are looked at, the rest are locked out', () => {
  assert.equal(guesses.filter((g) => g.status === 403).length, 5, JSON.stringify(guesses.map((g) => g.status)))
  assert.equal(guesses.filter((g) => g.status === 429).length, 35)
})
r = await open(gallery.code)
check('while locked, even the right code waits', () => assert.equal(r.status, 429))
r = await open(other.code, other.link.split('/').at(-1))
check('other galleries are not affected', () => assert.equal(r.status, 200))
await Delivery.updateOne({ _id: gallery.id }, { lastTryAt: new Date(Date.now() - 16 * 60_000) })
r = await open(gallery.code)
check('after fifteen minutes it opens again', () => assert.equal(r.status, 200))

r = await call('PUT', admin, { token, body: { ...form, expiresOn: '2020-01-01' } })
check('the expiry date can be changed', () => assert.equal(r.body.delivery.expired, true))
r = await open(gallery.code)
check('an expired link stays shut, code or no code', () => { assert.equal(r.status, 410); assert.equal(r.body.delivery, undefined) })

r = await call('POST', `${admin}/email`, { token })
check('the studio is told when the email could not go out', () => assert.deepEqual(r.body, { sent: false }))

// ── Deleting ─────────────────────────────────────────────────────────────────
r = await call('DELETE', `${admin}/photos/${second.id}`, { token })
check('one photo is deleted from storage as a private file', () => {
  assert.equal(r.status, 200)
  assert.deepEqual(deleted, [['file', `pwps/deliveries/${gallery.id}/second`, 'authenticated']])
})
deleted.length = 0
r = await call('DELETE', admin, { token })
const left = await Delivery.countDocuments()
check('deleting a gallery clears its own folder and nothing else', () => {
  assert.equal(r.status, 200)
  assert.deepEqual(deleted, [
    ['file', upload.fields.public_id, 'authenticated'],
    ['folder', `pwps/deliveries/${gallery.id}/`, 'authenticated'],
  ])
  assert.equal(left, 1)
})
check('a folder is never built from a missing id', () => {
  for (const bad of ['', undefined, null, 'x', '../gallery', `${gallery.id}/..`]) assert.throws(() => deliveryFolder(bad))
})

// ── Portfolio pictures, which pass through this server ───────────────────────
const received = []
cloudinary.uploader.upload_stream = (options, done) => ({
  end: (bytes) => {
    received.push(bytes)
    done(null, { public_id: 'pwps/gallery/one', secure_url: 'https://res.cloudinary.com/made-up-cloud/image/upload/v1/one.jpg' })
  },
})
const { category } = (await call('POST', '/gallery/categories', { token, body: { name: 'Portraits' } })).body
const picture = crypto.randomBytes(300_000)
const sendFile = (type) => {
  const body = new FormData()
  body.append('categoryId', category.id)
  body.append('file', new Blob([picture], { type }), 'picture')
  return call('POST', '/gallery/upload', { token, raw: true, body })
}
r = await sendFile('image/jpeg')
check('a portfolio picture arrives whole and joins its category', () => {
  assert.equal(r.status, 201, JSON.stringify(r.body))
  assert.ok(received[0].equals(picture))
  assert.equal(r.body.mediaItem.category.id, category.id)
})
r = await sendFile('text/plain')
check('any other kind of file is refused', () => {
  assert.deepEqual([r.status, r.body.error, received.length], [400, 'Unsupported file type: text/plain', 1])
})

// More than the 300 requests that everything else is allowed in fifteen minutes.
const many = []
while (many.length < 320) {
  many.push(...await Promise.all(Array.from({ length: 20 }, () => call('GET', '/deliveries/admin', { token }))))
}
check('a long upload is not cut off by the request limit', () => assert.ok(many.every((m) => m.status === 200)))

await finish()
