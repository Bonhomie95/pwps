// src/routes/gallery.routes.js
import { Router } from 'express'
import multer from 'multer'
import { CloudinaryStorage } from 'multer-storage-cloudinary'
import { v2 as cloudinary } from 'cloudinary'
import {
  getCategories, adminGetCategories, getCategoryWithMedia, getFeaturedMedia,
  uploadMedia, deleteMedia, updateMedia, createCategory, updateCategory,
} from '../controllers/gallery.controller.js'
import { authenticate, requireAdmin } from '../middleware/auth.middleware.js'

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
})

const storage = new CloudinaryStorage({
  cloudinary,
  params: async (req, file) => ({
    folder: 'pwps/gallery',
    resource_type: file.mimetype.startsWith('video') ? 'video' : 'image',
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp', 'mp4', 'mov', 'avi'],
    transformation: file.mimetype.startsWith('video')
      ? [{ quality: 'auto', fetch_format: 'auto' }]
      : [{ quality: 'auto', fetch_format: 'auto', width: 2000, crop: 'limit' }],
  }),
})
const upload = multer({ storage, limits: { fileSize: 100 * 1024 * 1024 } })

const router = Router()
router.get('/categories', getCategories)                                           // public — active only
router.get('/admin/categories', authenticate, requireAdmin, adminGetCategories)    // admin — all
router.get('/featured', getFeaturedMedia)
router.get('/category/:slug', getCategoryWithMedia)
router.post('/categories', authenticate, requireAdmin, createCategory)
router.put('/categories/:id', authenticate, requireAdmin, updateCategory)
router.post('/upload', authenticate, requireAdmin, upload.single('file'), uploadMedia)
router.put('/media/:id', authenticate, requireAdmin, updateMedia)
router.delete('/media/:id', authenticate, requireAdmin, deleteMedia)
export default router
