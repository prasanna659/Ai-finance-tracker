import { create } from 'zustand'

export const useAuthStore = create((set) => ({
  token: localStorage.getItem('wm_token'),
  refreshToken: localStorage.getItem('wm_refresh'),
  user: JSON.parse(localStorage.getItem('wm_user') || 'null'),

  login: (data) => {
    localStorage.setItem('wm_token', data.accessToken)
    localStorage.setItem('wm_refresh', data.refreshToken)
    const user = {
      id: data.userId,
      email: data.email,
      fullName: data.fullName,
      monthlyIncome: data.monthlyIncome,
    }
    localStorage.setItem('wm_user', JSON.stringify(user))
    set({ token: data.accessToken, refreshToken: data.refreshToken, user })
  },

  logout: () => {
    localStorage.removeItem('wm_token')
    localStorage.removeItem('wm_refresh')
    localStorage.removeItem('wm_user')
    set({ token: null, refreshToken: null, user: null })
  },

  updateUser: (updates) => {
    set(state => {
      const user = { ...state.user, ...updates }
      localStorage.setItem('wm_user', JSON.stringify(user))
      return { user }
    })
  },
}))
