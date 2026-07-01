// src/components/layout/Navbar.jsx
import { useState, useEffect } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { Menu, X, Camera, User, LogOut } from 'lucide-react'
import { useAuthStore } from '../../store/authStore'

const navLinks = [
  { to: '/',         label: 'Home' },
  { to: '/gallery',  label: 'Gallery' },
  { to: '/services', label: 'Services' },
  { to: '/about',    label: 'About' },
  { to: '/blog',     label: 'Stories' },
  { to: '/contact',  label: 'Contact' },
]

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const { user, isAuthenticated, logout } = useAuthStore()
  const navigate = useNavigate()

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 60)
    window.addEventListener('scroll', handler)
    return () => window.removeEventListener('scroll', handler)
  }, [])

  // Lock body scroll when mobile menu is open
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [open])

  const handleLogout = () => { logout(); navigate('/'); setOpen(false) }

  return (
    <>
      <nav style={{
        position: 'fixed', top: 0, left: 0, right: 0, zIndex: 1000,
        background: scrolled || open ? 'rgba(6,6,6,0.98)' : 'transparent',
        backdropFilter: scrolled ? 'blur(12px)' : 'none',
        borderBottom: scrolled ? '1px solid #1c1c1c' : '1px solid transparent',
        transition: 'background 0.4s ease, border-color 0.4s ease',
      }}>
        <div className="container" style={{
          display: 'flex', alignItems: 'center',
          justifyContent: 'space-between', height: 68,
        }}>

          {/* Logo */}
          <Link to="/" onClick={() => setOpen(false)} style={{
            display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0,
          }}>
            <Camera size={20} color="var(--gold)" />
            <span style={{
              fontFamily: 'var(--font-display)', fontSize: 18,
              fontWeight: 400, letterSpacing: '0.05em', color: 'var(--white)',
            }}>
              Prince White
            </span>
          </Link>

          {/* Desktop nav — hidden on mobile */}
          <div className="pwps-desktop-nav">
            {navLinks.map(l => (
              <NavLink key={l.to} to={l.to} end={l.to === '/'} style={({ isActive }) => ({
                fontSize: 12, fontWeight: 400, letterSpacing: '0.08em',
                textTransform: 'uppercase', whiteSpace: 'nowrap',
                color: isActive ? 'var(--gold)' : 'var(--grey-light)',
                transition: 'color 0.2s',
              })}>
                {l.label}
              </NavLink>
            ))}
          </div>

          {/* Right side: auth + CTA + hamburger */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>

            {/* Auth icons — desktop only */}
            <div className="pwps-desktop-nav" style={{ gap: 10 }}>
              {isAuthenticated ? (
                <>
                  {user?.role === 'ADMIN' && (
                    <Link to="/admin" style={{
                      fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase',
                      color: 'var(--gold)', whiteSpace: 'nowrap',
                    }}>Admin</Link>
                  )}
                  <Link to="/account" title="My account">
                    <User size={17} color="var(--grey-light)" />
                  </Link>
                  <button onClick={handleLogout} title="Logout" style={{ lineHeight: 0 }}>
                    <LogOut size={17} color="var(--grey-light)" />
                  </button>
                </>
              ) : (
                <Link to="/auth/login" style={{
                  fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase',
                  color: 'var(--grey-light)', whiteSpace: 'nowrap',
                }}>Sign in</Link>
              )}
            </div>

            {/* Book button — desktop only */}
            <Link to="/book" className="btn btn-gold pwps-desktop-nav"
              style={{ padding: '9px 18px', fontSize: 11, whiteSpace: 'nowrap' }}>
              Book a Shoot
            </Link>

            {/* Hamburger — mobile only, always white/gold so it's visible */}
            <button
              className="pwps-mobile-menu-btn"
              onClick={() => setOpen(!open)}
              aria-label="Toggle menu"
              style={{
                display: 'none',
                alignItems: 'center', justifyContent: 'center',
                width: 40, height: 40,
                color: 'var(--gold)',
                background: 'rgba(212,175,55,0.08)',
                border: '1px solid rgba(212,175,55,0.25)',
                borderRadius: 6,
                flexShrink: 0,
              }}>
              {open ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile menu drawer */}
      {open && (
        <div style={{
          position: 'fixed', top: 68, left: 0, right: 0, bottom: 0,
          background: 'var(--black-2)', zIndex: 999,
          overflowY: 'auto', borderTop: '1px solid var(--black-5)',
        }}>
          <div className="container" style={{ paddingTop: 20, paddingBottom: 40 }}>
            {/* Nav links */}
            {navLinks.map(l => (
              <NavLink key={l.to} to={l.to} end={l.to === '/'} onClick={() => setOpen(false)}
                style={({ isActive }) => ({
                  display: 'block', fontSize: 18,
                  fontFamily: 'var(--font-display)',
                  padding: '14px 0',
                  borderBottom: '1px solid var(--black-5)',
                  color: isActive ? 'var(--gold)' : 'var(--white)',
                })}>
                {l.label}
              </NavLink>
            ))}

            {/* Auth in mobile menu */}
            <div style={{ marginTop: 24, display: 'flex', flexDirection: 'column', gap: 12 }}>
              {isAuthenticated ? (
                <>
                  {user?.role === 'ADMIN' && (
                    <Link to="/admin" onClick={() => setOpen(false)}
                      style={{ fontSize: 13, color: 'var(--gold)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                      Admin Panel
                    </Link>
                  )}
                  <Link to="/account" onClick={() => setOpen(false)}
                    style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, color: 'var(--grey-light)' }}>
                    <User size={16} /> My Account
                  </Link>
                  <button onClick={handleLogout}
                    style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, color: 'var(--grey-light)', width: '100%', textAlign: 'left' }}>
                    <LogOut size={16} /> Sign Out
                  </button>
                </>
              ) : (
                <Link to="/auth/login" onClick={() => setOpen(false)} className="btn btn-ghost"
                  style={{ justifyContent: 'center', padding: '12px' }}>
                  Sign In
                </Link>
              )}
              <Link to="/book" onClick={() => setOpen(false)} className="btn btn-gold"
                style={{ justifyContent: 'center', padding: '14px', textAlign: 'center', marginTop: 4 }}>
                Book a Shoot
              </Link>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .pwps-desktop-nav {
          display: flex;
          align-items: center;
          gap: 28px;
        }
        .pwps-mobile-menu-btn {
          display: none !important;
        }
        @media (max-width: 900px) {
          .pwps-desktop-nav {
            display: none !important;
          }
          .pwps-mobile-menu-btn {
            display: flex !important;
          }
        }
      `}</style>
    </>
  )
}
