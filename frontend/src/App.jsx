// src/App.jsx
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'react-hot-toast'
import { queryClient } from './lib/queryClient'
import { useAuthStore } from './store/authStore'

import ScrollToTop from './components/layout/ScrollToTop'
import PublicLayout from './components/layout/PublicLayout'
import AdminLayout from './components/layout/AdminLayout'

import HomePage from './pages/HomePage'
import GalleryPage from './pages/GalleryPage'
import GalleryCategoryPage from './pages/GalleryCategoryPage'
import ServicesPage from './pages/ServicesPage'
import BookingPage from './pages/BookingPage'
import BookingConfirmPage from './pages/BookingConfirmPage'
import AboutPage from './pages/AboutPage'
import BlogPage from './pages/BlogPage'
import BlogPostPage from './pages/BlogPostPage'
import ContactPage from './pages/ContactPage'
import AccountPage from './pages/AccountPage'
import LoginPage from './pages/auth/LoginPage'
import RegisterPage from './pages/auth/RegisterPage'

import AdminDashboard from './pages/admin/AdminDashboard'
import AdminBookings from './pages/admin/AdminBookings'
import AdminGallery from './pages/admin/AdminGallery'
import AdminServices from './pages/admin/AdminServices'
import AdminBlog from './pages/admin/AdminBlog'
import AdminBlogEditor from './pages/admin/AdminBlogEditor'
import AdminInquiries from './pages/admin/AdminInquiries'
import AdminAvailability from './pages/admin/AdminAvailability'
import AdminSettings from './pages/admin/AdminSettings'

import './styles/globals.css'

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated } = useAuthStore()
  return isAuthenticated ? children : <Navigate to="/auth/login" replace />
}

const AdminRoute = ({ children }) => {
  const { user, isAuthenticated } = useAuthStore()
  if (!isAuthenticated) return <Navigate to="/auth/login" replace />
  if (user?.role !== 'ADMIN') return <Navigate to="/" replace />
  return children
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <ScrollToTop />
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/gallery" element={<GalleryPage />} />
            <Route path="/gallery/:slug" element={<GalleryCategoryPage />} />
            <Route path="/services" element={<ServicesPage />} />
            <Route path="/book" element={<BookingPage />} />
            <Route path="/booking/confirmed/:ref" element={<BookingConfirmPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/blog" element={<BlogPage />} />
            <Route path="/blog/:slug" element={<BlogPostPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/account" element={<ProtectedRoute><AccountPage /></ProtectedRoute>} />
          </Route>

          <Route path="/auth/login" element={<LoginPage />} />
          <Route path="/auth/register" element={<RegisterPage />} />

          <Route path="/admin" element={<AdminRoute><AdminLayout /></AdminRoute>}>
            <Route index element={<AdminDashboard />} />
            <Route path="bookings" element={<AdminBookings />} />
            <Route path="gallery" element={<AdminGallery />} />
            <Route path="services" element={<AdminServices />} />
            <Route path="blog" element={<AdminBlog />} />
            <Route path="blog/new" element={<AdminBlogEditor />} />
            <Route path="blog/edit/:id" element={<AdminBlogEditor />} />
            <Route path="inquiries" element={<AdminInquiries />} />
            <Route path="availability" element={<AdminAvailability />} />
            <Route path="settings" element={<AdminSettings />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>

      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: '#141414', color: '#f5f0ea',
            border: '1px solid #252525',
            fontFamily: "'Outfit', sans-serif", fontSize: '14px',
          },
          success: { iconTheme: { primary: '#d4af37', secondary: '#060606' } },
        }}
      />
    </QueryClientProvider>
  )
}
