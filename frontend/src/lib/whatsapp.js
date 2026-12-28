// src/lib/whatsapp.js

/**
 * A link that opens a WhatsApp chat with `text` already typed in. Numbers are saved the
 * way people write them, so "0813 888 8065" becomes 234 813 888 8065. Without a number,
 * WhatsApp asks who to send it to.
 */
export const whatsappLink = (number, text) => {
  const digits = String(number ?? '')
    .replace(/\D/g, '')
    .replace(/^0(?=\d{10}$)/, '234')
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ''}`
}
