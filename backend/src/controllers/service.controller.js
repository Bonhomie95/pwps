// src/controllers/service.controller.js
import slugify from 'slugify'
import { Service } from '../models/index.js'
import ApiError from '../utils/ApiError.js'
import asyncHandler from '../utils/asyncHandler.js'

const toSlug = (name) => slugify(name, { lower: true, strict: true })

export const getServices = asyncHandler(async (req, res) => {
  const services = await Service.find({ isActive: true }).sort({ sortOrder: 1, name: 1 })
  res.json({ services: services.map((s) => s.toJSON()) })
})

export const getServiceBySlug = asyncHandler(async (req, res) => {
  const service = await Service.findOne({ slug: req.params.slug })
  if (!service) throw ApiError.notFound('Service not found')
  res.json({ service: service.toJSON() })
})

export const adminGetServices = asyncHandler(async (req, res) => {
  const services = await Service.find().sort({ sortOrder: 1, name: 1 })
  res.json({ services: services.map((s) => s.toJSON()) })
})

export const createService = asyncHandler(async (req, res) => {
  const { name, description, basePrice, sortOrder } = req.body

  const service = await Service.create({
    name,
    slug: toSlug(name),
    description: description || null,
    basePrice: Number(basePrice),
    sortOrder: Number(sortOrder) || 0,
  })

  res.status(201).json({ service: service.toJSON() })
})

export const updateService = asyncHandler(async (req, res) => {
  const { name, description, basePrice, isActive, sortOrder } = req.body

  const update = {}
  if (name !== undefined) {
    update.name = name
    update.slug = toSlug(name)
  }
  if (description !== undefined) update.description = description
  if (basePrice !== undefined) update.basePrice = Number(basePrice)
  if (isActive !== undefined) update.isActive = Boolean(isActive)
  if (sortOrder !== undefined) update.sortOrder = Number(sortOrder) || 0

  const service = await Service.findByIdAndUpdate(req.params.id, update, {
    new: true,
    runValidators: true,
  })
  if (!service) throw ApiError.notFound('Service not found')

  res.json({ service: service.toJSON() })
})

/** Soft delete — bookings reference services, so they are deactivated, not removed. */
export const deleteService = asyncHandler(async (req, res) => {
  const service = await Service.findByIdAndUpdate(
    req.params.id,
    { isActive: false },
    { new: true },
  )
  if (!service) throw ApiError.notFound('Service not found')

  res.json({ message: 'Service deactivated', service: service.toJSON() })
})
