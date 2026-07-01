// src/controllers/admin.controller.js
import prisma from '../config/db.js'

export const getDashboardStats = async (req, res) => {
  const today = new Date(); today.setHours(0, 0, 0, 0)
  const tomorrow = new Date(today); tomorrow.setDate(tomorrow.getDate() + 1)
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1)

  const [
    todayBookings,
    upcomingBookings,
    monthBookings,
    totalClients,
    unreadInquiries,
    recentBookings,
  ] = await Promise.all([
    prisma.booking.count({ where: { scheduledDate: { gte: today, lt: tomorrow }, status: 'CONFIRMED' } }),
    prisma.booking.count({ where: { scheduledDate: { gte: tomorrow }, status: 'CONFIRMED' } }),
    prisma.booking.findMany({ where: { scheduledDate: { gte: monthStart }, status: { in: ['CONFIRMED', 'COMPLETED'] } }, select: { totalPrice: true } }),
    prisma.user.count({ where: { role: 'CLIENT' } }),
    prisma.inquiry.count({ where: { isRead: false } }),
    prisma.booking.findMany({
      take: 10,
      orderBy: { createdAt: 'desc' },
      include: { service: true },
    }),
  ])

  const monthRevenue = monthBookings.reduce((sum, b) => sum + Number(b.totalPrice), 0)
  res.json({ stats: { todayBookings, upcomingBookings, monthRevenue, totalClients, unreadInquiries }, recentBookings })
}

export const getSettings = async (req, res) => {
  const settings = await prisma.siteSetting.findMany()
  const map = Object.fromEntries(settings.map(s => [s.key, s.value]))
  res.json({ settings: map })
}

export const updateSettings = async (req, res) => {
  const { settings } = req.body
  const updates = await Promise.all(
    Object.entries(settings).map(([key, value]) =>
      prisma.siteSetting.upsert({
        where: { key },
        update: { value },
        create: { key, value },
      })
    )
  )
  res.json({ message: 'Settings updated', count: updates.length })
}
