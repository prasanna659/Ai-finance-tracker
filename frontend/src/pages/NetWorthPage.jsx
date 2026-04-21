import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, TrendingUp } from 'lucide-react'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { netWorthApi } from '../lib/api'
import { formatINR } from '../lib/utils'
import PageHeader from '../components/ui/PageHeader'
import Modal from '../components/ui/Modal'
import toast from 'react-hot-toast'

const DEFAULT_ASSETS = { savings: '', fd: '', stocks: '', mutualFunds: '', gold: '', other: '' }
const DEFAULT_LIABILITIES = { homeLoan: '', personalLoan: '', creditCard: '', other: '' }

export default function NetWorthPage() {
  const qc = useQueryClient()
  const [modal, setModal] = useState(false)
  const [assets, setAssets] = useState(DEFAULT_ASSETS)
  const [liabilities, setLiabilities] = useState(DEFAULT_LIABILITIES)

  const { data: history = [] } = useQuery({
    queryKey: ['networth'],
    queryFn: () => netWorthApi.history().then(r => r.data),
  })

  const saveMutation = useMutation({
    mutationFn: () => {
      const a = Object.fromEntries(Object.entries(assets).filter(([, v]) => v).map(([k, v]) => [k, parseFloat(v)]))
      const l = Object.fromEntries(Object.entries(liabilities).filter(([, v]) => v).map(([k, v]) => [k, parseFloat(v)]))
      return netWorthApi.save({ assets: a, liabilities: l })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['networth'] })
      setModal(false)
      toast.success('Net worth snapshot saved')
    },
  })

  const chartData = [...history].reverse().map(h => ({
    date: h.date,
    netWorth: Number(h.netWorth),
    assets: Number(h.totalAssets),
    liabilities: Number(h.totalLiabilities),
  }))

  const latest = history[0]

  return (
    <div className="p-6">
      <PageHeader
        title="Net Worth"
        subtitle="Track your financial health over time"
        actions={
          <button
            onClick={() => setModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium"
            style={{ background: '#4f8ef7', color: 'white' }}
          >
            <Plus size={14} /> Update Snapshot
          </button>
        }
      />

      {/* Current snapshot */}
      {latest && (
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="card p-4">
            <p className="text-xs uppercase tracking-wider mb-1" style={{ color: '#8b92a5' }}>Total Assets</p>
            <p className="text-2xl font-bold" style={{ color: '#4caf7d' }}>{formatINR(latest.totalAssets)}</p>
          </div>
          <div className="card p-4">
            <p className="text-xs uppercase tracking-wider mb-1" style={{ color: '#8b92a5' }}>Total Liabilities</p>
            <p className="text-2xl font-bold" style={{ color: '#e05a5a' }}>{formatINR(latest.totalLiabilities)}</p>
          </div>
          <div className="card p-4">
            <p className="text-xs uppercase tracking-wider mb-1" style={{ color: '#8b92a5' }}>Net Worth</p>
            <p className="text-2xl font-bold" style={{ color: Number(latest.netWorth) >= 0 ? '#4caf7d' : '#e05a5a' }}>
              {formatINR(latest.netWorth)}
            </p>
          </div>
        </div>
      )}

      {/* Chart */}
      <div className="card p-5 mb-6">
        <h2 className="text-sm font-semibold mb-4" style={{ color: '#e8eaf0' }}>Net Worth Trend</h2>
        {chartData.length < 2 ? (
          <div className="text-center py-8">
            <p className="text-sm mb-2" style={{ color: '#8b92a5' }}>Add at least 2 snapshots to see the trend.</p>
            <button onClick={() => setModal(true)} className="text-sm" style={{ color: '#4f8ef7' }}>+ Add snapshot</button>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="nwGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#4caf7d" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#4caf7d" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e2430" vertical={false} />
              <XAxis dataKey="date" tick={{ fill: '#444d5e', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#444d5e', fontSize: 11 }} axisLine={false} tickLine={false}
                tickFormatter={v => `₹${(v / 100000).toFixed(1)}L`} />
              <Tooltip formatter={(v) => formatINR(v)} contentStyle={{ background: '#131920', border: '1px solid #1e2430', borderRadius: '8px', color: '#e8eaf0' }} />
              <Area type="monotone" dataKey="netWorth" stroke="#4caf7d" strokeWidth={2} fill="url(#nwGrad)" name="Net Worth" />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* History */}
      {history.length > 0 && (
        <div className="card p-5">
          <h2 className="text-sm font-semibold mb-4" style={{ color: '#e8eaf0' }}>Snapshot History</h2>
          <div className="space-y-2">
            {history.map((h, i) => (
              <div key={i} className="flex items-center justify-between p-3 rounded-lg" style={{ background: '#0d1117' }}>
                <p className="text-sm" style={{ color: '#8b92a5' }}>{h.date}</p>
                <div className="flex items-center gap-6">
                  <div className="text-right">
                    <p className="text-xs" style={{ color: '#444d5e' }}>Assets</p>
                    <p className="text-sm font-medium" style={{ color: '#4caf7d' }}>{formatINR(h.totalAssets)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs" style={{ color: '#444d5e' }}>Liabilities</p>
                    <p className="text-sm font-medium" style={{ color: '#e05a5a' }}>{formatINR(h.totalLiabilities)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs" style={{ color: '#444d5e' }}>Net Worth</p>
                    <p className="text-sm font-bold" style={{ color: Number(h.netWorth) >= 0 ? '#4caf7d' : '#e05a5a' }}>{formatINR(h.netWorth)}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <Modal open={modal} onClose={() => setModal(false)} title="Update Net Worth Snapshot" width="520px">
        <div className="grid grid-cols-2 gap-6">
          <div>
            <h3 className="text-sm font-semibold mb-3" style={{ color: '#4caf7d' }}>Assets (₹)</h3>
            {[
              { key: 'savings', label: 'Savings Account' },
              { key: 'fd', label: 'Fixed Deposits' },
              { key: 'stocks', label: 'Stocks' },
              { key: 'mutualFunds', label: 'Mutual Funds' },
              { key: 'gold', label: 'Gold' },
              { key: 'other', label: 'Other Assets' },
            ].map(({ key, label }) => (
              <div key={key} className="mb-3">
                <label className="block text-xs mb-1" style={{ color: '#8b92a5' }}>{label}</label>
                <input type="number" value={assets[key]} onChange={e => setAssets(a => ({ ...a, [key]: e.target.value }))}
                  placeholder="0" className="w-full text-sm" />
              </div>
            ))}
          </div>
          <div>
            <h3 className="text-sm font-semibold mb-3" style={{ color: '#e05a5a' }}>Liabilities (₹)</h3>
            {[
              { key: 'homeLoan', label: 'Home Loan' },
              { key: 'personalLoan', label: 'Personal Loan' },
              { key: 'creditCard', label: 'Credit Card Outstanding' },
              { key: 'other', label: 'Other Liabilities' },
            ].map(({ key, label }) => (
              <div key={key} className="mb-3">
                <label className="block text-xs mb-1" style={{ color: '#8b92a5' }}>{label}</label>
                <input type="number" value={liabilities[key]} onChange={e => setLiabilities(l => ({ ...l, [key]: e.target.value }))}
                  placeholder="0" className="w-full text-sm" />
              </div>
            ))}
          </div>
        </div>
        <button
          onClick={() => saveMutation.mutate()}
          disabled={saveMutation.isPending}
          className="w-full mt-4 py-2.5 rounded-lg font-semibold text-sm disabled:opacity-50"
          style={{ background: '#4f8ef7', color: 'white' }}
        >
          {saveMutation.isPending ? 'Saving...' : 'Save Snapshot'}
        </button>
      </Modal>
    </div>
  )
}
