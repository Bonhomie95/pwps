// src/components/layout/Footer.jsx
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  Camera, Facebook, Instagram, Mail, MapPin, MessageCircle, Phone, Twitter,
} from 'lucide-react'
import { adminAPI } from '../../lib/api'

const QUICK_LINKS = [
  ['/gallery', 'Portfolio'],
  ['/services', 'Services'],
  ['/book', 'Book a Shoot'],
  ['/about', 'About the Studio'],
  ['/blog', 'Stories'],
  ['/contact', 'Contact Us'],
]

const SERVICE_LINKS = [
  'Wedding', 'Pre-Wedding', 'Model Shoots', 'Corporate & Branding',
  'Birthday', 'Private Jet Set', 'Fashion Editorial', 'Music & Content',
]

/** Strip everything but digits so a display number can become a wa.me link. */
const toWhatsAppNumber = (value = '') => value.replace(/\D/g, '')

export default function Footer() {
  const year = new Date().getFullYear()

  // Contact details are editable in the admin panel; they used to be hard-coded
  // here, so changing a phone number meant a redeploy.
  const { data } = useQuery({
    queryKey: ['public-settings'],
    queryFn: adminAPI.getPublicSettings,
    staleTime: 60 * 60 * 1000,
  })
  const s = data?.settings ?? {}

  const phone = s.studio_phone || '+234 000 000 0000'
  const email = s.studio_email || 'hello@princewhitestudio.com'
  const address = s.studio_address || 'Lagos, Nigeria'
  const whatsapp = toWhatsAppNumber(s.studio_whatsapp || phone)

  const socials = [
    { icon: Instagram, href: s.studio_instagram, label: 'Instagram' },
    { icon: Facebook, href: s.studio_facebook, label: 'Facebook' },
    { icon: Twitter, href: s.studio_twitter, label: 'Twitter' },
  ].filter((item) => item.href)

  return (
    <footer className="mt-auto border-t border-line bg-surface">
      <div className="container-page py-16">
        <div className="mb-12 grid gap-12 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div>
            <div className="mb-4 flex items-center gap-2.5">
              <Camera size={20} className="text-gold" aria-hidden="true" />
              <span className="font-display text-xl">Prince White</span>
            </div>
            <p className="mb-5 text-[13px] leading-relaxed text-subtle">
              {s.studio_tagline || 'Where every moment becomes art.'} Lagos&apos; premier
              photography studio and content house.
            </p>
            {socials.length > 0 && (
              <div className="flex gap-4">
                {socials.map(({ icon: Icon, href, label }) => (
                  <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noreferrer noopener"
                    aria-label={label}
                    className="flex size-9 items-center justify-center rounded-full border border-line text-subtle transition-colors hover:border-gold hover:text-gold"
                  >
                    <Icon size={15} />
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Quick links */}
          <nav aria-label="Quick links">
            <p className="eyebrow mb-5">Quick Links</p>
            {QUICK_LINKS.map(([to, label]) => (
              <Link key={to} to={to} className="link-muted block py-1.5 text-[13px]">
                {label}
              </Link>
            ))}
          </nav>

          {/* Services */}
          <nav aria-label="Services">
            <p className="eyebrow mb-5">Services</p>
            {SERVICE_LINKS.map((label) => (
              <Link key={label} to="/services" className="link-muted block py-1.5 text-[13px]">
                {label}
              </Link>
            ))}
          </nav>

          {/* Contact */}
          <div>
            <p className="eyebrow mb-5">Contact</p>
            <ul className="space-y-3">
              <li className="flex items-start gap-2.5">
                <Phone size={14} className="mt-0.5 shrink-0 text-gold" aria-hidden="true" />
                <a href={`tel:${phone.replace(/\s/g, '')}`} className="link-muted text-[13px]">
                  {phone}
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <Mail size={14} className="mt-0.5 shrink-0 text-gold" aria-hidden="true" />
                <a href={`mailto:${email}`} className="link-muted break-all text-[13px]">
                  {email}
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin size={14} className="mt-0.5 shrink-0 text-gold" aria-hidden="true" />
                <span className="text-[13px] text-subtle">{address}</span>
              </li>
            </ul>

            {whatsapp && (
              <a
                href={`https://wa.me/${whatsapp}`}
                target="_blank"
                rel="noreferrer noopener"
                className="mt-4 inline-flex items-center gap-2 rounded-sm border border-whatsapp/30 px-4 py-2 text-[13px] text-whatsapp transition-colors hover:bg-whatsapp/10"
              >
                <MessageCircle size={14} />
                WhatsApp Us
              </a>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6">
          <p className="text-xs text-muted">
            © {year} Prince White Photography Studio. All rights reserved.
          </p>
          <p className="text-xs text-muted">Crafted with precision in Lagos, Nigeria</p>
        </div>
      </div>
    </footer>
  )
}
