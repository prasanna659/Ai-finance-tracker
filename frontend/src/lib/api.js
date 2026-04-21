import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 30000,
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('wm_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    if (error.response?.status === 401) {
      const refresh = localStorage.getItem('wm_refresh')
      if (refresh) {
        try {
          const { data } = await axios.post('/api/auth/refresh', { refreshToken: refresh })
          localStorage.setItem('wm_token', data.accessToken)
          localStorage.setItem('wm_refresh', data.refreshToken)
          error.config.headers.Authorization = `Bearer ${data.accessToken}`
          return api(error.config)
        } catch {
          localStorage.clear()
          window.location.href = '/login'
        }
      } else {
        localStorage.clear()
        window.location.href = '/login'
      }
    }
    return Promise.reject(error)
  }
)

export default api

// Auth
export const authApi = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  refresh: (token) => api.post('/auth/refresh', { refreshToken: token }),
}

// Transactions
export const txApi = {
  list: (page = 0, size = 20) => api.get(`/transactions?page=${page}&size=${size}`),
  filter: (params) => api.get('/transactions/filter', { params }),
  pendingReview: () => api.get('/transactions/pending-review'),
  anomalies: () => api.get('/transactions/anomalies'),
  upload: (file, bankFormat) => {
    const form = new FormData()
    form.append('file', file)
    form.append('bankFormat', bankFormat)
    return api.post('/transactions/upload', form)
  },
  updateCategory: (id, category) => api.patch(`/transactions/${id}/category`, { category }),
  updateMood: (id, moodTag) => api.patch(`/transactions/${id}/mood`, { moodTag }),
  summary: (from, to) => api.get('/transactions/summary', { params: { from, to } }),
}

// AI
export const aiApi = {
  chat: (message) => api.post('/ai/chat', { message }),
  nudges: () => api.get('/ai/nudges'),
  whatif: (data) => api.post('/ai/whatif', data),
  quota: () => api.get('/ai/quota'),
}

// Budgets
export const budgetApi = {
  list: (monthYear) => api.get('/budgets', { params: { monthYear } }),
  create: (data) => api.post('/budgets', data),
  update: (id, data) => api.put(`/budgets/${id}`, data),
  suggestions: () => api.get('/budgets/suggestions'),
}

// Insights
export const insightApi = {
  monthly: (monthYear) => api.get('/insights/monthly', { params: { monthYear } }),
  anomalies: () => api.get('/insights/anomalies'),
  patterns: () => api.get('/insights/patterns'),
}

// Accounts
export const accountApi = {
  list: () => api.get('/accounts'),
  create: (data) => api.post('/accounts', data),
  update: (id, data) => api.put(`/accounts/${id}`, data),
  delete: (id) => api.delete(`/accounts/${id}`),
}

// Net Worth
export const netWorthApi = {
  history: () => api.get('/networth'),
  save: (data) => api.post('/networth/assets', data),
}

// Subscriptions
export const subApi = {
  list: () => api.get('/subscriptions'),
  detect: () => api.get('/subscriptions/detect'),
  summary: () => api.get('/subscriptions/summary'),
  updateStatus: (id, status) => api.patch(`/subscriptions/${id}/status`, { status }),
}

// Splits
export const splitApi = {
  list: () => api.get('/splits'),
  create: (data) => api.post('/splits', data),
  settlement: (id) => api.get(`/splits/${id}/settlement`),
}

// Profile
export const profileApi = {
  get: () => api.get('/profile'),
  update: (data) => api.put('/profile', data),
}
