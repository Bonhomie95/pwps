// src/routes/availability.routes.js
import { Router } from 'express'
import { param } from 'express-validator'
import {
  addBlockedDate, deleteSlotPriceOverride, getBlockedDates, getSlotPriceOverrides,
  getWorkingHours, removeBlockedDate, setSlotPriceOverride, updateWorkingHours,
} from '../controllers/availability.controller.js'
import { authenticate, requireAdmin } from '../middleware/auth.middleware.js'
import { validate } from '../middleware/validate.middleware.js'

const router = Router()

// ─── PUBLIC (the booking page needs these) ───────────────────────────────────
router.get('/hours', getWorkingHours)
router.get('/blocked', getBlockedDates)

// ─── ADMIN ───────────────────────────────────────────────────────────────────
router.put('/hours', authenticate, requireAdmin, updateWorkingHours)
router.post('/blocked', authenticate, requireAdmin, addBlockedDate)
router.delete('/blocked/:id', authenticate, requireAdmin, [param('id').isMongoId()], validate, removeBlockedDate)

router.get('/price-overrides/:date', authenticate, requireAdmin, getSlotPriceOverrides)
router.post('/price-overrides', authenticate, requireAdmin, setSlotPriceOverride)
router.delete('/price-overrides/:id', authenticate, requireAdmin, [param('id').isMongoId()], validate, deleteSlotPriceOverride)

export default router
