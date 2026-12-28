// src/controllers/inquiry.controller.js
import { Inquiry } from '../models/index.js'
import { notifyNewInquiry } from '../services/notification.service.js'
import ApiError from '../utils/ApiError.js'
import asyncHandler from '../utils/asyncHandler.js'

export const submitInquiry = asyncHandler(async (req, res) => {
  const { firstName, lastName, email, phone, subject, message, service } = req.body

  const inquiry = await Inquiry.create({
    firstName,
    lastName,
    email,
    phone: phone || null,
    subject: subject || null,
    message,
    service: service || null,
  })

  notifyNewInquiry(inquiry).catch((err) => console.error('Notification failed:', err.message))

  res.status(201).json({ message: 'Thank you! We will get back to you shortly.' })
})

export const adminGetInquiries = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1)
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20))

  const filter = {}
  if (req.query.isRead !== undefined) filter.isRead = req.query.isRead === 'true'

  const [inquiries, total, unreadCount] = await Promise.all([
    Inquiry.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Inquiry.countDocuments(filter),
    Inquiry.countDocuments({ isRead: false }),
  ])

  res.json({
    inquiries: inquiries.map((i) => i.toJSON()),
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / limit)),
    unreadCount,
  })
})

export const markInquiryRead = asyncHandler(async (req, res) => {
  const inquiry = await Inquiry.findByIdAndUpdate(
    req.params.id,
    { isRead: req.body?.isRead === false ? false : true },
    { returnDocument: 'after' },
  )
  if (!inquiry) throw ApiError.notFound('Inquiry not found')

  res.json({ inquiry: inquiry.toJSON() })
})

export const deleteInquiry = asyncHandler(async (req, res) => {
  const inquiry = await Inquiry.findByIdAndDelete(req.params.id)
  if (!inquiry) throw ApiError.notFound('Inquiry not found')
  res.json({ message: 'Inquiry deleted' })
})
