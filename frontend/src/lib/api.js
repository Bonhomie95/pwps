// src/lib/api.js — Axios API client
import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 30000,
})

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('pwps_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Handle 401 globally
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('pwps_token')
      localStorage.removeItem('pwps_user')
      // Don't redirect if already on auth pages
      if (!window.location.pathname.startsWith('/auth')) {
        window.location.href = '/auth/login'
      }
    }
    return Promise.reject(err)
  }
)

export default api

// ─── API HELPERS ─────────────────────────────────────────────────────────────

export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login:    (data) => api.post('/auth/login', data),
  me:       ()     => api.get('/auth/me'),
  update:   (data) => api.put('/auth/me', data),
  changePassword: (data) => api.put('/auth/me/password', data),
}

export const bookingAPI = {
  getSlots:     (date)       => api.get(`/bookings/slots/${date}`),
  create:       (data)       => api.post('/bookings', data),
  getByRef:     (ref)        => api.get(`/bookings/ref/${ref}`),
  getMine:      ()           => api.get('/bookings/mine'),
  adminGetAll:  (params)     => api.get('/bookings/admin', { params }),
  adminUpdate:  (id, data)   => api.put(`/bookings/admin/${id}/status`, data),
}

export const serviceAPI = {
  getAll:   ()     => api.get('/services'),
  getBySlug:(slug) => api.get(`/services/${slug}`),
  adminAll: ()     => api.get('/services/admin/all'),
  create:   (data) => api.post('/services', data),
  update:   (id, data) => api.put(`/services/${id}`, data),
  delete:   (id)   => api.delete(`/services/${id}`),
}

export const galleryAPI = {
  getCategories:      ()     => api.get('/gallery/categories'),
  adminGetCategories: ()     => api.get('/gallery/admin/categories'),
  getFeatured:    ()     => api.get('/gallery/featured'),
  getCategory:    (slug) => api.get(`/gallery/category/${slug}`),
  upload:         (formData) => api.post('/gallery/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: (e) => e,
  }),
  updateMedia:    (id, data)  => api.put(`/gallery/media/${id}`, data),
  deleteMedia:    (id)        => api.delete(`/gallery/media/${id}`),
  createCategory: (data)      => api.post('/gallery/categories', data),
  updateCategory: (id, data)  => api.put(`/gallery/categories/${id}`, data),
}

export const blogAPI = {
  getPosts:    (params) => api.get('/blog', { params }),
  getBySlug:   (slug)   => api.get(`/blog/${slug}`),
  adminAll:    ()       => api.get('/blog/admin/all'),
  create:      (data)   => api.post('/blog', data),
  update:      (id, d)  => api.put(`/blog/${id}`, d),
  delete:      (id)     => api.delete(`/blog/${id}`),
}

export const inquiryAPI = {
  submit:   (data)   => api.post('/inquiries', data),
  adminAll: (params) => api.get('/inquiries', { params }),
  markRead: (id)     => api.put(`/inquiries/${id}/read`),
}

export const availabilityAPI = {
  getHours:           ()     => api.get('/availability/hours'),
  updateHours:        (data) => api.put('/availability/hours', data),
  getBlocked:         ()     => api.get('/availability/blocked'),
  addBlocked:         (data) => api.post('/availability/blocked', data),
  removeBlocked:      (id)   => api.delete(`/availability/blocked/${id}`),
  getPriceOverrides:  (date) => api.get(`/availability/price-overrides/${date}`),
  setPriceOverride:   (data) => api.post('/availability/price-overrides', data),
  deletePriceOverride:(id)   => api.delete(`/availability/price-overrides/${id}`),
}

export const adminAPI = {
  getDashboard: () => api.get('/admin/dashboard'),
  getSettings:  () => api.get('/admin/settings'),
  updateSettings: (data) => api.put('/admin/settings', { settings: data }),
}
