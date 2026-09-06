// src/components/layout/Navbar.jsx
import { useEffect, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { Camera, LogOut, Menu, User, X } from 'lucide-react'
import { useAuthStore } from '../../store/authStore'

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/gallery', label: 'Gallery' },
  { to: '/services', label: 'Services' },
  { to: '/about', label: 'About' },
  { to: '/blog', label: 'Stories' },
  { to: '/contact', label: 'Contact' },
]

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const { user, isAuthenticated, logout } = useAuthStore()
  const navigate = useNavigate()

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 60)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [open])

  const handleLogout = () => {
    logout()
    setOpen(false)
    navigate('/')
  }

  const solid = scrolled || open

  return (
    <>
      <nav
        className={`fixed inset-x-0 top-0 z-[400] border-b transition-[background-color,border-color,backdrop-filter] duration-400 ${
          solid ? 'border-line bg-ink/95 backdrop-blur-md' : 'border-transparent bg-transparent'
        }`}
      >
        <div className="container-page flex h-17 items-center justify-between">
          <Link to="/" onClick={() => setOpen(false)} className="flex shrink-0 items-center gap-2.5">
            <Camera size={20} className="text-gold" aria-hidden="true" />
            <span className="font-display text-lg tracking-wide">Prince White</span>
          </Link>

          {/* Desktop navigation */}
          <div className="hidden items-center gap-7 lg:flex">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                className={({ isActive }) =>
                  `whitespace-nowrap text-xs uppercase tracking-[0.08em] transition-colors ${
                    isActive ? 'text-gold' : 'text-subtle hover:text-cream'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            <div className="hidden items-center gap-3 lg:flex">
              {isAuthenticated ? (
                <>
                  {user?.role === 'ADMIN' && (
                    <Link
                      to="/admin"
                      className="whitespace-nowrap text-[11px] uppercase tracking-[0.08em] text-gold"
                    >
                      Admin
                    </Link>
                  )}
                  <Link to="/account" title="My account" aria-label="My account">
                    <User size={17} className="text-subtle transition-colors hover:text-cream" />
                  </Link>
                  <button type="button" onClick={handleLogout} title="Sign out" aria-label="Sign out">
                    <LogOut size={17} className="text-subtle transition-colors hover:text-cream" />
                  </button>
                </>
              ) : (
                <Link
                  to="/auth/login"
                  className="whitespace-nowrap text-[11px] uppercase tracking-[0.08em] text-subtle hover:text-cream"
                >
                  Sign in
                </Link>
              )}
            </div>

            <Link to="/book" className="btn btn-gold btn-sm hidden lg:inline-flex">
              Book a Shoot
            </Link>

            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-label={open ? 'Close menu' : 'Open menu'}
              aria-expanded={open}
              className="flex size-10 items-center justify-center rounded-md border border-gold/25 bg-gold/8 text-gold lg:hidden"
            >
              {open ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-x-0 bottom-0 top-17 z-[399] overflow-y-auto border-t border-line bg-surface lg:hidden">
          <div className="container-page pb-10 pt-5">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `block border-b border-line py-3.5 font-display text-lg ${
                    isActive ? 'text-gold' : 'text-cream'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}

            <div className="mt-6 flex flex-col gap-3">
              {isAuthenticated ? (
                <>
                  {user?.role === 'ADMIN' && (
                    <Link
                      to="/admin"
                      onClick={() => setOpen(false)}
                      className="text-[13px] uppercase tracking-[0.08em] text-gold"
                    >
                      Admin Panel
                    </Link>
                  )}
                  <Link
                    to="/account"
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2 text-sm text-subtle"
                  >
                    <User size={16} /> My Account
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 text-left text-sm text-subtle"
                  >
                    <LogOut size={16} /> Sign Out
                  </button>
                </>
              ) : (
                <Link to="/auth/login" onClick={() => setOpen(false)} className="btn btn-ghost w-full">
                  Sign In
                </Link>
              )}
              <Link to="/book" onClick={() => setOpen(false)} className="btn btn-gold w-full">
                Book a Shoot
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
