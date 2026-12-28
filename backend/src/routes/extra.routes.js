// src/routes/extra.routes.js
import { Router } from 'express'
import { body, param } from 'express-validator'
import {
  adminGetExtras, createExtra, deleteExtra, getExtras, updateExtra,
} from '../controllers/extra.controller.js'
import { authenticate, requireAdmin } from '../middleware/auth.middleware.js'
import { validate } from '../middleware/validate.middleware.js'

const router = Router()

const extraRules = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('description').optional({ values: 'null' }).trim().isLength({ max: 300 }),
  body('price').isFloat({ min: 0 }).toFloat().withMessage('Enter a price'),
  body('isActive').optional().isBoolean().toBoolean(),
  body('sortOrder').optional().isInt().toInt(),
]

router.get('/', getExtras)

router.use(authenticate, requireAdmin)
router.get('/admin/all', adminGetExtras)
router.post('/', extraRules, validate, createExtra)
router.put('/:id', [param('id').isMongoId(), ...extraRules], validate, updateExtra)
router.delete('/:id', [param('id').isMongoId()], validate, deleteExtra)

export default router
