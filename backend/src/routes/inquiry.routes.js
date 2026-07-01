// src/routes/inquiry.routes.js
import { Router } from 'express'
import { body } from 'express-validator'
import { submitInquiry, adminGetInquiries, markInquiryRead } from '../controllers/inquiry.controller.js'
import { authenticate, requireAdmin } from '../middleware/auth.middleware.js'

const router = Router()
router.post('/', [
  body('firstName').trim().notEmpty(),
  body('lastName').trim().notEmpty(),
  body('email').isEmail().normalizeEmail(),
  body('message').trim().isLength({ min: 10 }),
], submitInquiry)
router.get('/', authenticate, requireAdmin, adminGetInquiries)
router.put('/:id/read', authenticate, requireAdmin, markInquiryRead)
export default router
