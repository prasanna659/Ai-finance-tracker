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
  summary: (from, to) => api.get('/transactions/summary', { params: { from, to } }),
}

// AI (unified coach — includes chat, what-if, projections, analysis)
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

// Savings Goals
export const goalApi = {
  list: () => api.get('/goals'),
  create: (data) => api.post('/goals', data),
  contribute: (id, amount) => api.post(`/goals/${id}/contribute`, { amount }),
  update: (id, data) => api.put(`/goals/${id}`, data),
  delete: (id) => api.delete(`/goals/${id}`),
}

// Bill Reminders
export const billApi = {
  list: () => api.get('/bills'),
  upcoming: (days = 30) => api.get('/bills/upcoming', { params: { days } }),
  create: (data) => api.post('/bills', data),
  markPaid: (id) => api.patch(`/bills/${id}/paid`),
  delete: (id) => api.delete(`/bills/${id}`),
}

// Setu Account Aggregator
export const setuApi = {
  initiateSync: () => api.post('/setu/initiate-sync'),
  consents: () => api.get('/setu/consents'),
}

// Payments
export const paymentApi = {
  createOrder: (data) => api.post('/payments/create-order', data),
  verify: (data) => api.post('/payments/verify', data),
  history: (page = 0, size = 20) => api.get(`/payments/history?page=${page}&size=${size}`),
}

// Notifications
export const notificationApi = {
  list: () => api.get('/notifications'),
  unreadCount: () => api.get('/notifications/unread-count'),
  markRead: (id) => api.patch(`/notifications/${id}/read`),
  markAllRead: () => api.post('/notifications/read-all'),
  delete: (id) => api.delete(`/notifications/${id}`),
}

// Health Score
export const healthApi = {
  latest: () => api.get('/health-score'),
  refresh: () => api.post('/health-score/refresh'),
  history: () => api.get('/health-score/history'),
}

// Profile
export const profileApi = {
  get: () => api.get('/profile'),
  update: (data) => api.put('/profile', data),
}
