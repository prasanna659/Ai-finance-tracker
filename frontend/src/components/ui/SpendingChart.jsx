import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, LinearGradient, defs
} from 'recharts'
import { formatINR } from '../../lib/utils'

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="px-3 py-2 rounded-lg text-xs" style={{ background: '#131920', border: '1px solid #1e2430' }}>
        <p style={{ color: '#8b92a5' }}>{label}</p>
        <p className="font-semibold" style={{ color: '#4f8ef7' }}>{formatINR(payload[0].value)}</p>
      </div>
    )
  }
  return null
}

export default function SpendingChart({ data, budget }) {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-40" style={{ color: '#444d5e' }}>
        <p className="text-sm">No spending data yet</p>
      </div>
    )
  }

  const lastVal = data[data.length - 1]?.amount || 0
  const diff = budget ? budget - lastVal : null

  return (
    <div className="relative">
      <ResponsiveContainer width="100%" height={180}>
        <LineChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="spendGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#e05a5a" />
              <stop offset="40%" stopColor="#e09040" />
              <stop offset="70%" stopColor="#e0d040" />
              <stop offset="100%" stopColor="#4caf7d" />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e2430" vertical={false} />
          <XAxis dataKey="month" tick={{ fill: '#444d5e', fontSize: 11 }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fill: '#444d5e', fontSize: 11 }} axisLine={false} tickLine={false}
            tickFormatter={v => `₹${(v/1000).toFixed(0)}k`} />
          <Tooltip content={<CustomTooltip />} />
          <Line
            type="monotone"
            dataKey="amount"
            stroke="url(#spendGrad)"
            strokeWidth={2.5}
            dot={{ fill: '#4f8ef7', r: 3, strokeWidth: 0 }}
            activeDot={{ r: 5, fill: '#4f8ef7' }}
          />
        </LineChart>
      </ResponsiveContainer>
      {diff !== null && (
        <div
          className="absolute top-2 right-6 px-2 py-1 rounded-full text-xs font-semibold"
          style={{ background: diff >= 0 ? '#1a2d1a' : '#2d1a1a', color: diff >= 0 ? '#4caf7d' : '#e05a5a' }}
        >
          {diff >= 0 ? `₹${Math.round(diff).toLocaleString('en-IN')} under` : `₹${Math.round(-diff).toLocaleString('en-IN')} over`}
        </div>
      )}
    </div>
  )
}
