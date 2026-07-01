// src/components/layout/AdminLayout.jsx
import { useState, useEffect } from 'react'
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom'
import {
  LayoutDashboard, CalendarDays, Images, Wrench,
  FileText, MessageSquare, Clock, Settings,
  Camera, LogOut, ChevronLeft, ChevronRight, Menu, X,
} from 'lucide-react'
import { useAuthStore } from '../../store/authStore'

const navItems = [
  { to: '/admin',              icon: LayoutDashboard, label: 'Dashboard',    end: true },
  { to: '/admin/bookings',     icon: CalendarDays,    label: 'Bookings'     },
  { to: '/admin/gallery',      icon: Images,          label: 'Gallery'      },
  { to: '/admin/services',     icon: Wrench,          label: 'Services'     },
  { to: '/admin/blog',         icon: FileText,        label: 'Blog'         },
  { to: '/admin/inquiries',    icon: MessageSquare,   label: 'Inquiries'    },
  { to: '/admin/availability', icon: Clock,           label: 'Availability' },
  { to: '/admin/settings',     icon: Settings,        label: 'Settings'     },
]

export default function AdminLayout() {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()
  const location = useLocation()

  // Close mobile drawer on route change
  useEffect(() => { setMobileOpen(false) }, [location.pathname])

  // Lock scroll when mobile drawer open
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [mobileOpen])

  const handleLogout = () => { logout(); navigate('/') }

  const SidebarContent = ({ mobile = false }) => (
    <>
      {/* Logo row */}
      <div style={{
        height: 64, display: 'flex', alignItems: 'center',
        justifyContent: !mobile && collapsed ? 'center' : 'space-between',
        padding: !mobile && collapsed ? 0 : '0 16px',
        borderBottom: '1px solid var(--black-5)', flexShrink: 0,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Camera size={18} color="var(--gold)" />
          {(mobile || !collapsed) && (
            <span style={{ fontFamily: 'var(--font-display)', fontSize: 15, whiteSpace: 'nowrap' }}>
              PW Studio
            </span>
          )}
        </div>
        {mobile ? (
          <button onClick={() => setMobileOpen(false)} style={{ color: 'var(--grey-light)', lineHeight: 0 }}>
            <X size={20} />
          </button>
        ) : (
          <button onClick={() => setCollapsed(!collapsed)} style={{ color: 'var(--grey-light)', lineHeight: 0, flexShrink: 0 }}>
            {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
          </button>
        )}
      </div>

      {/* Nav links */}
      <nav style={{ flex: 1, padding: '8px 0', overflowY: 'auto' }}>
        {navItems.map(({ to, icon: Icon, label, end }) => (
          <NavLink key={to} to={to} end={end} style={({ isActive }) => ({
            display: 'flex', alignItems: 'center',
            gap: 12, padding: '12px 16px',
            color: isActive ? 'var(--gold)' : 'var(--grey-light)',
            background: isActive ? 'var(--gold-subtle)' : 'transparent',
            borderLeft: isActive ? '2px solid var(--gold)' : '2px solid transparent',
            fontSize: 13, whiteSpace: 'nowrap',
            transition: 'all 0.15s',
          })}>
            <Icon size={17} style={{ flexShrink: 0 }} />
            {(mobile || !collapsed) && label}
          </NavLink>
        ))}
      </nav>

      {/* User + logout */}
      <div style={{ borderTop: '1px solid var(--black-5)', padding: '14px 16px', flexShrink: 0 }}>
        {(mobile || !collapsed) && (
          <div style={{ marginBottom: 10 }}>
            <p style={{ fontSize: 13, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {user?.firstName} {user?.lastName}
            </p>
            <p style={{ fontSize: 11, color: 'var(--grey-mid)' }}>Administrator</p>
          </div>
        )}
        <button onClick={handleLogout} style={{
          display: 'flex', alignItems: 'center', gap: 8,
          color: 'var(--grey-light)', fontSize: 13, width: '100%',
        }}>
          <LogOut size={16} />
          {(mobile || !collapsed) && 'Sign out'}
        </button>
      </div>
    </>
  )

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--black)' }}>

      {/* ── DESKTOP SIDEBAR ── */}
      <aside className="admin-desktop-sidebar" style={{
        width: collapsed ? 64 : 240,
        background: 'var(--black-2)',
        borderRight: '1px solid var(--black-5)',
        display: 'flex', flexDirection: 'column',
        transition: 'width 0.3s ease',
        position: 'fixed', top: 0, left: 0, bottom: 0, zIndex: 100,
        overflow: 'hidden',
      }}>
        <SidebarContent />
      </aside>

      {/* ── MOBILE TOPBAR ── */}
      <div className="admin-mobile-topbar" style={{
        display: 'none',
        position: 'fixed', top: 0, left: 0, right: 0, height: 56,
        background: 'var(--black-2)', borderBottom: '1px solid var(--black-5)',
        alignItems: 'center', justifyContent: 'space-between',
        padding: '0 16px', zIndex: 200,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Camera size={18} color="var(--gold)" />
          <span style={{ fontFamily: 'var(--font-display)', fontSize: 16 }}>PW Studio</span>
        </div>
        <button onClick={() => setMobileOpen(true)} style={{
          color: 'var(--gold)', background: 'rgba(212,175,55,0.08)',
          border: '1px solid rgba(212,175,55,0.25)', borderRadius: 6,
          width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <Menu size={18} />
        </button>
      </div>

      {/* ── MOBILE DRAWER ── */}
      {mobileOpen && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 300,
          display: 'flex',
        }}>
          {/* Backdrop */}
          <div onClick={() => setMobileOpen(false)} style={{
            position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.7)',
          }} />
          {/* Drawer */}
          <div style={{
            position: 'relative', width: 260,
            background: 'var(--black-2)', borderRight: '1px solid var(--black-5)',
            display: 'flex', flexDirection: 'column',
            zIndex: 1, height: '100%',
          }}>
            <SidebarContent mobile />
          </div>
        </div>
      )}

      {/* ── MAIN CONTENT ── */}
      <div className="admin-main-content" style={{
        flex: 1,
        marginLeft: collapsed ? 64 : 240,
        transition: 'margin-left 0.3s ease',
        minWidth: 0,
      }}>
        <main style={{ padding: '32px', maxWidth: 1400, minWidth: 0 }}>
          <Outlet />
        </main>
      </div>

      <style>{`
        @media (max-width: 768px) {
          .admin-desktop-sidebar { display: none !important; }
          .admin-mobile-topbar   { display: flex !important; }
          .admin-main-content    { margin-left: 0 !important; padding-top: 56px; }
        }
        @media (min-width: 769px) {
          .admin-mobile-topbar { display: none !important; }
        }
      `}</style>
    </div>
  )
}
