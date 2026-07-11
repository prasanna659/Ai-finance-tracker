import { useRef, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { TrendingDown, TrendingUp, Wallet, AlertTriangle, Upload, CheckCircle, Bell, Target, Activity } from 'lucide-react'
import { txApi, insightApi, budgetApi, healthApi, billApi, goalApi, notificationApi } from '../lib/api'
import { formatINR, formatDate, getCurrentMonthYear } from '../lib/utils'
import { useAuthStore } from '../store/authStore'
import KpiCard from '../components/ui/KpiCard'
import SpendingChart from '../components/ui/SpendingChart'
import CategoryPill from '../components/ui/CategoryPill'
import BudgetBar from '../components/ui/BudgetBar'
import PageHeader from '../components/ui/PageHeader'
import toast from 'react-hot-toast'

const GRADE_COLOR = { A: '#4caf7d', B: '#4f8ef7', C: '#d4c46f', D: '#e09040', F: '#e05a5a' }

export default function DashboardPage() {
  const qc = useQueryClient()
  const fileRef = useRef()
  const [bankFormat, setBankFormat] = useState('GENERIC')
  const [uploading, setUploading] = useState(false)
  const { user } = useAuthStore()

  const monthYear = getCurrentMonthYear()

  const { data: summary } = useQuery({ queryKey: ['summary', monthYear], queryFn: () => insightApi.monthly(monthYear).then(r => r.data) })
  const { data: pending } = useQuery({ queryKey: ['pending-review'], queryFn: () => txApi.pendingReview().then(r => r.data) })
  const { data: budgets } = useQuery({ queryKey: ['budgets', monthYear], queryFn: () => budgetApi.list(monthYear).then(r => r.data) })
  const { data: patterns } = useQuery({ queryKey: ['patterns'], queryFn: () => insightApi.patterns().then(r => r.data) })
  const { data: healthScore } = useQuery({ queryKey: ['health-score'], queryFn: () => healthApi.latest().then(r => r.data) })
  const { data: upcomingBills = [] } = useQuery({ queryKey: ['bills-upcoming'], queryFn: () => billApi.upcoming(7).then(r => r.data) })
  const { data: goals = [] } = useQuery({ queryKey: ['goals'], queryFn: () => goalApi.list().then(r => r.data) })
  const { data: unreadNotif } = useQuery({ queryKey: ['notif-count'], queryFn: () => notificationApi.unreadCount().then(r => r.data) })

  const approveMutation = useMutation({
    mutationFn: ({ id, category }) => txApi.updateCategory(id, category),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['pending-review'] }); qc.invalidateQueries({ queryKey: ['summary'] }) },
  })

  const handleUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    setUploading(true)
    try {
      const { data } = await txApi.upload(file, bankFormat)
      toast.success(`Imported ${data.imported} transactions!`)
      qc.invalidateQueries()
    } catch { toast.error('Upload failed. Check file format.') }
    finally { setUploading(false); e.target.value = '' }
  }

  const chartData = patterns?.monthly?.map(m => ({ month: m.month?.slice(5) || m.month, amount: Number(m.total) || 0 })) || []
  const topCategories = Object.entries(summary?.byCategory || {}).sort((a, b) => Number(b[1]) - Number(a[1])).slice(0, 5)

  const monthlyIncome = Number(user?.monthlyIncome || 0)
  const totalSpent = Number(summary?.totalSpent || 0)
  const savingsRateValue = monthlyIncome > 0
    ? `${Math.max(0, Math.round(((monthlyIncome - totalSpent) / monthlyIncome) * 100))}%`
    : 'N/A'

  const activeGoals = goals.filter(g => g.status === 'ACTIVE').slice(0, 3)

  return (
    <div className="p-6">
      <PageHeader
        title="Dashboard"
        subtitle={new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
        actions={
          <div className="flex items-center gap-2">
            {(unreadNotif?.count > 0) && (
              <div className="relative">
                <Bell size={18} style={{ color: '#8b92a5' }} />
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full text-xs flex items-center justify-center font-bold"
                  style={{ background: '#e05a5a', color: 'white', fontSize: '10px' }}>
                  {unreadNotif.count > 9 ? '9+' : unreadNotif.count}
                </span>
              </div>
            )}
            <select value={bankFormat} onChange={e => setBankFormat(e.target.value)} className="text-xs py-1.5 px-2"
              style={{ background: '#131920', border: '1px solid #1e2430', color: '#8b92a5', borderRadius: '8px' }}>
              <option value="GENERIC">Generic CSV</option>
              <option value="SBI">SBI Bank</option>
              <option value="HDFC">HDFC Bank</option>
              <option value="ICICI">ICICI Bank</option>
            </select>
            <button onClick={() => fileRef.current?.click()} disabled={uploading}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium disabled:opacity-50"
              style={{ background: '#4f8ef7', color: 'white' }}>
              <Upload size={14} />
              {uploading ? 'Uploading...' : 'Import CSV'}
            </button>
            <input ref={fileRef} type="file" accept=".csv" className="hidden" onChange={handleUpload} />
          </div>
        }
      />

      {/* KPI Cards row 1 */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <KpiCard title="Total Spent" value={formatINR(summary?.totalSpent)} icon={TrendingDown} color="#e05a5a"
          trend={summary?.changePercent} subtitle="This month" />
        <KpiCard title="Savings Rate" value={savingsRateValue} icon={TrendingUp} color="#4caf7d"
          subtitle={monthlyIncome > 0 ? 'of monthly income' : 'vs last month'} />
        <KpiCard title="Pending Review" value={pending?.length || 0} icon={AlertTriangle} color="#e09040"
          subtitle="transactions" />
        <KpiCard title="Active Budgets" value={budgets?.length || 0} icon={Wallet} color="#4f8ef7"
          subtitle="this month" />
      </div>

      {/* Health Score + Bills + Goals row */}
      <div className="grid grid-cols-3 gap-4 mb-6">

        {/* Financial Health Score */}
        <div className="card p-4">
          <div className="flex items-center gap-2 mb-3">
            <Activity size={14} style={{ color: '#c46fd4' }} />
            <p className="text-sm font-semibold" style={{ color: '#e8eaf0' }}>Financial Health</p>
          </div>
          {healthScore ? (
            <div className="flex items-center gap-4">
              <div className="relative">
                <svg viewBox="0 0 40 40" className="w-16 h-16">
                  <circle cx="20" cy="20" r="16" fill="none" stroke="#1e2430" strokeWidth="4" />
                  <circle cx="20" cy="20" r="16" fill="none"
                    stroke={GRADE_COLOR[healthScore.grade] || '#4f8ef7'}
                    strokeWidth="4" strokeLinecap="round"
                    strokeDasharray={`${(healthScore.score / 100) * 100.5} 100.5`}
                    transform="rotate(-90 20 20)" />
                </svg>
                <span className="absolute inset-0 flex items-center justify-center text-sm font-bold" style={{ color: '#e8eaf0' }}>
                  {healthScore.score}
                </span>
              </div>
              <div>
                <p className="text-xl font-bold" style={{ color: GRADE_COLOR[healthScore.grade] || '#4f8ef7' }}>Grade {healthScore.grade}</p>
                <p className="text-xs" style={{ color: '#8b92a5' }}>{healthScore.suggestions?.[0]?.slice(0, 45)}...</p>
              </div>
            </div>
          ) : (
            <p className="text-xs" style={{ color: '#444d5e' }}>Score not yet calculated.</p>
          )}
        </div>

        {/* Upcoming Bills */}
        <div className="card p-4">
          <div className="flex items-center gap-2 mb-3">
            <Bell size={14} style={{ color: '#e09040' }} />
            <p className="text-sm font-semibold" style={{ color: '#e8eaf0' }}>Upcoming Bills</p>
          </div>
          {upcomingBills.length === 0 ? (
            <p className="text-xs" style={{ color: '#444d5e' }}>No bills due in the next 7 days.</p>
          ) : (
            <div className="space-y-2">
              {upcomingBills.slice(0, 3).map(b => (
                <div key={b.id} className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium" style={{ color: '#e8eaf0' }}>{b.title}</p>
                    <p className="text-xs" style={{ color: b.daysUntilDue <= 1 ? '#e05a5a' : '#8b92a5' }}>
                      {b.daysUntilDue === 0 ? 'Due today' : `${b.daysUntilDue}d left`}
                    </p>
                  </div>
                  {b.amount && <p className="text-xs font-semibold" style={{ color: '#e8eaf0' }}>{formatINR(b.amount)}</p>}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Savings Goals */}
        <div className="card p-4">
          <div className="flex items-center gap-2 mb-3">
            <Target size={14} style={{ color: '#4caf7d' }} />
            <p className="text-sm font-semibold" style={{ color: '#e8eaf0' }}>Savings Goals</p>
          </div>
          {activeGoals.length === 0 ? (
            <p className="text-xs" style={{ color: '#444d5e' }}>No active savings goals.</p>
          ) : (
            <div className="space-y-3">
              {activeGoals.map(g => (
                <div key={g.id}>
                  <div className="flex justify-between mb-0.5">
                    <p className="text-xs font-medium truncate" style={{ color: '#e8eaf0', maxWidth: '120px' }}>{g.title}</p>
                    <p className="text-xs" style={{ color: '#4caf7d' }}>{Number(g.percentComplete || 0).toFixed(0)}%</p>
                  </div>
                  <div className="h-1.5 rounded-full overflow-hidden" style={{ background: '#1e2430' }}>
                    <div className="h-full rounded-full" style={{ width: `${Math.min(g.percentComplete || 0, 100)}%`, background: '#4caf7d' }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Chart + Categories + Budgets */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="col-span-2 card p-4">
          <h2 className="text-sm font-semibold mb-4" style={{ color: '#e8eaf0' }}>Monthly Spending Trend</h2>
          <SpendingChart data={chartData} />
        </div>

        <div className="card p-4">
          <h2 className="text-sm font-semibold mb-4" style={{ color: '#e8eaf0' }}>Top Categories</h2>
          {topCategories.length === 0 ? (
            <p className="text-sm" style={{ color: '#444d5e' }}>No data yet. Import transactions.</p>
          ) : topCategories.map(([cat, amt]) => (
            <div key={cat} className="flex items-center justify-between mb-3">
              <CategoryPill category={cat} />
              <span className="text-sm font-medium" style={{ color: '#e8eaf0' }}>{formatINR(amt)}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Budget Progress */}
      {budgets && budgets.length > 0 && (
        <div className="card p-4 mb-6">
          <h2 className="text-sm font-semibold mb-4" style={{ color: '#e8eaf0' }}>Budget Progress</h2>
          <div className="grid grid-cols-2 gap-x-8">
            {budgets.slice(0, 6).map(b => (
              <BudgetBar key={b.id} category={b.category} spent={b.spent}
                limit={b.monthlyLimit} percent={b.percentUsed} status={b.status} />
            ))}
          </div>
        </div>
      )}

      {/* Pending Review */}
      {pending && pending.length > 0 && (
        <div className="card p-4 mb-6">
          <h2 className="text-sm font-semibold mb-4" style={{ color: '#e8eaf0' }}>
            Transactions to Review
            <span className="ml-2 px-2 py-0.5 rounded-full text-xs" style={{ background: '#2d2214', color: '#e09040' }}>
              {pending.length}
            </span>
          </h2>
          <div className="space-y-2">
            {pending.slice(0, 6).map(tx => (
              <div key={tx.id} className="flex items-center gap-3 p-2 rounded-lg" style={{ background: '#0d1117' }}>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate" style={{ color: '#e8eaf0' }}>{tx.merchant}</p>
                  <p className="text-xs" style={{ color: '#8b92a5' }}>{formatDate(tx.date)}</p>
                </div>
                <CategoryPill category={tx.category} size="xs" />
                <span className="text-sm font-semibold" style={{ color: '#e05a5a' }}>{formatINR(tx.amount)}</span>
                <button onClick={() => approveMutation.mutate({ id: tx.id, category: tx.category })}
                  className="p-1 rounded hover:opacity-70" title="Approve">
                  <CheckCircle size={16} style={{ color: '#4caf7d' }} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* AI Narrative */}
      {summary?.narrative && (
        <div className="card p-4" style={{ borderColor: '#4f8ef720' }}>
          <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: '#4f8ef7' }}>AI Insight</p>
          <p className="text-sm leading-relaxed" style={{ color: '#8b92a5' }}>{summary.narrative}</p>
        </div>
      )}
    </div>
  )
}
