// src/routes/service.routes.js
import { Router } from 'express'
import { body, param } from 'express-validator'
import {
  adminGetServices, createService, deleteService, getServiceBySlug, getServices, updateService,
} from '../controllers/service.controller.js'
import { authenticate, requireAdmin } from '../middleware/auth.middleware.js'
import { validate } from '../middleware/validate.middleware.js'

const router = Router()

const packageRules = [
  body('isStudioShoot').optional().isBoolean({ strict: true }),
  body('packages').optional().isArray().withMessage('Packages must be a list'),
  body('packages.*.id').optional().isMongoId(),
  body('packages.*.name').trim().notEmpty().withMessage('Every package needs a name'),
  body('packages.*.price').isFloat({ min: 0 }).withMessage('Every package needs a price'),
  body(['packages.*.editedPhotos', 'packages.*.outfits', 'packages.*.coverageHours'])
    .optional({ values: 'null' })
    .isFloat({ gt: 0 })
    .withMessage('Pictures, outfits and hours must be above zero, or blank if they don’t apply'),
  body(['packages.*.includes', 'packages.*.benefits']).optional().isArray(),
]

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
    // With packages, the base price is derived from the cheapest one.
    body('basePrice')
      .if((_value, { req }) => !req.body.packages?.length)
      .isFloat({ min: 0 })
      .withMessage('Base price must be a positive number'),
    body('sortOrder').optional().isInt(),
    ...packageRules,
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
    ...packageRules,
  ],
  validate,
  updateService,
)

router.delete('/:id', authenticate, requireAdmin, [param('id').isMongoId()], validate, deleteService)

export default router
