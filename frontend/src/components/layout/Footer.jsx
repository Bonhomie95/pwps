// src/components/layout/Footer.jsx
import { Link } from 'react-router-dom'
import { Camera, Instagram, Facebook, Twitter, MessageCircle, Mail, Phone, MapPin } from 'lucide-react'

export default function Footer() {
  const year = new Date().getFullYear()

  return (
    <footer style={{ background: 'var(--black-2)', borderTop: '1px solid var(--black-5)', marginTop: 'auto' }}>
      <div className="container" style={{ padding: '64px 40px 40px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 48, marginBottom: 48 }}>

          {/* Brand */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
              <Camera size={20} color="var(--gold)" />
              <span style={{ fontFamily: 'var(--font-display)', fontSize: 20 }}>Prince White</span>
            </div>
            <p style={{ fontSize: 13, color: 'var(--grey-light)', lineHeight: 1.7, marginBottom: 20 }}>
              Where every moment becomes art. Lagos' premier photography studio and content house.
            </p>
            <div style={{ display: 'flex', gap: 16 }}>
              {[
                { icon: Instagram, href: '#', label: 'Instagram' },
                { icon: Facebook, href: '#', label: 'Facebook' },
                { icon: Twitter, href: '#', label: 'Twitter' },
              ].map(({ icon: Icon, href, label }) => (
                <a key={label} href={href} aria-label={label} style={{
                  width: 36, height: 36, border: '1px solid var(--black-5)',
                  borderRadius: '50%', display: 'flex', alignItems: 'center',
                  justifyContent: 'center', color: 'var(--grey-light)',
                  transition: 'all 0.2s',
                }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--gold)'; e.currentTarget.style.color = 'var(--gold)' }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--black-5)'; e.currentTarget.style.color = 'var(--grey-light)' }}>
                  <Icon size={15} />
                </a>
              ))}
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <p style={{ fontSize: 11, fontWeight: 500, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--gold)', marginBottom: 20 }}>Quick Links</p>
            {[
              ['/gallery', 'Portfolio'],
              ['/services', 'Services'],
              ['/book', 'Book a Shoot'],
              ['/about', 'About the Studio'],
              ['/blog', 'Stories'],
              ['/contact', 'Contact Us'],
            ].map(([to, label]) => (
              <Link key={to} to={to} style={{
                display: 'block', fontSize: 13, color: 'var(--grey-light)',
                padding: '5px 0', transition: 'color 0.2s',
              }}
                onMouseEnter={e => e.currentTarget.style.color = 'var(--white)'}
                onMouseLeave={e => e.currentTarget.style.color = 'var(--grey-light)'}>
                {label}
              </Link>
            ))}
          </div>

          {/* Services */}
          <div>
            <p style={{ fontSize: 11, fontWeight: 500, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--gold)', marginBottom: 20 }}>Services</p>
            {['Wedding', 'Pre-Wedding', 'Model Shoots', 'Corporate & Branding', 'Birthday', 'Private Jet Set', 'Fashion Editorial', 'Music & Content'].map(s => (
              <Link key={s} to="/services" style={{
                display: 'block', fontSize: 13, color: 'var(--grey-light)',
                padding: '5px 0', transition: 'color 0.2s',
              }}
                onMouseEnter={e => e.currentTarget.style.color = 'var(--white)'}
                onMouseLeave={e => e.currentTarget.style.color = 'var(--grey-light)'}>
                {s}
              </Link>
            ))}
          </div>

          {/* Contact */}
          <div>
            <p style={{ fontSize: 11, fontWeight: 500, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--gold)', marginBottom: 20 }}>Contact</p>
            {[
              { icon: Phone, text: '+234 000 000 0000' },
              { icon: Mail, text: 'hello@princewhitestudio.com' },
              { icon: MapPin, text: 'Lagos, Nigeria' },
            ].map(({ icon: Icon, text }) => (
              <div key={text} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 12 }}>
                <Icon size={14} color="var(--gold)" style={{ marginTop: 2, flexShrink: 0 }} />
                <span style={{ fontSize: 13, color: 'var(--grey-light)' }}>{text}</span>
              </div>
            ))}
            <a href="https://wa.me/234000000000"
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 8,
                marginTop: 12, fontSize: 13, color: '#25d366',
                border: '1px solid rgba(37,211,102,0.3)',
                padding: '8px 16px', borderRadius: 'var(--radius-sm)',
              }}>
              <MessageCircle size={14} />
              WhatsApp Us
            </a>
          </div>
        </div>

        {/* Bottom */}
        <div style={{
          borderTop: '1px solid var(--black-5)', paddingTop: 24,
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          flexWrap: 'wrap', gap: 12,
        }}>
          <p style={{ fontSize: 12, color: 'var(--grey-mid)' }}>
            © {year} Prince White Photography Studio. All rights reserved.
          </p>
          <p style={{ fontSize: 12, color: 'var(--grey-mid)' }}>
            Crafted with precision in Lagos, Nigeria
          </p>
        </div>
      </div>
    </footer>
  )
}
