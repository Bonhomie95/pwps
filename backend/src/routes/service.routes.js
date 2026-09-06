// src/routes/service.routes.js
import { Router } from 'express'
import { body, param } from 'express-validator'
import {
  adminGetServices, createService, deleteService, getServiceBySlug, getServices, updateService,
} from '../controllers/service.controller.js'
import { authenticate, requireAdmin } from '../middleware/auth.middleware.js'
import { validate } from '../middleware/validate.middleware.js'

const router = Router()

router.get('/', getServices)
// Registered before "/:slug" so "admin" is not read as a slug.
router.get('/admin/all', authenticate, requireAdmin, adminGetServices)
router.get('/:slug', getServiceBySlug)

router.post(
  '/',
  authenticate,
  requireAdmin,
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('basePrice').isFloat({ min: 0 }).withMessage('Base price must be a positive number'),
    body('sortOrder').optional().isInt(),
  ],
  validate,
  createService,
)

router.put(
  '/:id',
  authenticate,
  requireAdmin,
  [
    param('id').isMongoId(),
    body('name').optional().trim().notEmpty(),
    body('basePrice').optional().isFloat({ min: 0 }),
  ],
  validate,
  updateService,
)

router.delete('/:id', authenticate, requireAdmin, [param('id').isMongoId()], validate, deleteService)

export default router
