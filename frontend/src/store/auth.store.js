// src/store/auth.store.js
import { create } from 'zustand'
import { authAPI } from '../lib/api.js'

const useAuthStore = create((set, get) => ({
  user: (() => {
    try { return JSON.parse(localStorage.getItem('pwps_user')) } catch { return null }
  })(),
  token: localStorage.getItem('pwps_token') || null,
  isLoading: false,
  error: null,

  login: async (email, password) => {
    set({ isLoading: true, error: null })
    try {
      const { data } = await authAPI.login({ email, password })
      localStorage.setItem('pwps_token', data.token)
      localStorage.setItem('pwps_user', JSON.stringify(data.user))
      set({ user: data.user, token: data.token, isLoading: false })
      return data.user
    } catch (err) {
      const msg = err.response?.data?.error || 'Login failed'
      set({ error: msg, isLoading: false })
      throw new Error(msg)
    }
  },

  register: async (formData) => {
    set({ isLoading: true, error: null })
    try {
      const { data } = await authAPI.register(formData)
      localStorage.setItem('pwps_token', data.token)
      localStorage.setItem('pwps_user', JSON.stringify(data.user))
      set({ user: data.user, token: data.token, isLoading: false })
      return data.user
    } catch (err) {
      const msg = err.response?.data?.error || 'Registration failed'
      set({ error: msg, isLoading: false })
      throw new Error(msg)
    }
  },

  logout: () => {
    localStorage.removeItem('pwps_token')
    localStorage.removeItem('pwps_user')
    set({ user: null, token: null })
  },

  isAdmin: () => get().user?.role === 'ADMIN',
  isAuthenticated: () => !!get().token,
}))

export default useAuthStore
