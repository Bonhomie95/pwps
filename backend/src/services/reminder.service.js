// src/services/reminder.service.js — "your session is coming up" emails.
import { Booking } from '../models/index.js'
import { addUTCDays, sessionStart, studioToday } from '../utils/date.js'
import { sendReminder } from './notification.service.js'

/**
 * Reminds every client whose session is today or tomorrow and hasn't been reminded yet.
 * Safe to run as often as you like. Returns how many were sent.
 */
export const sendDueReminders = async (send = sendReminder) => {
  const today = studioToday()
  const due = await Booking.find({
    status: 'CONFIRMED',
    reminderSentAt: null,
    scheduledDate: { $gte: today, $lte: addUTCDays(today, 1) },
  }).populate('service')

  let sent = 0
  for (const booking of due) {
    if (sessionStart(booking.scheduledDate, booking.startTime) <= new Date()) continue

    // Claimed before sending, so two runs at once can't both email the same client.
    const claim = await Booking.updateOne(
      { _id: booking._id, reminderSentAt: null },
      { reminderSentAt: new Date() },
    )
    if (!claim.modifiedCount) continue

    if (await send(booking)) sent += 1
    else await Booking.updateOne({ _id: booking._id }, { reminderSentAt: null })
  }
  return sent
}

/** Runs at start-up and then hourly for as long as the server stays awake. */
export const startReminders = () => {
  const run = () =>
    sendDueReminders().catch((err) => console.error('Reminders failed:', err.message))
  run()
  setInterval(run, 60 * 60 * 1000).unref()
}
