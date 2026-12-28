// src/controllers/extra.controller.js — additional services offered while booking.
import { Extra } from '../models/index.js'
import ApiError from '../utils/ApiError.js'
import asyncHandler from '../utils/asyncHandler.js'

const list = (filter) => Extra.find(filter).sort({ sortOrder: 1, name: 1 })

export const getExtras = asyncHandler(async (req, res) => {
  res.json({ extras: await list({ isActive: true }) })
})

export const adminGetExtras = asyncHandler(async (req, res) => {
  res.json({ extras: await list({}) })
})

const fields = ({ name, description, price, isActive, sortOrder }) => ({
  name, description, price, isActive, sortOrder,
})

export const createExtra = asyncHandler(async (req, res) => {
  res.status(201).json({ extra: await Extra.create(fields(req.body)) })
})

export const updateExtra = asyncHandler(async (req, res) => {
  const extra = await Extra.findByIdAndUpdate(req.params.id, fields(req.body), {
    returnDocument: 'after',
    runValidators: true,
  })
  if (!extra) throw ApiError.notFound('Extra not found')
  res.json({ extra })
})

/** Safe to delete outright: bookings keep their own copy of the extras they bought. */
export const deleteExtra = asyncHandler(async (req, res) => {
  const extra = await Extra.findByIdAndDelete(req.params.id)
  if (!extra) throw ApiError.notFound('Extra not found')
  res.json({ message: 'Extra deleted' })
})
