export const CATEGORIES = [
  'Groceries', 'Restaurants', 'Transportation', 'Entertainment',
  'Shopping', 'Subscriptions', 'EMI / Rent', 'Income',
  'Healthcare', 'Utilities', 'Travel', 'Education', 'Other'
]

export const CATEGORY_STYLES = {
  'Subscriptions':   { bg: '#1a2d1a', text: '#4caf7d' },
  'Groceries':       { bg: '#1a2d25', text: '#26c281' },
  'Transportation':  { bg: '#2d2214', text: '#e09040' },
  'Entertainment':   { bg: '#2a1a2d', text: '#c46fd4' },
  'Restaurants':     { bg: '#2d1e14', text: '#e07a40' },
  'Shopping':        { bg: '#1a1a2d', text: '#6fa0e0' },
  'EMI / Rent':      { bg: '#1e2430', text: '#8b92a5' },
  'Income':          { bg: '#1a2d1a', text: '#4caf7d' },
  'Healthcare':      { bg: '#2d1a1a', text: '#e05a5a' },
  'Utilities':       { bg: '#1a2030', text: '#5a8ae0' },
  'Travel':          { bg: '#2d2a14', text: '#d4c46f' },
  'Education':       { bg: '#1a2a2d', text: '#4fc4cf' },
  'Other':           { bg: '#1e2430', text: '#8b92a5' },
}

export function getCategoryStyle(category) {
  return CATEGORY_STYLES[category] || CATEGORY_STYLES['Other']
}

export function formatINR(amount) {
  if (amount === null || amount === undefined) return '₹0'
  const num = typeof amount === 'string' ? parseFloat(amount) : amount
  if (isNaN(num)) return '₹0'
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num)
}

export function formatDate(dateStr) {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

export function getCurrentMonthYear() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

export function getMonthRange(monthYear) {
  const [year, month] = monthYear.split('-').map(Number)
  const from = new Date(year, month - 1, 1)
  const to = new Date(year, month, 0)
  return {
    from: from.toISOString().split('T')[0],
    to: to.toISOString().split('T')[0],
  }
}

export function clsx(...classes) {
  return classes.filter(Boolean).join(' ')
}

export const MOOD_STYLES = {
  IMPULSE:   { bg: '#2d1a1a', text: '#e05a5a', label: 'Impulse' },
  PLANNED:   { bg: '#1a2d1a', text: '#4caf7d', label: 'Planned' },
  REGRET:    { bg: '#2d2214', text: '#e09040', label: 'Regret' },
  NECESSITY: { bg: '#1a1a2d', text: '#6fa0e0', label: 'Necessity' },
}
