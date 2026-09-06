// src/routes/gallery.routes.js
import { Router } from 'express'
import multer from 'multer'
import { param } from 'express-validator'
import {
  adminGetCategories, createCategory, deleteCategory, deleteMedia, getCategories,
  getCategoryWithMedia, getFeaturedMedia, updateCategory, updateMedia, uploadMedia,
} from '../controllers/gallery.controller.js'
import { authenticate, requireAdmin } from '../middleware/auth.middleware.js'
import { validate } from '../middleware/validate.middleware.js'
import ApiError from '../utils/ApiError.js'

const ALLOWED_MIME = new Set([
  'image/jpeg', 'image/png', 'image/webp', 'image/avif',
  'video/mp4', 'video/quicktime', 'video/x-msvideo',
])

// Files are held in memory and streamed to Cloudinary by the controller, so the
// server never writes uploads to disk (Render's filesystem is ephemeral anyway).
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 100 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_MIME.has(file.mimetype)) {
      return cb(ApiError.badRequest(`Unsupported file type: ${file.mimetype}`))
    }
    cb(null, true)
  },
})

const router = Router()

// ─── PUBLIC ──────────────────────────────────────────────────────────────────
router.get('/categories', getCategories)
router.get('/featured', getFeaturedMedia)
router.get('/category/:slug', getCategoryWithMedia)

// ─── ADMIN ───────────────────────────────────────────────────────────────────
router.get('/admin/categories', authenticate, requireAdmin, adminGetCategories)
router.post('/categories', authenticate, requireAdmin, createCategory)
router.put('/categories/:id', authenticate, requireAdmin, [param('id').isMongoId()], validate, updateCategory)
router.delete('/categories/:id', authenticate, requireAdmin, [param('id').isMongoId()], validate, deleteCategory)

router.post('/upload', authenticate, requireAdmin, upload.single('file'), uploadMedia)
router.put('/media/:id', authenticate, requireAdmin, [param('id').isMongoId()], validate, updateMedia)
router.delete('/media/:id', authenticate, requireAdmin, [param('id').isMongoId()], validate, deleteMedia)

export default router
