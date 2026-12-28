// src/controllers/availability.controller.js
import { BlockedDate, SlotPriceOverride, WorkingHours } from '../models/index.js'
import ApiError from '../utils/ApiError.js'
import asyncHandler from '../utils/asyncHandler.js'
import { startOfUTCDay } from '../utils/date.js'

// ─── WORKING HOURS ───────────────────────────────────────────────────────────
export const getWorkingHours = asyncHandler(async (req, res) => {
  const hours = await WorkingHours.find().sort({ dayOfWeek: 1 })
  res.json({ hours: hours.map((h) => h.toJSON()) })
})

export const updateWorkingHours = asyncHandler(async (req, res) => {
  const { hours } = req.body
  if (!Array.isArray(hours)) throw ApiError.badRequest('`hours` must be an array')

  const operations = hours.map((h) => {
    const dayOfWeek = Number(h.dayOfWeek)
    if (!Number.isInteger(dayOfWeek) || dayOfWeek < 0 || dayOfWeek > 6) {
      throw ApiError.badRequest(`Invalid dayOfWeek: ${h.dayOfWeek}`)
    }
    return {
      updateOne: {
        filter: { dayOfWeek },
        update: {
          $set: {
            isOpen: Boolean(h.isOpen),
            openTime: h.openTime,
            closeTime: h.closeTime,
          },
        },
        upsert: true,
      },
    }
  })

  if (operations.length) await WorkingHours.bulkWrite(operations)

  const updated = await WorkingHours.find().sort({ dayOfWeek: 1 })
  res.json({ hours: updated.map((h) => h.toJSON()) })
})

// ─── BLOCKED DATES ───────────────────────────────────────────────────────────
export const getBlockedDates = asyncHandler(async (req, res) => {
  const blocked = await BlockedDate.find().sort({ date: 1 })
  res.json({ blocked: blocked.map((b) => b.toJSON()) })
})

export const addBlockedDate = asyncHandler(async (req, res) => {
  const date = startOfUTCDay(req.body.date)
  if (!date) throw ApiError.badRequest('Invalid date')

  // Idempotent: blocking an already-blocked date just updates the reason.
  const blocked = await BlockedDate.findOneAndUpdate(
    { date },
    { $set: { reason: req.body.reason || null }, $setOnInsert: { date } },
    { returnDocument: 'after', upsert: true, setDefaultsOnInsert: true },
  )

  res.status(201).json({ blocked: blocked.toJSON() })
})

export const removeBlockedDate = asyncHandler(async (req, res) => {
  const blocked = await BlockedDate.findByIdAndDelete(req.params.id)
  if (!blocked) throw ApiError.notFound('Blocked date not found')
  res.json({ message: 'Date unblocked' })
})

// ─── SLOT PRICE OVERRIDES ────────────────────────────────────────────────────
export const getSlotPriceOverrides = asyncHandler(async (req, res) => {
  const date = startOfUTCDay(req.params.date)
  if (!date) throw ApiError.badRequest('Invalid date')

  const overrides = await SlotPriceOverride.find({ date }).sort({ startTime: 1 })
  res.json({ overrides: overrides.map((o) => o.toJSON()) })
})

export const setSlotPriceOverride = asyncHandler(async (req, res) => {
  const { startTime, price, note } = req.body

  const date = startOfUTCDay(req.body.date)
  if (!date) throw ApiError.badRequest('Invalid date')
  if (!/^\d{2}:00$/.test(String(startTime ?? ''))) {
    throw ApiError.badRequest('startTime must be an hour, e.g. "13:00"')
  }
  if (!Number.isFinite(Number(price)) || Number(price) < 0) {
    throw ApiError.badRequest('Price must be a positive number')
  }

  const override = await SlotPriceOverride.findOneAndUpdate(
    { date, startTime },
    { $set: { price: Number(price), note: note || null } },
    { returnDocument: 'after', upsert: true, setDefaultsOnInsert: true },
  )

  res.json({ override: override.toJSON() })
})

export const deleteSlotPriceOverride = asyncHandler(async (req, res) => {
  const override = await SlotPriceOverride.findByIdAndDelete(req.params.id)
  if (!override) throw ApiError.notFound('Override not found')
  res.json({ message: 'Override removed' })
})
