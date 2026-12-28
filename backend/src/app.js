// src/app.js — Express application, with no side effects on import.
// Kept separate from server.js so it can be imported by tests without opening
// a port or a database connection.
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import mongoose from 'mongoose'
import rateLimit from 'express-rate-limit'
import multer from 'multer'

import { allowedOrigins, isProd } from './config/env.js'
import { errorHandler, notFound } from './middleware/error.middleware.js'
import ApiError from './utils/ApiError.js'

import adminRoutes from './routes/admin.routes.js'
import authRoutes from './routes/auth.routes.js'
import availabilityRoutes from './routes/availability.routes.js'
import blogRoutes from './routes/blog.routes.js'
import bookingRoutes from './routes/booking.routes.js'
import deliveryRoutes from './routes/delivery.routes.js'
import extraRoutes from './routes/extra.routes.js'
import galleryRoutes from './routes/gallery.routes.js'
import inquiryRoutes from './routes/inquiry.routes.js'
import serviceRoutes from './routes/service.routes.js'

const app = express()

// Render terminates TLS at its proxy. Without this, express-rate-limit buckets
// every visitor under the proxy's IP and req.secure is always false.
app.set('trust proxy', 1)
app.disable('x-powered-by')

// ─── SECURITY ────────────────────────────────────────────────────────────────
app.use(
  helmet({
    // The API serves JSON only; images are delivered from Cloudinary to a
    // separately-hosted frontend, so cross-origin reads must not be blocked.
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: isProd ? undefined : false,
  }),
)

app.use(
  cors({
    origin(origin, callback) {
      // Same-origin/server-to-server requests send no Origin header.
      if (!origin) return callback(null, true)
      if (allowedOrigins.includes(origin.replace(/\/$/, ''))) return callback(null, true)
      return callback(ApiError.forbidden(`Origin not allowed: ${origin}`))
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  }),
)

// ─── BODY PARSING ────────────────────────────────────────────────────────────
app.use(express.json({ limit: '2mb' }))
app.use(express.urlencoded({ extended: true, limit: '2mb' }))

// ─── HEALTH ──────────────────────────────────────────────────────────────────
// Declared before the rate limiters so uptime pings can never exhaust a bucket.
app.get('/api/health', (req, res) => {
  const dbState = mongoose.connection.readyState // 1 = connected
  res.status(dbState === 1 ? 200 : 503).json({
    status: dbState === 1 ? 'ok' : 'degraded',
    studio: 'Prince White Photography Studio',
    database: ['disconnected', 'connected', 'connecting', 'disconnecting'][dbState] ?? 'unknown',
    timestamp: new Date().toISOString(),
  })
})

// ─── RATE LIMITING ───────────────────────────────────────────────────────────
const limiter = (windowMinutes, max, message, options) =>
  rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    max,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: message },
    ...options,
  })

// Credential endpoints get a tight budget; reads get a generous one.
app.use('/api/auth/login', limiter(15, 10, 'Too many attempts. Please try again in 15 minutes.'))
app.use('/api/auth/register', limiter(60, 5, 'Too many accounts created. Please try again later.'))
// POST only: the studio reads and answers enquiries at the same address.
app.post('/api/inquiries', limiter(60, 10, 'Too many messages sent. Please try again later.'))
app.post('/api/bookings/ref/:ref/move', limiter(60, 10, 'Too many attempts. Please try again in an hour.'))
app.use(
  '/api',
  limiter(15, 300, 'Too many requests. Please slow down.', {
    // Uploading one client's gallery takes hundreds of small requests, and every one of
    // these addresses already needs an admin sign-in.
    skip: (req) => req.path.startsWith('/deliveries/admin'),
  }),
)

// ─── ROUTES ──────────────────────────────────────────────────────────────────
app.use('/api/auth', authRoutes)
app.use('/api/bookings', bookingRoutes)
app.use('/api/services', serviceRoutes)
app.use('/api/extras', extraRoutes)
app.use('/api/gallery', galleryRoutes)
app.use('/api/deliveries', deliveryRoutes)
app.use('/api/blog', blogRoutes)
app.use('/api/inquiries', inquiryRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/availability', availabilityRoutes)

// ─── UPLOAD ERRORS ───────────────────────────────────────────────────────────
// Express identifies error middleware by its four-argument signature.
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE' ? 'File is larger than the 100MB limit' : err.message
    return next(ApiError.badRequest(message))
  }
  return next(err)
})

app.use(notFound)
app.use(errorHandler)

export default app
