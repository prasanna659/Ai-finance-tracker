import { useState, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { TrendingDown, TrendingUp, Wallet, AlertTriangle, Upload, CheckCircle, X } from 'lucide-react'
import { txApi, insightApi, budgetApi } from '../lib/api'
import { formatINR, formatDate, getCurrentMonthYear, getCategoryStyle, CATEGORIES } from '../lib/utils'
import KpiCard from '../components/ui/KpiCard'
import SpendingChart from '../components/ui/SpendingChart'
import CategoryPill from '../components/ui/CategoryPill'
import BudgetBar from '../components/ui/BudgetBar'
import PageHeader from '../components/ui/PageHeader'
import toast from 'react-hot-toast'

export default function DashboardPage() {
  const qc = useQueryClient()
  const fileRef = useRef()
  const [bankFormat, setBankFormat] = useState('GENERIC')
  const [uploading, setUploading] = useState(false)

  const monthYear = getCurrentMonthYear()

  const { data: summary } = useQuery({
    queryKey: ['summary', monthYear],
    queryFn: () => insightApi.monthly(monthYear).then(r => r.data),
  })

  const { data: pending } = useQuery({
    queryKey: ['pending-review'],
    queryFn: () => txApi.pendingReview().then(r => r.data),
  })

  const { data: budgets } = useQuery({
    queryKey: ['budgets', monthYear],
    queryFn: () => budgetApi.list(monthYear).then(r => r.data),
  })

  const { data: patterns } = useQuery({
    queryKey: ['patterns'],
    queryFn: () => insightApi.patterns().then(r => r.data),
  })

  const approveMutation = useMutation({
    mutationFn: ({ id, category }) => txApi.updateCategory(id, category),
    onSuccess: () => { qc.invalidateQueries(['pending-review']); qc.invalidateQueries(['summary']) },
  })

  const handleUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    setUploading(true)
    try {
      const { data } = await txApi.upload(file, bankFormat)
      toast.success(`Imported ${data.imported} transactions!`)
      qc.invalidateQueries()
    } catch {
      toast.error('Upload failed. Check file format.')
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  // Build chart data from monthly totals
  const chartData = patterns?.monthly?.map(m => ({
    month: m.month?.slice(5) || m.month,
    amount: Number(m.total) || 0,
  })) || []

  const topCategories = Object.entries(summary?.byCategory || {})
    .sort((a, b) => Number(b[1]) - Number(a[1]))
    .slice(0, 5)

  return (
    <div className="p-6">
      <PageHeader
        title="Dashboard"
        subtitle={`${new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}`}
        actions={
          <div className="flex items-center gap-2">
            <select
              value={bankFormat}
              onChange={e => setBankFormat(e.target.value)}
              className="text-xs py-1.5 px-2"
              style={{ background: '#131920', border: '1px solid #1e2430', color: '#8b92a5', borderRadius: '8px' }}
            >
              <option value="GENERIC">Generic CSV</option>
              <option value="SBI">SBI Bank</option>
              <option value="HDFC">HDFC Bank</option>
              <option value="ICICI">ICICI Bank</option>
            </select>
            <button
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium disabled:opacity-50"
              style={{ background: '#4f8ef7', color: 'white' }}
            >
              <Upload size={14} />
              {uploading ? 'Uploading...' : 'Import CSV'}
            </button>
            <input ref={fileRef} type="file" accept=".csv" className="hidden" onChange={handleUpload} />
          </div>
        }
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <KpiCard
          title="Total Spent"
          value={formatINR(summary?.totalSpent)}
          icon={TrendingDown}
          color="#e05a5a"
          trend={summary?.changePercent}
          subtitle="This month"
        />
        <KpiCard
          title="Transactions"
          value={pending?.length || 0}
          icon={AlertTriangle}
          color="#e09040"
          subtitle="Pending review"
        />
        <KpiCard
          title="Budgets Active"
          value={budgets?.length || 0}
          icon={Wallet}
          color="#4f8ef7"
          subtitle="This month"
        />
        <KpiCard
          title="Savings Rate"
          value={summary?.totalSpent && summary?.prevMonthTotal
            ? `${Math.max(0, Math.round((1 - Number(summary.totalSpent) / Number(summary.prevMonthTotal)) * 100))}%`
            : 'N/A'}
          icon={TrendingUp}
          color="#4caf7d"
          subtitle="vs last month"
        />
      </div>

      {/* Spending Chart */}
      <div className="card p-4 mb-6">
        <h2 className="text-sm font-semibold mb-4" style={{ color: '#e8eaf0' }}>Monthly Spending Trend</h2>
        <SpendingChart data={chartData} />
      </div>

      <div className="grid grid-cols-2 gap-4 mb-6">
        {/* Top Categories */}
        <div className="card p-4">
          <h2 className="text-sm font-semibold mb-4" style={{ color: '#e8eaf0' }}>Top Categories</h2>
          {topCategories.length === 0 ? (
            <p className="text-sm" style={{ color: '#444d5e' }}>No data yet. Import transactions.</p>
          ) : (
            topCategories.map(([cat, amt]) => (
              <div key={cat} className="flex items-center justify-between mb-3">
                <CategoryPill category={cat} />
                <span className="text-sm font-medium" style={{ color: '#e8eaf0' }}>{formatINR(amt)}</span>
              </div>
            ))
          )}
        </div>

        {/* Budgets */}
        <div className="card p-4">
          <h2 className="text-sm font-semibold mb-4" style={{ color: '#e8eaf0' }}>Budget Progress</h2>
          {!budgets || budgets.length === 0 ? (
            <p className="text-sm" style={{ color: '#444d5e' }}>No budgets set. Go to Budgets page.</p>
          ) : (
            budgets.slice(0, 4).map(b => (
              <BudgetBar key={b.id} category={b.category} spent={b.spent} limit={b.monthlyLimit} percent={b.percentUsed} status={b.status} />
            ))
          )}
        </div>
      </div>

      {/* Pending Review */}
      {pending && pending.length > 0 && (
        <div className="card p-4">
          <h2 className="text-sm font-semibold mb-4" style={{ color: '#e8eaf0' }}>
            Transactions to Review
            <span className="ml-2 px-2 py-0.5 rounded-full text-xs" style={{ background: '#2d2214', color: '#e09040' }}>
              {pending.length}
            </span>
          </h2>
          <div className="space-y-2">
            {pending.slice(0, 8).map(tx => (
              <div key={tx.id} className="flex items-center gap-3 p-2 rounded-lg" style={{ background: '#0d1117' }}>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate" style={{ color: '#e8eaf0' }}>{tx.merchant}</p>
                  <p className="text-xs" style={{ color: '#8b92a5' }}>{formatDate(tx.date)}</p>
                </div>
                <CategoryPill category={tx.category} size="xs" />
                <span className="text-sm font-semibold" style={{ color: '#e05a5a' }}>{formatINR(tx.amount)}</span>
                <button
                  onClick={() => approveMutation.mutate({ id: tx.id, category: tx.category })}
                  className="p-1 rounded hover:opacity-70"
                  title="Approve"
                >
                  <CheckCircle size={16} style={{ color: '#4caf7d' }} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* AI Narrative */}
      {summary?.narrative && (
        <div className="card p-4 mt-4" style={{ borderColor: '#4f8ef720' }}>
          <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: '#4f8ef7' }}>AI Insight</p>
          <p className="text-sm leading-relaxed" style={{ color: '#8b92a5' }}>{summary.narrative}</p>
        </div>
      )}
    </div>
  )
}
