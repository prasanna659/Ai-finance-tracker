import { NavLink, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, ArrowLeftRight, Wallet, Target, BarChart3,
  TrendingUp, RefreshCw, User, LogOut, Sparkles, Bell,
  Bot, Activity, PiggyBank, CreditCard, FileText, LineChart, Scan, Download
} from 'lucide-react'
import { useAuthStore } from '../../store/authStore'
import { useQuery } from '@tanstack/react-query'
import { accountApi, notificationApi } from '../../lib/api'

const NAV = [
  { to: '/dashboard',      icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/transactions',   icon: ArrowLeftRight,  label: 'Transactions' },
  { to: '/accounts',       icon: Wallet,          label: 'Accounts' },
  { to: '/budgets',        icon: Target,          label: 'Budgets' },
  { to: '/insights',       icon: BarChart3,       label: 'Insights' },
  { to: '/networth',       icon: TrendingUp,      label: 'Net Worth' },
  { to: '/investments',    icon: LineChart,       label: 'Investments' },
  { to: '/recurrings',     icon: RefreshCw,       label: 'Subscriptions' },
  { to: '/goals',          icon: PiggyBank,       label: 'Goals' },
  { to: '/bills',          icon: FileText,        label: 'Bills & EMI' },
  { to: '/payments',       icon: CreditCard,      label: 'Payments' },
  { to: '/receipts',       icon: Scan,            label: 'Receipt Scanner' },
  { to: '/reports',        icon: Download,        label: 'Reports' },
  { to: '/health',         icon: Activity,        label: 'Health Score' },
  { to: '/ai',             icon: Bot,             label: 'AI Coach' },
  { to: '/notifications',  icon: Bell,            label: 'Notifications' },
]

export default function Sidebar() {
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()

  const { data: accounts } = useQuery({
    queryKey: ['accounts'],
    queryFn: () => accountApi.list().then(r => r.data),
    staleTime: 60000,
  })

  const { data: unreadNotif } = useQuery({
    queryKey: ['notif-count'],
    queryFn: () => notificationApi.unreadCount().then(r => r.data),
    staleTime: 30000,
  })

  const unreadCount = unreadNotif?.count || 0

  const grouped = accounts?.reduce((acc, a) => {
    const key = a.type
    if (!acc[key]) acc[key] = []
    acc[key].push(a)
    return acc
  }, {}) || {}

  const typeLabel = {
    CREDIT_CARD: 'Credit Cards',
    SAVINGS: 'Savings',
    FD: 'Fixed Deposits',
    INVESTMENT: 'Investments',
    LOAN: 'Loans',
  }

  return (
    <aside className="w-52 flex-shrink-0 flex flex-col h-full overflow-y-auto" style={{ background: '#0a0d12', borderRight: '1px solid #1e2430' }}>
      {/* Logo */}
      <div className="px-4 py-5 flex items-center gap-2">
        <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #4f8ef7, #c46fd4)' }}>
          <Sparkles size={14} color="white" />
        </div>
        <span className="font-bold text-base gradient-text">WealthMind</span>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-2 space-y-0.5">
        {NAV.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-all ${
                isActive ? 'text-white font-medium' : 'text-[#8b92a5] hover:text-white hover:bg-white/5'
              }`
            }
            style={({ isActive }) => isActive ? { background: 'rgba(79,142,247,0.12)', color: '#4f8ef7' } : {}}
          >
            <Icon size={15} />
            <span className="flex-1">{label}</span>
            {to === '/notifications' && unreadCount > 0 && (
              <span className="text-xs font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center"
                style={{ background: '#e05a5a', color: 'white', fontSize: '10px' }}>
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Accounts mini list */}
      {Object.keys(grouped).length > 0 && (
        <div className="px-3 py-3 border-t" style={{ borderColor: '#1e2430' }}>
          <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: '#444d5e' }}>Accounts</p>
          {Object.entries(grouped).map(([type, accs]) => (
            <div key={type} className="mb-2">
              <p className="text-xs mb-1" style={{ color: '#444d5e' }}>{typeLabel[type] || type}</p>
              {accs.map(a => (
                <div key={a.id} className="flex items-center justify-between py-0.5">
                  <span className="text-xs truncate" style={{ color: '#8b92a5', maxWidth: '100px' }}>{a.name}</span>
                  <span className="text-xs font-medium" style={{ color: '#4caf7d' }}>
                    ₹{Number(a.balance).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                  </span>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}

      {/* User */}
      <div className="px-3 py-3 border-t" style={{ borderColor: '#1e2430' }}>
        <button
          onClick={() => navigate('/profile')}
          className="flex items-center gap-2 w-full mb-2 hover:opacity-80"
        >
          <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
            style={{ background: '#1e2430', color: '#4f8ef7' }}>
            {user?.fullName?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || 'U'}
          </div>
          <div className="flex-1 text-left min-w-0">
            <p className="text-xs font-medium truncate" style={{ color: '#e8eaf0' }}>{user?.fullName || 'User'}</p>
            <p className="text-xs truncate" style={{ color: '#444d5e' }}>{user?.email}</p>
          </div>
        </button>
        <button
          onClick={logout}
          className="flex items-center gap-2 text-xs w-full px-2 py-1.5 rounded-lg hover:bg-white/5"
          style={{ color: '#8b92a5' }}
        >
          <LogOut size={13} /> Sign out
        </button>
      </div>
    </aside>
  )
}
