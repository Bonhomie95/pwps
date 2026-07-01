// src/routes/service.routes.js
import { Router } from 'express'
import { getServices, getServiceBySlug, adminGetServices, createService, updateService, deleteService } from '../controllers/service.controller.js'
import { authenticate, requireAdmin } from '../middleware/auth.middleware.js'

const router = Router()
router.get('/', getServices)
router.get('/admin/all', authenticate, requireAdmin, adminGetServices)
router.get('/:slug', getServiceBySlug)
router.post('/', authenticate, requireAdmin, createService)
router.put('/:id', authenticate, requireAdmin, updateService)
router.delete('/:id', authenticate, requireAdmin, deleteService)
export default router
