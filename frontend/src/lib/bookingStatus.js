// src/lib/bookingStatus.js — how the studio's pages name and colour a booking's status.
// "Booked", not "confirmed": clients are told that their payment confirms a booking.
export const STATUS_LABELS = {
  CONFIRMED: 'Booked',
  COMPLETED: 'Completed',
  NO_SHOW: 'Missed',
  CANCELLED: 'Cancelled',
}

export const STATUS_BADGE = {
  CONFIRMED: 'badge-green',
  COMPLETED: 'badge-gold',
  NO_SHOW: 'badge-grey',
  CANCELLED: 'badge-red',
}
