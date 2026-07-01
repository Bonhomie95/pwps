// src/store/authStore.js
import { create } from 'zustand'

const getStoredUser = () => {
  try { return JSON.parse(localStorage.getItem('pwps_user')) } catch { return null }
}

export const useAuthStore = create((set) => ({
  user: getStoredUser(),
  token: localStorage.getItem('pwps_token'),
  isAuthenticated: !!localStorage.getItem('pwps_token'),

  setAuth: (user, token) => {
    localStorage.setItem('pwps_token', token)
    localStorage.setItem('pwps_user', JSON.stringify(user))
    set({ user, token, isAuthenticated: true })
  },

  logout: () => {
    localStorage.removeItem('pwps_token')
    localStorage.removeItem('pwps_user')
    set({ user: null, token: null, isAuthenticated: false })
  },

  updateUser: (user) => {
    localStorage.setItem('pwps_user', JSON.stringify(user))
    set({ user })
  },
}))
