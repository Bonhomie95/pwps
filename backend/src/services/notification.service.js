// src/services/notification.service.js
import nodemailer from 'nodemailer'
import addressparser from 'nodemailer/lib/addressparser/index.js'
import twilio from 'twilio'
import { emailEnabled, env, whatsappEnabled } from '../config/env.js'
import { SiteSetting } from '../models/index.js'

// ─── TRANSPORTS ──────────────────────────────────────────────────────────────

// The studio waits for this when it sends a receipt. Without a limit, a host that blocks
// the mail ports keeps it waiting for minutes.
const EMAIL_TIMEOUT = 10_000

const transporter = (() => {
  if (!emailEnabled || env.BREVO_API_KEY) return null
  try {
    return nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
      connectionTimeout: EMAIL_TIMEOUT,
      greetingTimeout: EMAIL_TIMEOUT,
      socketTimeout: EMAIL_TIMEOUT,
    })
  } catch (err) {
    console.warn(`⚠️  Email disabled — ${err.message}`)
    return null
  }
})()

/** Brevo takes email over the web, so it also works where the mail ports are blocked. */
const sendWithBrevo = async ({ to, subject, html }) => {
  const [{ name, address }] = addressparser(env.EMAIL_FROM)
  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': env.BREVO_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sender: { name: name || undefined, email: address },
      to: [{ email: to }],
      subject: subject.replace(/[{}]/g, ''), // Brevo fills in {{ … }}, and names are typed by clients
      htmlContent: html,
    }),
    signal: AbortSignal.timeout(EMAIL_TIMEOUT),
  })
  if (!response.ok) throw new Error(`Brevo answered ${response.status}: ${await response.text()}`)
}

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

/** @returns {Promise<boolean>} whether the mail service accepted the message. */
const sendEmail = async ({ to, subject, html }) => {
  if (!to) return false
  if (!env.BREVO_API_KEY && !transporter) {
    console.warn(`✉️  Email not configured — skipped email to ${to}`)
    return false
  }

  try {
    if (env.BREVO_API_KEY) await sendWithBrevo({ to, subject, html })
    else await transporter.sendMail({ from: env.EMAIL_FROM, to, subject, html })
    console.log(`📧 Email sent to ${to}`)
    return true
  } catch (err) {
    console.error('Email send failed:', err.message)
    return false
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

// Booking details come from user input and are interpolated into HTML email. Braces too,
// because Brevo fills in anything written as {{ … }}.
const escapeHtml = (value) =>
  String(value ?? '').replace(/[&<>"'{}]/g, (char) => `&#${char.charCodeAt(0)};`)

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

const heading = (title, intro) => `
  <h1 style="color:#d4af37;font-size:24px;margin:0 0 8px;">${escapeHtml(title)}</h1>
  <p style="color:#999;margin:0 0 24px;">${escapeHtml(intro)}</p>`

const table = (...rows) => `
  <table style="width:100%;border-collapse:collapse;">${rows.filter(Boolean).join('')}</table>`

/** The one thing the client needs from the email, large enough to read out or copy. */
const highlight = (label, value) => `
  <div style="background:#141414;border:1px solid #222;border-radius:8px;padding:20px;margin-bottom:24px;">
    <p style="color:#999;font-size:12px;margin:0 0 4px;">${escapeHtml(label.toUpperCase())}</p>
    <p style="color:#d4af37;font-size:28px;font-weight:700;letter-spacing:2px;margin:0;">${escapeHtml(value)}</p>
  </div>`

const button = (href, label) => `
  <p style="margin:24px 0 0;">
    <a href="${escapeHtml(href)}" style="display:inline-block;background:#d4af37;color:#0a0a0a;padding:14px 24px;border-radius:4px;font-weight:600;text-decoration:none;">${escapeHtml(label)}</a>
  </p>`

/** Closing lines of every client email, with the number the studio keeps in Admin → Settings. */
const footer = async (text) => {
  const phone = (await SiteSetting.findOne({ key: 'studio_phone' }).lean())?.value || env.STUDIO_PHONE
  return `
    <p style="margin-top:24px;color:#999;font-size:13px;">${escapeHtml(text)}</p>
    <p style="margin-top:16px;color:#d4af37;font-size:13px;">📞 ${escapeHtml(phone)}</p>`
}

// ─── BOOKINGS ────────────────────────────────────────────────────────────────
const bookingUrl = (booking) => `${env.SITE_URL}/booking/confirmed/${booking.bookingRef}`

const serviceNameOf = (booking) =>
  [booking.service?.name ?? 'Photography session', booking.package?.name].filter(Boolean).join(' — ')

const extrasOf = (booking) =>
  booking.extras.map((e) => (e.quantity > 1 ? `${e.name} × ${e.quantity}` : e.name)).join(', ')

const timeOf = (booking) => `${booking.startTime} – ${booking.endTime}`

const balanceOf = (booking) => Math.max(0, booking.totalPrice - booking.amountPaid)

const sessionRows = (booking) => [
  row('Service', serviceNameOf(booking)),
  booking.extras.length ? row('Extras', extrasOf(booking)) : '',
  row('Date', formatDate(booking.scheduledDate)),
  row('Time', timeOf(booking)),
]

export const notifyNewBooking = async (booking) => {
  const clientName = booking.user
    ? `${booking.user.firstName} ${booking.user.lastName}`
    : `${booking.guestFirstName ?? ''} ${booking.guestLastName ?? ''}`.trim()
  const date = formatDate(booking.scheduledDate)
  const serviceName = serviceNameOf(booking)

  await sendEmail({
    to: env.ADMIN_EMAIL,
    subject: `📸 New Booking #${booking.bookingRef} — ${serviceName}`,
    html: shell(`
      ${heading('New Booking Received', 'Prince White Photography Studio')}
      ${table(
        row('Booking Ref', `#${booking.bookingRef}`, true),
        row('Client', clientName),
        row('Email', booking.guestEmail),
        row('Phone', booking.guestPhone),
        ...sessionRows(booking),
        row('Price', naira(booking.totalPrice), true),
      )}
      ${
        booking.notes
          ? `<div style="margin-top:16px;padding:12px;background:#141414;border-radius:4px;color:#ccc;"><strong>Notes:</strong> ${escapeHtml(booking.notes)}</div>`
          : ''
      }
    `),
  })

  await sendEmail({
    to: booking.guestEmail,
    subject: `Your session is reserved: ${serviceName} on ${date}`,
    html: shell(`
      ${heading('Your Session Is Reserved', 'Thank you for booking with Prince White Photography Studio. Your payment confirms the booking: open it below to get our payment details on WhatsApp.')}
      ${highlight('Booking reference', `#${booking.bookingRef}`)}
      ${table(...sessionRows(booking), row('Total', naira(booking.totalPrice), true))}
      ${button(bookingUrl(booking), 'Open my booking')}
      ${await footer('Please arrive 10 minutes before your session. Need another day? You can move your booking from the same page.')}
    `),
  })

  await sendWhatsApp(
    `📸 *New Booking — Prince White Studio*\n\n` +
      `Ref: *#${booking.bookingRef}*\n` +
      `Client: ${clientName}\n` +
      `Phone: ${booking.guestPhone}\n` +
      `Service: ${serviceName}\n` +
      `${booking.extras.length ? `Extras: ${extrasOf(booking)}\n` : ''}` +
      `Date: ${date}\n` +
      `Time: ${timeOf(booking)}\n` +
      `Price: ${naira(booking.totalPrice)}`,
  )
}

/** @param {{ scheduledDate: Date, startTime: string }} before where the booking was */
export const notifyMovedBooking = async (booking, before) => {
  const was = `${formatDate(before.scheduledDate)}, ${before.startTime}`
  const now = `${formatDate(booking.scheduledDate)}, ${booking.startTime}`

  await sendEmail({
    to: booking.guestEmail,
    subject: `Booking moved: ${serviceNameOf(booking)} is now on ${formatDate(booking.scheduledDate)}`,
    html: shell(`
      ${heading('Your Booking Has Moved', 'Here is your new date and time.')}
      ${highlight('Booking reference', `#${booking.bookingRef}`)}
      ${table(...sessionRows(booking), row('Moved from', was))}
      ${button(bookingUrl(booking), 'Open my booking')}
      ${await footer('Please arrive 10 minutes before your session.')}
    `),
  })

  const client = `${booking.guestFirstName} ${booking.guestLastName}`
  await sendEmail({
    to: env.ADMIN_EMAIL,
    subject: `🔁 Booking #${booking.bookingRef} moved — ${client}`,
    html: shell(`
      ${heading('Booking Moved', 'Prince White Photography Studio')}
      ${table(
        row('Booking Ref', `#${booking.bookingRef}`, true),
        row('Client', client),
        row('Phone', booking.guestPhone),
        ...sessionRows(booking),
        row('Moved from', was),
      )}
    `),
  })
  await sendWhatsApp(
    `🔁 *Booking Moved — Prince White Studio*\n\n` +
      `Ref: *#${booking.bookingRef}*\nClient: ${client}\nPhone: ${booking.guestPhone}\n` +
      `Now: ${now}\nWas: ${was}`,
  )
}

const METHOD_LABELS = { TRANSFER: 'Bank transfer', CASH: 'Cash', CARD: 'Card', OTHER: 'Other' }

/** The client's proof of payment. Returns whether it was sent. */
export const sendReceipt = async (booking, payment) => {
  const confirmed = booking.status === 'CONFIRMED' ? ' Your booking is confirmed.' : ''
  return sendEmail({
    to: booking.guestEmail,
    subject: `Payment received: ${naira(payment.amount)} for booking #${booking.bookingRef}`,
    html: shell(`
      ${heading('Payment Received', `Thank you, ${booking.guestFirstName}.${confirmed}`)}
      ${highlight('Amount received', naira(payment.amount))}
      ${table(
        row('Booking Ref', `#${booking.bookingRef}`),
        row('Paid on', formatDate(payment.paidAt)),
        row('Paid by', METHOD_LABELS[payment.method]),
        ...sessionRows(booking),
        row('Total', naira(booking.totalPrice)),
        row('Paid so far', naira(booking.amountPaid)),
        row('Balance', balanceOf(booking) ? naira(balanceOf(booking)) : 'Fully paid', true),
      )}
      ${button(bookingUrl(booking), 'Open my booking')}
      ${await footer('Keep this email as your receipt.')}
    `),
  })
}

/** Returns whether it was sent. */
export const sendReminder = async (booking) =>
  sendEmail({
    to: booking.guestEmail,
    subject: `Reminder: your session is on ${formatDate(booking.scheduledDate)} at ${booking.startTime}`,
    html: shell(`
      ${heading('Your Session Is Coming Up', `Hello ${booking.guestFirstName}, we look forward to seeing you.`)}
      ${table(
        ...sessionRows(booking),
        row('Booking Ref', `#${booking.bookingRef}`),
        balanceOf(booking) ? row('Balance to pay', naira(balanceOf(booking)), true) : '',
      )}
      ${button(bookingUrl(booking), 'Open my booking')}
      ${await footer('Please arrive 10 minutes before your session.')}
    `),
  })

// ─── PHOTO DELIVERY ──────────────────────────────────────────────────────────
export const deliveryUrl = (delivery) => `${env.SITE_URL}/photos/${delivery.token}`

/** Returns whether it was sent. */
export const sendDelivery = async (delivery) =>
  sendEmail({
    to: delivery.clientEmail,
    subject: 'Your photos from Prince White Photography Studio are ready',
    html: shell(`
      ${heading('Your Photos Are Ready', `Hello ${delivery.clientName}, open your private gallery to view and download them.`)}
      ${highlight('Access code', delivery.code)}
      ${table(
        row('Gallery', delivery.title),
        delivery.expiresAt ? row('Available until', formatDate(delivery.expiresAt)) : '',
      )}
      ${button(deliveryUrl(delivery), 'View my photos')}
      ${await footer('Please keep the link and code to yourself: together they open your gallery.')}
    `),
  })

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
