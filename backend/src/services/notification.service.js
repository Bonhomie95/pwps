// src/services/notification.service.js
import nodemailer from 'nodemailer'
import twilio from 'twilio'

// ─── EMAIL ───────────────────────────────────────────────────────────────────
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: false,
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
})

const sendEmail = async ({ to, subject, html }) => {
  try {
    await transporter.sendMail({ from: process.env.EMAIL_FROM, to, subject, html })
    console.log(`📧 Email sent to ${to}`)
  } catch (err) {
    console.error('Email send failed:', err.message)
  }
}

// ─── WHATSAPP ─────────────────────────────────────────────────────────────────
let twilioClient
try {
  if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
    twilioClient = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN)
  }
} catch (_) {}

const sendWhatsApp = async (message) => {
  if (!twilioClient) return
  try {
    await twilioClient.messages.create({
      body: message,
      from: process.env.TWILIO_WHATSAPP_FROM,
      to: process.env.ADMIN_WHATSAPP,
    })
    console.log('💬 WhatsApp notification sent')
  } catch (err) {
    console.error('WhatsApp send failed:', err.message)
  }
}

// ─── BOOKING NOTIFICATIONS ────────────────────────────────────────────────────

export const notifyNewBooking = async (booking) => {
  const clientName = booking.userId
    ? `${booking.user?.firstName} ${booking.user?.lastName}`
    : `${booking.guestFirstName} ${booking.guestLastName}`

  const date = new Date(booking.scheduledDate).toLocaleDateString('en-NG', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
  })

  // Email to admin
  await sendEmail({
    to: process.env.ADMIN_EMAIL,
    subject: `📸 New Booking #${booking.bookingRef} — ${booking.service?.name}`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; background: #0a0a0a; color: #fff; padding: 32px; border-radius: 8px;">
        <h1 style="color: #d4af37; font-size: 24px; margin-bottom: 8px;">New Booking Received</h1>
        <p style="color: #999; margin-bottom: 24px;">Prince White Photography Studio</p>
        <table style="width: 100%; border-collapse: collapse;">
          <tr><td style="padding: 8px 0; color: #999; border-bottom: 1px solid #222;">Booking Ref</td><td style="padding: 8px 0; border-bottom: 1px solid #222; font-weight: 600; color: #d4af37;">#${booking.bookingRef}</td></tr>
          <tr><td style="padding: 8px 0; color: #999; border-bottom: 1px solid #222;">Client</td><td style="padding: 8px 0; border-bottom: 1px solid #222;">${clientName}</td></tr>
          <tr><td style="padding: 8px 0; color: #999; border-bottom: 1px solid #222;">Email</td><td style="padding: 8px 0; border-bottom: 1px solid #222;">${booking.guestEmail}</td></tr>
          <tr><td style="padding: 8px 0; color: #999; border-bottom: 1px solid #222;">Phone</td><td style="padding: 8px 0; border-bottom: 1px solid #222;">${booking.guestPhone}</td></tr>
          <tr><td style="padding: 8px 0; color: #999; border-bottom: 1px solid #222;">Service</td><td style="padding: 8px 0; border-bottom: 1px solid #222;">${booking.service?.name}</td></tr>
          <tr><td style="padding: 8px 0; color: #999; border-bottom: 1px solid #222;">Date</td><td style="padding: 8px 0; border-bottom: 1px solid #222;">${date}</td></tr>
          <tr><td style="padding: 8px 0; color: #999; border-bottom: 1px solid #222;">Time</td><td style="padding: 8px 0; border-bottom: 1px solid #222;">${booking.startTime} – ${booking.endTime}</td></tr>
          <tr><td style="padding: 8px 0; color: #999;">Price</td><td style="padding: 8px 0; font-weight: 600; color: #d4af37;">₦${Number(booking.totalPrice).toLocaleString()}</td></tr>
        </table>
        ${booking.notes ? `<div style="margin-top: 16px; padding: 12px; background: #111; border-radius: 4px; color: #ccc;"><strong>Notes:</strong> ${booking.notes}</div>` : ''}
      </div>
    `,
  })

  // Email to client
  await sendEmail({
    to: booking.guestEmail,
    subject: `✅ Booking Confirmed — ${booking.service?.name} on ${date}`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; background: #0a0a0a; color: #fff; padding: 32px; border-radius: 8px;">
        <h1 style="color: #d4af37; font-size: 24px; margin-bottom: 8px;">Your Booking is Confirmed</h1>
        <p style="color: #999; margin-bottom: 24px;">Thank you for booking with Prince White Photography Studio.</p>
        <div style="background: #111; border: 1px solid #222; border-radius: 8px; padding: 20px; margin-bottom: 24px;">
          <p style="color: #999; font-size: 12px; margin-bottom: 4px;">BOOKING REFERENCE</p>
          <p style="color: #d4af37; font-size: 28px; font-weight: 700; letter-spacing: 2px;">#${booking.bookingRef}</p>
        </div>
        <table style="width: 100%; border-collapse: collapse;">
          <tr><td style="padding: 8px 0; color: #999; border-bottom: 1px solid #1a1a1a;">Service</td><td style="padding: 8px 0; border-bottom: 1px solid #1a1a1a;">${booking.service?.name}</td></tr>
          <tr><td style="padding: 8px 0; color: #999; border-bottom: 1px solid #1a1a1a;">Date</td><td style="padding: 8px 0; border-bottom: 1px solid #1a1a1a;">${date}</td></tr>
          <tr><td style="padding: 8px 0; color: #999; border-bottom: 1px solid #1a1a1a;">Time</td><td style="padding: 8px 0; border-bottom: 1px solid #1a1a1a;">${booking.startTime} – ${booking.endTime}</td></tr>
          <tr><td style="padding: 8px 0; color: #999;">Total</td><td style="padding: 8px 0; font-weight: 600; color: #d4af37;">₦${Number(booking.totalPrice).toLocaleString()} (Pay at studio)</td></tr>
        </table>
        <p style="margin-top: 24px; color: #999; font-size: 13px;">Please arrive 10 minutes before your session. To reschedule or cancel, contact us directly.</p>
        <p style="margin-top: 16px; color: #d4af37; font-size: 13px;">📞 ${process.env.STUDIO_PHONE || '+234 000 000 0000'}</p>
      </div>
    `,
  })

  // WhatsApp to admin
  await sendWhatsApp(
    `📸 *New Booking — Prince White Studio*\n\n` +
    `Ref: *#${booking.bookingRef}*\n` +
    `Client: ${clientName}\n` +
    `Phone: ${booking.guestPhone}\n` +
    `Service: ${booking.service?.name}\n` +
    `Date: ${date}\n` +
    `Time: ${booking.startTime} – ${booking.endTime}\n` +
    `Price: ₦${Number(booking.totalPrice).toLocaleString()}`
  )
}

export const notifyNewInquiry = async (inquiry) => {
  await sendEmail({
    to: process.env.ADMIN_EMAIL,
    subject: `📬 New Inquiry from ${inquiry.firstName} ${inquiry.lastName}`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; background: #0a0a0a; color: #fff; padding: 32px; border-radius: 8px;">
        <h1 style="color: #d4af37; font-size: 22px;">New Inquiry</h1>
        <p><strong>From:</strong> ${inquiry.firstName} ${inquiry.lastName}</p>
        <p><strong>Email:</strong> ${inquiry.email}</p>
        ${inquiry.phone ? `<p><strong>Phone:</strong> ${inquiry.phone}</p>` : ''}
        ${inquiry.service ? `<p><strong>Service:</strong> ${inquiry.service}</p>` : ''}
        ${inquiry.subject ? `<p><strong>Subject:</strong> ${inquiry.subject}</p>` : ''}
        <div style="background: #111; border-radius: 6px; padding: 16px; margin-top: 16px;">
          <p style="color: #ccc;">${inquiry.message}</p>
        </div>
      </div>
    `,
  })

  await sendWhatsApp(
    `📬 *New Inquiry — Prince White Studio*\n\n` +
    `From: ${inquiry.firstName} ${inquiry.lastName}\n` +
    `Email: ${inquiry.email}\n` +
    `${inquiry.phone ? `Phone: ${inquiry.phone}\n` : ''}` +
    `${inquiry.service ? `Service: ${inquiry.service}\n` : ''}` +
    `\n"${inquiry.message.substring(0, 200)}${inquiry.message.length > 200 ? '...' : ''}"`
  )
}
