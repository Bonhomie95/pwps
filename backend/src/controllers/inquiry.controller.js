// src/controllers/inquiry.controller.js
import prisma from '../config/db.js'
import { notifyNewInquiry } from '../services/notification.service.js'

export const submitInquiry = async (req, res) => {
  const { firstName, lastName, email, phone, subject, message, service } = req.body
  try {
    const inquiry = await prisma.inquiry.create({
      data: { firstName, lastName, email, phone, subject, message, service },
    })
    notifyNewInquiry(inquiry).catch(console.error)
    res.status(201).json({ message: 'Thank you! We will get back to you shortly.' })
  } catch (err) {
    res.status(500).json({ error: 'Failed to submit inquiry' })
  }
}

export const adminGetInquiries = async (req, res) => {
  const { isRead, page = 1, limit = 20 } = req.query
  const where = {}
  if (isRead !== undefined) where.isRead = isRead === 'true'
  const [inquiries, total] = await Promise.all([
    prisma.inquiry.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: Number(limit),
    }),
    prisma.inquiry.count({ where }),
  ])
  res.json({
    inquiries,
    total,
    unreadCount: await prisma.inquiry.count({ where: { isRead: false } }),
  })
}

export const markInquiryRead = async (req, res) => {
  const inquiry = await prisma.inquiry.update({
    where: { id: req.params.id },
    data: { isRead: true },
  })
  res.json({ inquiry })
}
