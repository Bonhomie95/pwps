// src/routes/inquiry.routes.js
import { Router } from 'express'
import { body, param } from 'express-validator'
import {
  adminGetInquiries, deleteInquiry, markInquiryRead, submitInquiry,
} from '../controllers/inquiry.controller.js'
import { authenticate, requireAdmin } from '../middleware/auth.middleware.js'
import { validate } from '../middleware/validate.middleware.js'

const router = Router()

router.post(
  '/',
  [
    body('firstName').trim().notEmpty().withMessage('First name is required'),
    body('lastName').trim().notEmpty().withMessage('Last name is required'),
    body('email').isEmail().normalizeEmail().withMessage('A valid email is required'),
    body('message').trim().isLength({ min: 10, max: 5000 }).withMessage('Please write at least 10 characters'),
    body('phone').optional({ values: 'falsy' }).trim(),
    body('subject').optional({ values: 'falsy' }).trim(),
    body('service').optional({ values: 'falsy' }).trim(),
  ],
  validate,
  submitInquiry,
)

router.get('/', authenticate, requireAdmin, adminGetInquiries)
router.put('/:id/read', authenticate, requireAdmin, [param('id').isMongoId()], validate, markInquiryRead)
router.delete('/:id', authenticate, requireAdmin, [param('id').isMongoId()], validate, deleteInquiry)

export default router
