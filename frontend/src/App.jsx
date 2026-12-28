// src/App.jsx
import { lazy, Suspense, useDeferredValue } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'react-hot-toast'

import { queryClient } from './lib/queryClient'
import { useAuthStore } from './store/authStore'

import BusyGuard from './components/ui/BusyGuard'
import ErrorBoundary from './components/ui/ErrorBoundary'
import { PageLoader } from './components/ui/Spinner'
import ScrollToTop from './components/layout/ScrollToTop'
import PublicLayout from './components/layout/PublicLayout'

// The public landing page loads eagerly; everything else is split out so a
// first-time visitor doesn't download the whole admin panel.
import HomePage from './pages/HomePage'

const GalleryPage = lazy(() => import('./pages/GalleryPage'))
const ServicesPage = lazy(() => import('./pages/ServicesPage'))
const ServicePage = lazy(() => import('./pages/ServicePage'))
const BookingPage = lazy(() => import('./pages/BookingPage'))
const BookingConfirmPage = lazy(() => import('./pages/BookingConfirmPage'))
const AboutPage = lazy(() => import('./pages/AboutPage'))
const BlogPage = lazy(() => import('./pages/BlogPage'))
const BlogPostPage = lazy(() => import('./pages/BlogPostPage'))
const ContactPage = lazy(() => import('./pages/ContactPage'))
const StudioTextPage = lazy(() => import('./pages/StudioTextPage'))
const ClientPhotosPage = lazy(() => import('./pages/ClientPhotosPage'))
const AccountPage = lazy(() => import('./pages/AccountPage'))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'))

const LoginPage = lazy(() => import('./pages/auth/LoginPage'))
const RegisterPage = lazy(() => import('./pages/auth/RegisterPage'))

const AdminLayout = lazy(() => import('./components/layout/AdminLayout'))
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'))
const AdminBookings = lazy(() => import('./pages/admin/AdminBookings'))
const AdminGallery = lazy(() => import('./pages/admin/AdminGallery'))
const AdminPhotoLinks = lazy(() => import('./pages/admin/AdminPhotoLinks'))
const AdminPhotoLink = lazy(() => import('./pages/admin/AdminPhotoLink'))
const AdminServices = lazy(() => import('./pages/admin/AdminServices'))
const AdminBlog = lazy(() => import('./pages/admin/AdminBlog'))
const AdminBlogEditor = lazy(() => import('./pages/admin/AdminBlogEditor'))
const AdminInquiries = lazy(() => import('./pages/admin/AdminInquiries'))
const AdminAvailability = lazy(() => import('./pages/admin/AdminAvailability'))
const AdminPages = lazy(() => import('./pages/admin/AdminPages'))
const AdminSettings = lazy(() => import('./pages/admin/AdminSettings'))

function RequireAuth({ children, adminOnly = false }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const user = useAuthStore((s) => s.user)
  const location = useLocation()

  if (!isAuthenticated) {
    // Remember where they were headed so sign-in can send them back.
    return <Navigate to={`/auth/login?next=${encodeURIComponent(location.pathname)}`} replace />
  }
  if (adminOnly && user?.role !== 'ADMIN') return <Navigate to="/" replace />

  return children
}

/**
 * The page on show stays up while the code of the next one is on its way. The router would
 * do the same with its own transitions, but without telling anyone that it is waiting.
 */
function Pages() {
  const location = useLocation()
  const shown = useDeferredValue(location)

  return (
    <>
      <BusyGuard isLoadingPage={shown !== location} />
      <ScrollToTop pathname={shown.pathname} />
      <Suspense fallback={<PageLoader />}>
        <Routes location={shown}>
          <Route element={<PublicLayout />}>
            <Route index element={<HomePage />} />
            <Route path="gallery" element={<GalleryPage />} />
            {/* Legacy per-category URLs now live as tabs inside /gallery. */}
            <Route path="gallery/:slug" element={<GalleryPage />} />
            <Route path="services" element={<ServicesPage />} />
            <Route path="services/:slug" element={<ServicePage />} />
            <Route path="book" element={<BookingPage />} />
            <Route path="booking/confirmed/:ref" element={<BookingConfirmPage />} />
            <Route path="about" element={<AboutPage />} />
            <Route path="blog" element={<BlogPage />} />
            <Route path="blog/:slug" element={<BlogPostPage />} />
            <Route path="contact" element={<ContactPage />} />
            {/* Keyed, or moving between the two would keep the first one's open answers. */}
            <Route path="faq" element={<StudioTextPage key="faq" page="faq" />} />
            <Route path="policies" element={<StudioTextPage key="policies" page="policies" />} />
            <Route path="photos/:token" element={<ClientPhotosPage />} />
            <Route
              path="account"
              element={
                <RequireAuth>
                  <AccountPage />
                </RequireAuth>
              }
            />
            <Route path="*" element={<NotFoundPage />} />
          </Route>

          <Route path="/auth/login" element={<LoginPage />} />
          <Route path="/auth/register" element={<RegisterPage />} />

          <Route
            path="/admin"
            element={
              <RequireAuth adminOnly>
                <AdminLayout />
              </RequireAuth>
            }
          >
            <Route index element={<AdminDashboard />} />
            <Route path="bookings" element={<AdminBookings />} />
            <Route path="gallery" element={<AdminGallery />} />
            <Route path="photos" element={<AdminPhotoLinks />} />
            <Route path="photos/:id" element={<AdminPhotoLink />} />
            <Route path="services" element={<AdminServices />} />
            <Route path="blog" element={<AdminBlog />} />
            <Route path="blog/new" element={<AdminBlogEditor />} />
            <Route path="blog/edit/:id" element={<AdminBlogEditor />} />
            <Route path="inquiries" element={<AdminInquiries />} />
            <Route path="availability" element={<AdminAvailability />} />
            <Route path="pages" element={<AdminPages />} />
            <Route path="settings" element={<AdminSettings />} />
          </Route>
        </Routes>
      </Suspense>
    </>
  )
}

export default function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter useTransitions={false}>
          <Pages />
        </BrowserRouter>

        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            className:
              '!bg-surface-2 !text-cream !border !border-line !font-body !text-sm !rounded-sm',
            success: { iconTheme: { primary: '#d4af37', secondary: '#060606' } },
            error: { iconTheme: { primary: '#ef4444', secondary: '#060606' } },
          }}
        />
      </QueryClientProvider>
    </ErrorBoundary>
  )
}
