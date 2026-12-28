// src/controllers/service.controller.js
import slugify from 'slugify'
import { Service } from '../models/index.js'
import ApiError from '../utils/ApiError.js'
import asyncHandler from '../utils/asyncHandler.js'

const toSlug = (name) => slugify(name, { lower: true, strict: true })

// Responses expose `_id` as `id`; map it back so an edited package keeps its identity
// and booking links that point at it keep working.
const toPackages = (packages) =>
  packages.map(({ id, ...rest }) => (id ? { ...rest, _id: id } : rest))

export const getServices = asyncHandler(async (req, res) => {
  const services = await Service.find({ isActive: true }).sort({ sortOrder: 1, name: 1 })
  res.json({ services: services.map((s) => s.toJSON()) })
})

export const getServiceBySlug = asyncHandler(async (req, res) => {
  const service = await Service.findOne({ slug: req.params.slug, isActive: true })
  if (!service) throw ApiError.notFound('Service not found')
  res.json({ service: service.toJSON() })
})

export const adminGetServices = asyncHandler(async (req, res) => {
  const services = await Service.find().sort({ sortOrder: 1, name: 1 })
  res.json({ services: services.map((s) => s.toJSON()) })
})

export const createService = asyncHandler(async (req, res) => {
  const { name, description, basePrice, sortOrder, isStudioShoot, packages = [] } = req.body

  const service = await Service.create({
    name,
    slug: toSlug(name),
    description: description || null,
    basePrice,
    sortOrder: Number(sortOrder) || 0,
    isStudioShoot,
    packages: toPackages(packages),
  })

  res.status(201).json({ service: service.toJSON() })
})

export const updateService = asyncHandler(async (req, res) => {
  const { name, description, basePrice, isActive, isStudioShoot, sortOrder, packages } = req.body

  const update = {}
  if (name !== undefined) {
    update.name = name
    update.slug = toSlug(name)
  }
  if (description !== undefined) update.description = description
  if (basePrice !== undefined) update.basePrice = Number(basePrice)
  if (isActive !== undefined) update.isActive = Boolean(isActive)
  if (isStudioShoot !== undefined) update.isStudioShoot = Boolean(isStudioShoot)
  if (sortOrder !== undefined) update.sortOrder = Number(sortOrder) || 0
  if (packages !== undefined) update.packages = toPackages(packages)

  // Load and save rather than findByIdAndUpdate, so the basePrice hook runs.
  const service = await Service.findById(req.params.id)
  if (!service) throw ApiError.notFound('Service not found')
  await service.set(update).save()

  res.json({ service: service.toJSON() })
})

/** Soft delete — bookings reference services, so they are deactivated, not removed. */
export const deleteService = asyncHandler(async (req, res) => {
  const service = await Service.findByIdAndUpdate(
    req.params.id,
    { isActive: false },
    { returnDocument: 'after' },
  )
  if (!service) throw ApiError.notFound('Service not found')

  res.json({ message: 'Service deactivated', service: service.toJSON() })
})
