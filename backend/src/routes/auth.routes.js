// src/routes/auth.routes.js
import { Router } from 'express'
import { body } from 'express-validator'
import { register, login, getProfile, updateProfile, changePassword } from '../controllers/auth.controller.js'
import { authenticate } from '../middleware/auth.middleware.js'

const router = Router()

router.post('/register', [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 8 }),
  body('firstName').trim().notEmpty(),
  body('lastName').trim().notEmpty(),
], register)

router.post('/login', [
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty(),
], login)

router.get('/me', authenticate, getProfile)
router.put('/me', authenticate, updateProfile)
router.put('/me/password', authenticate, changePassword)

export default router
