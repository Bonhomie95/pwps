// src/controllers/service.controller.js
import { validationResult } from 'express-validator'
import slugify from 'slugify'
import prisma from '../config/db.js'

export const getServices = async (req, res) => {
  const services = await prisma.service.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: 'asc' },
  })
  res.json({ services })
}

export const getServiceBySlug = async (req, res) => {
  const service = await prisma.service.findUnique({ where: { slug: req.params.slug } })
  if (!service) return res.status(404).json({ error: 'Service not found' })
  res.json({ service })
}

export const adminGetServices = async (req, res) => {
  const services = await prisma.service.findMany({ orderBy: { sortOrder: 'asc' } })
  res.json({ services })
}

export const createService = async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) return res.status(422).json({ errors: errors.array() })
  const { name, description, basePrice, sortOrder } = req.body
  const slug = slugify(name, { lower: true, strict: true })
  const service = await prisma.service.create({ data: { name, slug, description, basePrice, sortOrder } })
  res.status(201).json({ service })
}

export const updateService = async (req, res) => {
  const { id } = req.params
  const { name, description, basePrice, isActive, sortOrder } = req.body
  const data = { description, basePrice, isActive, sortOrder }
  if (name) { data.name = name; data.slug = slugify(name, { lower: true, strict: true }) }
  const service = await prisma.service.update({ where: { id }, data })
  res.json({ service })
}

export const deleteService = async (req, res) => {
  const { id } = req.params
  await prisma.service.update({ where: { id }, data: { isActive: false } })
  res.json({ message: 'Service deactivated' })
}
