// src/lib/api.js — Axios client and typed-ish endpoint helpers.
import axios from 'axios'

export const TOKEN_KEY = 'pwps_token'
export const USER_KEY = 'pwps_user'

// In production this points at the Render service (VITE_API_URL); in dev it
// falls back to /api, which Vite proxies to the local backend.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 30_000,
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (res) => res,
  (error) => {
    // An expired or revoked token: clear it and send the user to sign in.
    // A 403 is a *permissions* failure, not an auth failure, so it is left alone.
    if (error.response?.status === 401) {
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(USER_KEY)
      const { pathname } = window.location
      if (!pathname.startsWith('/auth')) {
        window.location.assign(`/auth/login?next=${encodeURIComponent(pathname)}`)
      }
    }
    return Promise.reject(error)
  },
)

/** Pull a human-readable message out of an axios error. */
export const apiErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  const data = error?.response?.data
  if (data?.details?.length) return data.details[0].message
  if (data?.error) return data.error
  if (error?.code === 'ECONNABORTED') return 'The request timed out. Please try again.'
  if (!error?.response) return 'Cannot reach the server. Check your connection.'
  return fallback
}

export default api

// ─── ENDPOINTS ───────────────────────────────────────────────────────────────
// Each helper returns the response body directly, so callers don't repeat `.data`.
const get = (url, config) => api.get(url, config).then((r) => r.data)
// An action is sent only once, so it waits out the free server's wake-up, which can take a
// minute after a quiet spell. A read that runs out of time is tried again (queryClient.js).
const ACTION = { timeout: 90_000 }
const post = (url, body, config) => api.post(url, body, { ...ACTION, ...config }).then((r) => r.data)
const put = (url, body, config) => api.put(url, body, { ...ACTION, ...config }).then((r) => r.data)
const del = (url, config) => api.delete(url, { ...ACTION, ...config }).then((r) => r.data)

export const authAPI = {
  register: (data) => post('/auth/register', data),
  login: (data) => post('/auth/login', data),
  me: () => get('/auth/me'),
  update: (data) => put('/auth/me', data),
  changePassword: (data) => put('/auth/me/password', data),
}

export const bookingAPI = {
  getCalendar: (month, service) => get(`/bookings/calendar/${month}`, { params: { service } }),
  getSlots: (date, service) => get(`/bookings/slots/${date}`, { params: { service } }),
  create: (data) => post('/bookings', data),
  getByRef: (ref) => get(`/bookings/ref/${ref}`),
  move: (ref, data) => post(`/bookings/ref/${ref}/move`, data),
  getMine: () => get('/bookings/mine'),
  adminGetAll: (params) => get('/bookings/admin', { params }),
  adminUpdate: (id, data) => put(`/bookings/admin/${id}/status`, data),
  addPayment: (id, data) => post(`/bookings/admin/${id}/payments`, data),
  removePayment: (id, paymentId) => del(`/bookings/admin/${id}/payments/${paymentId}`),
}

export const extraAPI = {
  getAll: () => get('/extras'),
  adminAll: () => get('/extras/admin/all'),
  create: (data) => post('/extras', data),
  update: (id, data) => put(`/extras/${id}`, data),
  remove: (id) => del(`/extras/${id}`),
}

export const deliveryAPI = {
  getStatus: (token) => get(`/deliveries/open/${token}`),
  open: (token, code) => post(`/deliveries/open/${token}`, { code }),
  adminAll: () => get('/deliveries/admin'),
  adminGet: (id) => get(`/deliveries/admin/${id}`),
  create: (data) => post('/deliveries/admin', data),
  update: (id, data) => put(`/deliveries/admin/${id}`, data),
  remove: (id) => del(`/deliveries/admin/${id}`, { timeout: 180_000 }), // hundreds of files
  email: (id) => post(`/deliveries/admin/${id}/email`),
  startUpload: (id) => post(`/deliveries/admin/${id}/uploads`),
  addPhoto: (id, data) => post(`/deliveries/admin/${id}/photos`, data),
  removePhoto: (id, photoId) => del(`/deliveries/admin/${id}/photos/${photoId}`),
}

export const serviceAPI = {
  getAll: () => get('/services'),
  getBySlug: (slug) => get(`/services/${slug}`),
  adminAll: () => get('/services/admin/all'),
  create: (data) => post('/services', data),
  update: (id, data) => put(`/services/${id}`, data),
  remove: (id) => del(`/services/${id}`),
}

export const galleryAPI = {
  getCategories: () => get('/gallery/categories'),
  adminGetCategories: () => get('/gallery/admin/categories'),
  getFeatured: () => get('/gallery/featured'),
  getCategory: (slug) => get(`/gallery/category/${slug}`),
  upload: (formData, onUploadProgress) =>
    post('/gallery/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 180_000, // large videos
      onUploadProgress,
    }),
  updateMedia: (id, data) => put(`/gallery/media/${id}`, data),
  deleteMedia: (id) => del(`/gallery/media/${id}`),
  createCategory: (data) => post('/gallery/categories', data),
  updateCategory: (id, data) => put(`/gallery/categories/${id}`, data),
  deleteCategory: (id) => del(`/gallery/categories/${id}`),
}

export const blogAPI = {
  getPosts: (params) => get('/blog', { params }),
  getTags: () => get('/blog/tags'),
  getBySlug: (slug) => get(`/blog/${slug}`),
  adminAll: () => get('/blog/admin/all'),
  adminGetById: (id) => get(`/blog/admin/${id}`),
  create: (data) => post('/blog', data),
  update: (id, data) => put(`/blog/${id}`, data),
  remove: (id) => del(`/blog/${id}`),
}

export const inquiryAPI = {
  submit: (data) => post('/inquiries', data),
  adminAll: (params) => get('/inquiries', { params }),
  markRead: (id) => put(`/inquiries/${id}/read`),
  remove: (id) => del(`/inquiries/${id}`),
}

export const availabilityAPI = {
  getHours: () => get('/availability/hours'),
  updateHours: (data) => put('/availability/hours', data),
  getBlocked: () => get('/availability/blocked'),
  addBlocked: (data) => post('/availability/blocked', data),
  removeBlocked: (id) => del(`/availability/blocked/${id}`),
  getPriceOverrides: (date) => get(`/availability/price-overrides/${date}`),
  setPriceOverride: (data) => post('/availability/price-overrides', data),
  deletePriceOverride: (id) => del(`/availability/price-overrides/${id}`),
}

export const adminAPI = {
  getDashboard: () => get('/admin/dashboard'),
  getPerformance: () => get('/admin/performance'),
  getSettings: () => get('/admin/settings'),
  getPublicSettings: () => get('/admin/public-settings'),
  updateSettings: (settings) => put('/admin/settings', { settings }),
}
