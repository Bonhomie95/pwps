// src/controllers/availability.controller.js
import prisma from '../config/db.js'

export const getWorkingHours = async (req, res) => {
  const hours = await prisma.workingHours.findMany({ orderBy: { dayOfWeek: 'asc' } })
  res.json({ hours })
}

export const updateWorkingHours = async (req, res) => {
  const { hours } = req.body
  const updates = await Promise.all(
    hours.map(h => prisma.workingHours.upsert({
      where: { dayOfWeek: h.dayOfWeek },
      update: { isOpen: h.isOpen, openTime: h.openTime, closeTime: h.closeTime },
      create: h,
    }))
  )
  res.json({ hours: updates })
}

export const getBlockedDates = async (req, res) => {
  const blocked = await prisma.blockedDate.findMany({ orderBy: { date: 'asc' } })
  res.json({ blocked })
}

export const addBlockedDate = async (req, res) => {
  const { date, reason } = req.body
  const d = new Date(date); d.setHours(0, 0, 0, 0)
  const blocked = await prisma.blockedDate.create({ data: { date: d, reason } })
  res.status(201).json({ blocked })
}

export const removeBlockedDate = async (req, res) => {
  await prisma.blockedDate.delete({ where: { id: req.params.id } })
  res.json({ message: 'Date unblocked' })
}

export const getSlotPriceOverrides = async (req, res) => {
  const { date } = req.params
  const d = new Date(date); d.setHours(0, 0, 0, 0)
  const overrides = await prisma.slotPriceOverride.findMany({ where: { date: d } })
  res.json({ overrides })
}

export const setSlotPriceOverride = async (req, res) => {
  const { date, startTime, price, note } = req.body
  const d = new Date(date); d.setHours(0, 0, 0, 0)
  const override = await prisma.slotPriceOverride.upsert({
    where: { date_startTime: { date: d, startTime } },
    update: { price, note },
    create: { date: d, startTime, price, note },
  })
  res.json({ override })
}

export const deleteSlotPriceOverride = async (req, res) => {
  await prisma.slotPriceOverride.delete({ where: { id: req.params.id } })
  res.json({ message: 'Override removed' })
}
