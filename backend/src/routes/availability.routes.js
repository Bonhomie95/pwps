// src/routes/availability.routes.js
import { Router } from 'express'
import {
  getWorkingHours, updateWorkingHours, getBlockedDates, addBlockedDate,
  removeBlockedDate, getSlotPriceOverrides, setSlotPriceOverride, deleteSlotPriceOverride,
} from '../controllers/availability.controller.js'
import { authenticate, requireAdmin } from '../middleware/auth.middleware.js'

const router = Router()
router.get('/hours', getWorkingHours)
router.put('/hours', authenticate, requireAdmin, updateWorkingHours)
router.get('/blocked', getBlockedDates)
router.post('/blocked', authenticate, requireAdmin, addBlockedDate)
router.delete('/blocked/:id', authenticate, requireAdmin, removeBlockedDate)
router.get('/price-overrides/:date', authenticate, requireAdmin, getSlotPriceOverrides)
router.post('/price-overrides', authenticate, requireAdmin, setSlotPriceOverride)
router.delete('/price-overrides/:id', authenticate, requireAdmin, deleteSlotPriceOverride)
export default router
