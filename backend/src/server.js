// src/server.js — Prince White Photography Studio API
import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import rateLimit from 'express-rate-limit'

import authRoutes from './routes/auth.routes.js'
import bookingRoutes from './routes/booking.routes.js'
import serviceRoutes from './routes/service.routes.js'
import galleryRoutes from './routes/gallery.routes.js'
import blogRoutes from './routes/blog.routes.js'
import inquiryRoutes from './routes/inquiry.routes.js'
import adminRoutes from './routes/admin.routes.js'
import availabilityRoutes from './routes/availability.routes.js'

const app = express()
const PORT = process.env.PORT || 5000

// ─── SECURITY MIDDLEWARE ──────────────────────────────────────────────────────
app.use(helmet())
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
}))

// ─── RATE LIMITING ────────────────────────────────────────────────────────────
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
})

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { error: 'Too many attempts, please try again later.' },
})

app.use('/api/auth', authLimiter)
app.use('/api', generalLimiter)

// ─── BODY PARSING ─────────────────────────────────────────────────────────────
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

// ─── ROUTES ───────────────────────────────────────────────────────────────────
app.use('/api/auth', authRoutes)
app.use('/api/bookings', bookingRoutes)
app.use('/api/services', serviceRoutes)
app.use('/api/gallery', galleryRoutes)
app.use('/api/blog', blogRoutes)
app.use('/api/inquiries', inquiryRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/availability', availabilityRoutes)

// ─── HEALTH CHECK ─────────────────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', studio: 'Prince White Photography Studio', timestamp: new Date().toISOString() })
})

// ─── 404 HANDLER ──────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' })
})

// ─── ERROR HANDLER ────────────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error(err.stack)
  const status = err.statusCode || 500
  const message = err.message || 'Internal server error'
  res.status(status).json({ error: message })
})

app.listen(PORT, () => {
  console.log(`\n🎬 Prince White Photography Studio API`)
  console.log(`   Running on http://localhost:${PORT}`)
  console.log(`   Environment: ${process.env.NODE_ENV}`)
})

export default app
