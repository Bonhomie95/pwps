// src/config/env.js — validated, typed environment configuration.
// Fails fast at boot instead of surfacing `undefined` deep inside a request.
import 'dotenv/config'
import { z } from 'zod'

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5050),

  // Comma-separated list so preview deploys can be allowed alongside production.
  FRONTEND_URL: z.string().default('http://localhost:5173'),

  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),

  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  JWT_EXPIRES_IN: z.string().default('7d'),

  CLOUDINARY_CLOUD_NAME: z.string().optional(),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),

  // Used instead of SMTP when set. Render's free plan blocks the mail ports.
  BREVO_API_KEY: z.string().optional(),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  EMAIL_FROM: z.string().default('Prince White Studio <noreply@princewhitestudio.com>'),
  ADMIN_EMAIL: z.string().email().optional(),

  TWILIO_ACCOUNT_SID: z.string().optional(),
  TWILIO_AUTH_TOKEN: z.string().optional(),
  TWILIO_WHATSAPP_FROM: z.string().optional(),
  ADMIN_WHATSAPP: z.string().optional(),

  // Where links in emails and messages point.
  SITE_URL: z.string().url().default('https://www.princewhite.art').transform((url) => url.replace(/\/$/, '')),
  // Only used until a phone number is saved in Admin → Settings.
  STUDIO_PHONE: z.string().default('+234 000 000 0000'),

  // Seed credentials — never hard-code these in the repo.
  SEED_ADMIN_EMAIL: z.string().email().default('admin@princewhitestudio.com'),
  SEED_ADMIN_PASSWORD: z.string().optional(),
})

const parsed = schema.safeParse(process.env)

if (!parsed.success) {
  const issues = parsed.error.issues.map((i) => `  • ${i.path.join('.')}: ${i.message}`).join('\n')
  console.error(`\n❌ Invalid environment configuration:\n${issues}\n`)
  process.exit(1)
}

export const env = parsed.data

export const isProd = env.NODE_ENV === 'production'

/** Origins allowed to call the API, parsed from the comma-separated FRONTEND_URL. */
export const allowedOrigins = env.FRONTEND_URL.split(',')
  .map((o) => o.trim().replace(/\/$/, ''))
  .filter(Boolean)

export const cloudinaryEnabled = Boolean(
  env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET,
)

export const emailEnabled = Boolean(
  env.BREVO_API_KEY || (env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS),
)

// Twilio throws at construction time on a malformed SID, which would take the
// whole API down at boot. A placeholder value is treated as "not configured".
export const whatsappEnabled = Boolean(
  env.TWILIO_ACCOUNT_SID?.startsWith('AC') &&
    env.TWILIO_AUTH_TOKEN &&
    env.TWILIO_WHATSAPP_FROM &&
    env.ADMIN_WHATSAPP,
)
