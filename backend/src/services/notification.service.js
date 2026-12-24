// src/services/notification.service.js
import nodemailer from 'nodemailer'
import twilio from 'twilio'
import { emailEnabled, env, whatsappEnabled } from '../config/env.js'

// ─── TRANSPORTS ──────────────────────────────────────────────────────────────
const transporter = (() => {
  if (!emailEnabled) return null
  try {
    return nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    })
  } catch (err) {
    console.warn(`⚠️  Email disabled — ${err.message}`)
    return null
  }
})()

// Built defensively: notifications are a side channel and must never prevent
// the API from starting.
const twilioClient = (() => {
  if (!whatsappEnabled) return null
  try {
    return twilio(env.TWILIO_ACCOUNT_SID, env.TWILIO_AUTH_TOKEN)
  } catch (err) {
    console.warn(`⚠️  Twilio disabled — ${err.message}`)
    return null
  }
})()

const sendEmail = async ({ to, subject, html }) => {
  if (!transporter) return console.warn(`✉️  SMTP not configured — skipped email to ${to}`)
  if (!to) return

  try {
    await transporter.sendMail({ from: env.EMAIL_FROM, to, subject, html })
    console.log(`📧 Email sent to ${to}`)
  } catch (err) {
    console.error('Email send failed:', err.message)
  }
}

const sendWhatsApp = async (body) => {
  if (!twilioClient) return

  try {
    await twilioClient.messages.create({
      body,
      from: env.TWILIO_WHATSAPP_FROM,
      to: env.ADMIN_WHATSAPP,
    })
    console.log('💬 WhatsApp notification sent')
  } catch (err) {
    console.error('WhatsApp send failed:', err.message)
  }
}

// ─── HELPERS ─────────────────────────────────────────────────────────────────

// Booking details come from user input and are interpolated into HTML email.
const escapeHtml = (value) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char],
  )

const naira = (amount) => `₦${Number(amount || 0).toLocaleString('en-NG')}`

const formatDate = (date) =>
  new Date(date).toLocaleDateString('en-NG', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC', // dates are stored at UTC midnight
  })

const shell = (inner) => `
  <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;max-width:600px;margin:0 auto;background:#0a0a0a;color:#fff;padding:32px;border-radius:8px;">
    ${inner}
  </div>`

const row = (label, value, accent = false) => `
  <tr>
    <td style="padding:8px 0;color:#999;border-bottom:1px solid #1f1f1f;">${escapeHtml(label)}</td>
    <td style="padding:8px 0;border-bottom:1px solid #1f1f1f;${accent ? 'color:#d4af37;font-weight:600;' : ''}">${escapeHtml(value)}</td>
  </tr>`

// ─── BOOKINGS ────────────────────────────────────────────────────────────────
export const notifyNewBooking = async (booking) => {
  const clientName = booking.user
    ? `${booking.user.firstName} ${booking.user.lastName}`
    : `${booking.guestFirstName ?? ''} ${booking.guestLastName ?? ''}`.trim()

  const date = formatDate(booking.scheduledDate)
  const serviceName = [booking.service?.name ?? 'Photography session', booking.package?.name]
    .filter(Boolean)
    .join(' — ')
  const time = `${booking.startTime} – ${booking.endTime}`

  await sendEmail({
    to: env.ADMIN_EMAIL,
    subject: `📸 New Booking #${booking.bookingRef} — ${serviceName}`,
    html: shell(`
      <h1 style="color:#d4af37;font-size:24px;margin:0 0 8px;">New Booking Received</h1>
      <p style="color:#999;margin:0 0 24px;">Prince White Photography Studio</p>
      <table style="width:100%;border-collapse:collapse;">
        ${row('Booking Ref', `#${booking.bookingRef}`, true)}
        ${row('Client', clientName)}
        ${row('Email', booking.guestEmail)}
        ${row('Phone', booking.guestPhone)}
        ${row('Service', serviceName)}
        ${row('Date', date)}
        ${row('Time', time)}
        ${row('Price', naira(booking.totalPrice), true)}
      </table>
      ${
        booking.notes
          ? `<div style="margin-top:16px;padding:12px;background:#141414;border-radius:4px;color:#ccc;"><strong>Notes:</strong> ${escapeHtml(booking.notes)}</div>`
          : ''
      }
    `),
  })

  await sendEmail({
    to: booking.guestEmail,
    subject: `✅ Booking Confirmed — ${serviceName} on ${date}`,
    html: shell(`
      <h1 style="color:#d4af37;font-size:24px;margin:0 0 8px;">Your Booking is Confirmed</h1>
      <p style="color:#999;margin:0 0 24px;">Thank you for booking with Prince White Photography Studio.</p>
      <div style="background:#141414;border:1px solid #222;border-radius:8px;padding:20px;margin-bottom:24px;">
        <p style="color:#999;font-size:12px;margin:0 0 4px;">BOOKING REFERENCE</p>
        <p style="color:#d4af37;font-size:28px;font-weight:700;letter-spacing:2px;margin:0;">#${escapeHtml(booking.bookingRef)}</p>
      </div>
      <table style="width:100%;border-collapse:collapse;">
        ${row('Service', serviceName)}
        ${row('Date', date)}
        ${row('Time', time)}
        ${row('Total', `${naira(booking.totalPrice)} (Pay at studio)`, true)}
      </table>
      <p style="margin-top:24px;color:#999;font-size:13px;">Please arrive 10 minutes before your session. To reschedule or cancel, contact us directly.</p>
      <p style="margin-top:16px;color:#d4af37;font-size:13px;">📞 ${escapeHtml(env.STUDIO_PHONE)}</p>
    `),
  })

  await sendWhatsApp(
    `📸 *New Booking — Prince White Studio*\n\n` +
      `Ref: *#${booking.bookingRef}*\n` +
      `Client: ${clientName}\n` +
      `Phone: ${booking.guestPhone}\n` +
      `Service: ${serviceName}\n` +
      `Date: ${date}\n` +
      `Time: ${time}\n` +
      `Price: ${naira(booking.totalPrice)}`,
  )
}

// ─── INQUIRIES ───────────────────────────────────────────────────────────────
export const notifyNewInquiry = async (inquiry) => {
  const name = `${inquiry.firstName} ${inquiry.lastName}`

  await sendEmail({
    to: env.ADMIN_EMAIL,
    subject: `📬 New Inquiry from ${name}`,
    html: shell(`
      <h1 style="color:#d4af37;font-size:22px;margin:0 0 16px;">New Inquiry</h1>
      <table style="width:100%;border-collapse:collapse;">
        ${row('From', name)}
        ${row('Email', inquiry.email)}
        ${inquiry.phone ? row('Phone', inquiry.phone) : ''}
        ${inquiry.service ? row('Service', inquiry.service) : ''}
        ${inquiry.subject ? row('Subject', inquiry.subject) : ''}
      </table>
      <div style="background:#141414;border-radius:6px;padding:16px;margin-top:16px;">
        <p style="color:#ccc;margin:0;white-space:pre-wrap;">${escapeHtml(inquiry.message)}</p>
      </div>
    `),
  })

  const preview = inquiry.message.slice(0, 200) + (inquiry.message.length > 200 ? '…' : '')
  await sendWhatsApp(
    `📬 *New Inquiry — Prince White Studio*\n\n` +
      `From: ${name}\n` +
      `Email: ${inquiry.email}\n` +
      `${inquiry.phone ? `Phone: ${inquiry.phone}\n` : ''}` +
      `${inquiry.service ? `Service: ${inquiry.service}\n` : ''}` +
      `\n"${preview}"`,
  )
}
