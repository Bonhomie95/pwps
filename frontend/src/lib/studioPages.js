// src/lib/studioPages.js — the FAQ and policy pages, until the studio saves its own words
// in Admin → Pages.
//
// `text` only says what this website itself does, so visitors can read it straight away.
// `draft` needs the studio to decide something: visitors never see it, the editor suggests
// it, and nothing with a [bracket] left to fill in can be saved.

export const STUDIO_PAGES = {
  faq: {
    settingKey: 'studio_faq',
    name: 'FAQ',
    badge: 'Good to Know',
    title: ['Your', 'Questions'],
    description:
      'Answers about booking a session at Prince White Photography Studio in Lagos: packages, edited pictures, outfits, extras and moving a date.',
    items: [
      {
        title: 'How do I book a photography session?',
        text: 'Open the booking page, choose a service and a package, add any extras, then pick a free day and time. Your cart shows every price and the total before you book.\n\nAfter booking, use the WhatsApp button on your booking page to get our payment details. Your payment confirms the booking.',
      },
      {
        title: 'How many edited pictures do I receive?',
        text: 'That depends on your package. Each package shows how many edited pictures it includes, so you can compare them before you choose.',
      },
      {
        title: 'How long does editing take?',
        draft: 'Your edited pictures are ready within [number] working days of your session.',
      },
      {
        title: 'Can I change my outfit during a session?',
        text: 'Yes, when your package includes more than one outfit. Each package shows how many.',
      },
      {
        title: 'Can I bring someone along?',
        draft: '[Say if clients may bring someone, and how many people.]',
      },
      {
        title: 'Do you offer studio rentals?',
        draft: '[Say if the studio can be rented, for how long, and how to ask for it.]',
      },
      {
        title: 'What happens if I miss my appointment?',
        text: 'If you know you can’t make it, move your session to another free day from your booking page. The link is in your booking email.',
        draft: '[Say what happens to the payment when a client misses a session without telling you.]',
      },
      {
        title: 'Can I request additional edited pictures?',
        text: 'Yes. Send us your booking reference on WhatsApp and tell us how many more you would like.',
      },
    ],
  },

  policies: {
    settingKey: 'studio_policies',
    name: 'Studio policies',
    badge: 'Before You Book',
    title: ['Studio', 'Policies'],
    description:
      'Booking, payment, rescheduling, refund, photo delivery, copyright and privacy policies of Prince White Photography Studio in Lagos.',
    items: [
      {
        title: 'Booking and payment',
        text: 'Booking on this website reserves your day and time. Your payment confirms the booking.\n\nWe send our payment details on WhatsApp: use the button on your booking page. Once we record a payment, the same page shows what is paid and what is left.',
        draft:
          '[Say how much must be paid to confirm, by when, and what happens to a reservation that is not paid.]',
      },
      {
        title: 'Cancelling and rescheduling',
        text: 'You can move your session to another free day yourself, from your booking page. It shows how long before the session this is possible. The price stays the same.\n\nTo cancel, message us with your booking reference.',
        draft: '[Say how late a client can cancel.]',
      },
      {
        title: 'Refunds',
        draft: '[Say when a payment is refunded, in full or in part, and when it is not.]',
      },
      {
        title: 'Late arrival',
        text: 'Please arrive 10 minutes before your session, so we can start on time.',
        draft: '[Say what happens when a client is late: is the session shortened, or moved?]',
      },
      {
        title: 'Photo delivery',
        text: 'We deliver your edited pictures in a private online gallery. You open it with a link and an access code from us, then view and download your pictures on a phone or a computer.\n\nIf your gallery closes on a certain day, it says so. Please download your pictures before then.',
        draft: 'Your edited pictures are ready within [number] working days of your session.',
      },
      {
        title: 'Copyright and image use',
        draft:
          '[Say who owns the pictures, what clients may use them for, and whether the studio may show them in its portfolio or on social media.]',
      },
      {
        title: 'Your privacy',
        text: 'When you book, we ask for your name, email address and phone number, to manage your booking and to send you confirmations, reminders and receipts.\n\nYour private gallery needs both its link and its access code to open. Only share them with people you trust.',
        draft:
          '[Say if you share client details or pictures with anyone, and how a client can ask you to delete theirs.]',
      },
    ],
  },
}

/** The items the studio saved, or null when it has not saved this page. */
export const savedItems = (value) => {
  try {
    const items = JSON.parse(value)
    return Array.isArray(items) && items.length > 0 ? items : null
  } catch {
    return null
  }
}
