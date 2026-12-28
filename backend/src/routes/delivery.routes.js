// src/routes/delivery.routes.js
import { Router } from 'express'
import { body, param } from 'express-validator'
import {
  addPhoto, createDelivery, deleteDelivery, emailDelivery, getDeliveries, getDelivery,
  getDeliveryStatus, openDelivery, removePhoto, startUpload, updateDelivery,
} from '../controllers/delivery.controller.js'
import { authenticate, requireAdmin } from '../middleware/auth.middleware.js'
import { validate } from '../middleware/validate.middleware.js'

const router = Router()

// ─── CLIENT ──────────────────────────────────────────────────────────────────
router.get('/open/:token', getDeliveryStatus)
router.post(
  '/open/:token',
  [body('code').isString().trim().notEmpty().withMessage('Please enter your access code')],
  validate,
  openDelivery,
)

// ─── ADMIN ───────────────────────────────────────────────────────────────────
router.use('/admin', authenticate, requireAdmin)

const isId = param('id').isMongoId()
const deliveryRules = [
  body('title').trim().notEmpty().withMessage('Give the gallery a title'),
  body('clientName').trim().notEmpty().withMessage('Enter the client’s name'),
  body('clientEmail').optional({ values: 'falsy' }).isEmail().withMessage('Enter a valid email'),
  body('clientPhone').optional({ values: 'falsy' }).trim().isLength({ max: 40 }),
  body('expiresOn').optional({ values: 'falsy' }).isISO8601({ strict: true }).matches(/^\d{4}-\d{2}-\d{2}$/).withMessage('Choose a date'),
]

router.get('/admin', getDeliveries)
router.post('/admin', deliveryRules, validate, createDelivery)
router.get('/admin/:id', [isId], validate, getDelivery)
router.put('/admin/:id', [isId, ...deliveryRules], validate, updateDelivery)
router.delete('/admin/:id', [isId], validate, deleteDelivery)
router.post('/admin/:id/email', [isId], validate, emailDelivery)
router.post('/admin/:id/uploads', [isId], validate, startUpload)
router.post(
  '/admin/:id/photos',
  [
    isId,
    body('publicId').isString().isLength({ max: 200 }),
    body('name').isString().isLength({ min: 1, max: 255 }),
    body('format').isIn(['jpg', 'png', 'webp']),
    body(['version', 'bytes', 'width', 'height']).isInt({ min: 0 }).toInt(),
  ],
  validate,
  addPhoto,
)
router.delete('/admin/:id/photos/:photoId', [isId, param('photoId').isMongoId()], validate, removePhoto)

export default router
