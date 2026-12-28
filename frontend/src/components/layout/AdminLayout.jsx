// src/components/layout/AdminLayout.jsx
import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  CalendarDays, Camera, ChevronLeft, ChevronRight, CircleHelp, Clock, FileText, Images,
  LayoutDashboard, LogOut, Menu, MessageSquare, Send, Settings, Wrench, X,
} from 'lucide-react'
import { useAuthStore } from '../../store/authStore'

const NAV_ITEMS = [
  { to: '/admin', icon: LayoutDashboard, label: 'Dashboard', end: true },
  { to: '/admin/bookings', icon: CalendarDays, label: 'Bookings' },
  { to: '/admin/photos', icon: Send, label: 'Photo links' },
  { to: '/admin/gallery', icon: Images, label: 'Gallery' },
  { to: '/admin/services', icon: Wrench, label: 'Services' },
  { to: '/admin/blog', icon: FileText, label: 'Blog' },
  { to: '/admin/inquiries', icon: MessageSquare, label: 'Inquiries' },
  { to: '/admin/availability', icon: Clock, label: 'Availability' },
  { to: '/admin/pages', icon: CircleHelp, label: 'FAQ & policies' },
  { to: '/admin/settings', icon: Settings, label: 'Settings' },
]

const COLLAPSE_KEY = 'pwps_admin_sidebar_collapsed'

function SidebarBody({ collapsed, mobile, onCollapseToggle, onClose, user, onLogout }) {
  const showLabels = mobile || !collapsed

  return (
    <>
      <div
        className={`flex h-16 shrink-0 items-center border-b border-line ${
          showLabels ? 'justify-between px-4' : 'justify-center'
        }`}
      >
        <div className="flex items-center gap-2">
          <Camera size={18} className="text-gold" aria-hidden="true" />
          {showLabels && <span className="whitespace-nowrap font-display text-[15px]">PW Studio</span>}
        </div>
        {mobile ? (
          <button type="button" onClick={onClose} aria-label="Close menu" className="text-subtle">
            <X size={20} />
          </button>
        ) : (
          <button
            type="button"
            onClick={onCollapseToggle}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="shrink-0 text-subtle hover:text-cream"
          >
            {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto py-2">
        {NAV_ITEMS.map(({ to, icon: Icon, label, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            title={collapsed && !mobile ? label : undefined}
            className={({ isActive }) =>
              `flex items-center gap-3 whitespace-nowrap border-l-2 px-4 py-3 text-[13px] transition-colors ${
                isActive
                  ? 'border-gold bg-gold/6 text-gold'
                  : 'border-transparent text-subtle hover:bg-surface-2 hover:text-cream'
              } ${showLabels ? '' : 'justify-center'}`
            }
          >
            <Icon size={17} className="shrink-0" aria-hidden="true" />
            {showLabels && label}
          </NavLink>
        ))}
      </nav>

      <div className="shrink-0 border-t border-line px-4 py-3.5">
        {showLabels && (
          <div className="mb-2.5">
            <p className="truncate text-[13px] font-medium">
              {user?.firstName} {user?.lastName}
            </p>
            <p className="text-[11px] text-muted">Administrator</p>
          </div>
        )}
        <button
          type="button"
          onClick={onLogout}
          className={`flex w-full items-center gap-2 text-[13px] text-subtle hover:text-cream ${
            showLabels ? '' : 'justify-center'
          }`}
        >
          <LogOut size={16} aria-hidden="true" />
          {showLabels && 'Sign out'}
        </button>
      </div>
    </>
  )
}

export default function AdminLayout() {
  const [collapsed, setCollapsed] = useState(
    () => localStorage.getItem(COLLAPSE_KEY) === 'true',
  )
  const [mobileOpen, setMobileOpen] = useState(false)
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()
  const { pathname } = useLocation()

  useEffect(() => setMobileOpen(false), [pathname])

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [mobileOpen])

  const toggleCollapse = () =>
    setCollapsed((prev) => {
      localStorage.setItem(COLLAPSE_KEY, String(!prev))
      return !prev
    })

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  const shared = { user, onLogout: handleLogout }

  return (
    <div className="min-h-screen bg-ink">
      {/* Desktop sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-[100] hidden flex-col overflow-hidden border-r border-line bg-surface transition-[width] duration-300 md:flex ${
          collapsed ? 'w-16' : 'w-60'
        }`}
      >
        <SidebarBody collapsed={collapsed} onCollapseToggle={toggleCollapse} {...shared} />
      </aside>

      {/* Mobile top bar */}
      <div className="fixed inset-x-0 top-0 z-[200] flex h-14 items-center justify-between border-b border-line bg-surface px-4 md:hidden">
        <div className="flex items-center gap-2">
          <Camera size={18} className="text-gold" aria-hidden="true" />
          <span className="font-display text-base">PW Studio</span>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Open menu"
          className="flex size-9 items-center justify-center rounded-md border border-gold/25 bg-gold/8 text-gold"
        >
          <Menu size={18} />
        </button>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-[300] flex md:hidden">
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setMobileOpen(false)}
            className="absolute inset-0 cursor-default bg-black/70"
          />
          <div className="relative z-10 flex h-full w-64 flex-col border-r border-line bg-surface">
            <SidebarBody mobile onClose={() => setMobileOpen(false)} {...shared} />
          </div>
        </div>
      )}

      {/* Content */}
      <div
        className={`min-w-0 pt-14 transition-[padding] duration-300 md:pt-0 ${
          collapsed ? 'md:pl-16' : 'md:pl-60'
        }`}
      >
        <main className="mx-auto min-w-0 max-w-[1400px] p-5 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
