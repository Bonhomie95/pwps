// src/routes/admin.routes.js
import { Router } from 'express'
import {
  getDashboardStats, getPerformance, getPublicSettings, getSettings, updateSettings,
} from '../controllers/admin.controller.js'
import { authenticate, requireAdmin } from '../middleware/auth.middleware.js'

const router = Router()

// Public studio details (phone, socials) used by the footer and contact page.
router.get('/public-settings', getPublicSettings)

router.get('/dashboard', authenticate, requireAdmin, getDashboardStats)
router.get('/performance', authenticate, requireAdmin, getPerformance)
router.get('/settings', authenticate, requireAdmin, getSettings)
router.put('/settings', authenticate, requireAdmin, updateSettings)

export default router
