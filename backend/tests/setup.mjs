// Boots the real app on a free port against a throwaway in-memory MongoDB.
// Each test file runs in its own process, so each gets its own database and rate limits.
import assert from 'node:assert/strict'
import { MongoMemoryReplSet } from 'mongodb-memory-server'

/** @param {Record<string, string>} env overrides, e.g. made-up Cloudinary keys */
export const boot = async (env = {}) => {
  const replSet = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: 'wiredTiger' } })

  process.env.MONGODB_URI = replSet.getUri('pwps_test')
  process.env.JWT_SECRET = 'test-secret-that-is-definitely-long-enough-ok'
  process.env.NODE_ENV = 'test'
  process.env.FRONTEND_URL = 'http://localhost:5173'
  // Ignore the developer's local .env for these vars so the test is self-contained.
  // Blanked, not deleted: dotenv refills a missing key from .env, and these tests would
  // then send real emails and WhatsApp messages.
  for (const k of ['TWILIO_ACCOUNT_SID', 'TWILIO_AUTH_TOKEN', 'TWILIO_WHATSAPP_FROM', 'ADMIN_WHATSAPP', 'BREVO_API_KEY', 'SMTP_HOST', 'SMTP_USER', 'SMTP_PASS', 'CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET']) process.env[k] = ''
  Object.assign(process.env, env)

  const { connectDB, disconnectDB } = await import('../src/config/db.js')
  const app = (await import('../src/app.js')).default
  const models = await import('../src/models/index.js')
  const { emailEnabled, whatsappEnabled, cloudinaryEnabled } = await import('../src/config/env.js')
  assert.equal(emailEnabled, Boolean(env.BREVO_API_KEY), 'tests must never use a real mail account')
  assert.ok(!whatsappEnabled, 'tests must never reach real services')
  assert.equal(cloudinaryEnabled, Boolean(env.CLOUDINARY_CLOUD_NAME), 'tests must never use real Cloudinary keys')
  const bcrypt = (await import('bcryptjs')).default

  await connectDB()
  // Mongoose builds the indexes itself on connecting, as on the live server. Only wait for it.
  await Promise.all(
    Object.values(models).filter((m) => typeof m?.init === 'function').map((m) => m.init()),
  )

  const server = app.listen(0)
  const base = `http://127.0.0.1:${server.address().port}/api`

  const call = async (method, path, { body, token, raw } = {}) => {
    const res = await fetch(`${base}${path}`, {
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

  await models.WorkingHours.create([
    { dayOfWeek: 0, isOpen: false, openTime: '09:00', closeTime: '17:00' },
    ...[1, 2, 3, 4, 5].map((d) => ({ dayOfWeek: d, isOpen: true, openTime: '09:00', closeTime: '18:00' })),
    { dayOfWeek: 6, isOpen: true, openTime: '10:00', closeTime: '16:00' },
  ])
  await models.User.create({
    email: 'admin@test.com', passwordHash: await bcrypt.hash('AdminPass123!', 12),
    firstName: 'Prince', lastName: 'White', role: 'ADMIN', isVerified: true,
  })

  const finish = async () => {
    const failed = results.filter(([status]) => status === 'FAIL')
    for (const [status, name] of results) console.log(`${status === 'PASS' ? '  ✅' : '  ❌'} ${name}`)
    console.log(`\n${results.length - failed.length}/${results.length} passed`)

    server.close()
    await disconnectDB()
    await replSet.stop()
    process.exit(failed.length ? 1 : 0)
  }

  return { models, call, check, finish }
}
