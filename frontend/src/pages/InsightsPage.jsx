import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { AlertTriangle, TrendingDown, TrendingUp, BarChart2 } from 'lucide-react'
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend
} from 'recharts'
import { insightApi } from '../lib/api'
import { formatINR, getCurrentMonthYear, getCategoryStyle, formatDate } from '../lib/utils'
import PageHeader from '../components/ui/PageHeader'
import CategoryPill from '../components/ui/CategoryPill'

const RADIAN = Math.PI / 180
const renderLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }) => {
  if (percent < 0.05) return null
  const r = innerRadius + (outerRadius - innerRadius) * 0.5
  const x = cx + r * Math.cos(-midAngle * RADIAN)
  const y = cy + r * Math.sin(-midAngle * RADIAN)
  return <text x={x} y={y} fill="white" textAnchor="middle" dominantBaseline="central" fontSize={11}>{`${(percent * 100).toFixed(0)}%`}</text>
}

export default function InsightsPage() {
  const [monthYear, setMonthYear] = useState(getCurrentMonthYear())

  const { data: monthly } = useQuery({
    queryKey: ['insights-monthly', monthYear],
    queryFn: () => insightApi.monthly(monthYear).then(r => r.data),
  })

  const { data: anomalies = [] } = useQuery({
    queryKey: ['anomalies'],
    queryFn: () => insightApi.anomalies().then(r => r.data),
  })

  const { data: patterns } = useQuery({
    queryKey: ['patterns'],
    queryFn: () => insightApi.patterns().then(r => r.data),
  })

  const pieData = Object.entries(monthly?.byCategory || {}).map(([name, value]) => ({
    name, value: Number(value)
  })).filter(d => d.value > 0)

  const barData = patterns?.monthly?.map(m => ({
    month: m.month?.slice(5) || m.month,
    amount: Number(m.total) || 0,
  })) || []

  const changeColor = (monthly?.changePercent || 0) > 0 ? '#e05a5a' : '#4caf7d'
  const changeIcon = (monthly?.changePercent || 0) > 0 ? TrendingUp : TrendingDown

  return (
    <div className="p-6">
      <PageHeader
        title="Insights"
        subtitle="AI-powered spending analysis"
        actions={
          <input
            type="month"
            value={monthYear}
            onChange={e => setMonthYear(e.target.value)}
            className="text-sm py-1.5 px-2"
            style={{ background: '#131920', border: '1px solid #1e2430', color: '#8b92a5', borderRadius: '8px' }}
          />
        }
      />

      {/* KPIs */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider mb-1" style={{ color: '#8b92a5' }}>Total Spent</p>
          <p className="text-2xl font-bold" style={{ color: '#e8eaf0' }}>{formatINR(monthly?.totalSpent)}</p>
          <p className="text-xs mt-1" style={{ color: changeColor }}>
            {(monthly?.changePercent || 0) > 0 ? '▲' : '▼'} {Math.abs(monthly?.changePercent || 0).toFixed(1)}% vs last month
          </p>
        </div>
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider mb-1" style={{ color: '#8b92a5' }}>Last Month</p>
          <p className="text-2xl font-bold" style={{ color: '#8b92a5' }}>{formatINR(monthly?.prevMonthTotal)}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider mb-1" style={{ color: '#8b92a5' }}>Anomalies</p>
          <p className="text-2xl font-bold" style={{ color: anomalies.length > 0 ? '#e09040' : '#4caf7d' }}>{anomalies.length}</p>
          <p className="text-xs mt-1" style={{ color: '#8b92a5' }}>flagged transactions</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-6 mb-6">
        {/* Donut Chart */}
        <div className="card p-5">
          <h2 className="text-sm font-semibold mb-4" style={{ color: '#e8eaf0' }}>Spending by Category</h2>
          {pieData.length === 0 ? (
            <p className="text-sm text-center py-8" style={{ color: '#444d5e' }}>No data for this month</p>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={55} outerRadius={85}
                    dataKey="value" labelLine={false} label={renderLabel}>
                    {pieData.map((entry, i) => (
                      <Cell key={i} fill={getCategoryStyle(entry.name).text} opacity={0.85} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => formatINR(v)} contentStyle={{ background: '#131920', border: '1px solid #1e2430', borderRadius: '8px', color: '#e8eaf0' }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex flex-wrap gap-2 mt-2">
                {pieData.slice(0, 6).map((d, i) => (
                  <div key={i} className="flex items-center gap-1.5">
                    <div className="w-2 h-2 rounded-full" style={{ background: getCategoryStyle(d.name).text }} />
                    <span className="text-xs" style={{ color: '#8b92a5' }}>{d.name}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Bar Chart */}
        <div className="card p-5">
          <h2 className="text-sm font-semibold mb-4" style={{ color: '#e8eaf0' }}>Monthly Trend</h2>
          {barData.length === 0 ? (
            <p className="text-sm text-center py-8" style={{ color: '#444d5e' }}>No monthly data yet</p>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={barData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e2430" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: '#444d5e', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#444d5e', fontSize: 11 }} axisLine={false} tickLine={false}
                  tickFormatter={v => `₹${(v / 1000).toFixed(0)}k`} />
                <Tooltip formatter={(v) => formatINR(v)} contentStyle={{ background: '#131920', border: '1px solid #1e2430', borderRadius: '8px', color: '#e8eaf0' }} />
                <Bar dataKey="amount" fill="#4f8ef7" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* AI Narrative */}
      {monthly?.narrative && (
        <div className="card p-4 mb-6" style={{ borderColor: '#4f8ef720' }}>
          <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: '#4f8ef7' }}>AI Monthly Summary</p>
          <p className="text-sm leading-relaxed" style={{ color: '#8b92a5' }}>{monthly.narrative}</p>
        </div>
      )}

      {/* Anomalies */}
      {anomalies.length > 0 && (
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle size={15} style={{ color: '#e09040' }} />
            <h2 className="text-sm font-semibold" style={{ color: '#e8eaf0' }}>Anomalous Transactions</h2>
          </div>
          <div className="space-y-2">
            {anomalies.map((a, i) => (
              <div key={i} className="flex items-center justify-between p-3 rounded-lg" style={{ background: '#0d1117' }}>
                <div>
                  <p className="text-sm font-medium" style={{ color: '#e8eaf0' }}>{a.merchant}</p>
                  <p className="text-xs" style={{ color: '#8b92a5' }}>{formatDate(a.date)} · <CategoryPill category={a.category} size="xs" /></p>
                </div>
                <p className="text-sm font-bold" style={{ color: '#e09040' }}>{formatINR(a.amount)}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
