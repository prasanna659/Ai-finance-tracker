import { formatINR } from '../../lib/utils'

export default function BudgetBar({ category, spent, limit, percent, status }) {
  const barColor = status === 'GREEN' ? '#4caf7d' : status === 'AMBER' ? '#e09040' : '#e05a5a'
  const pct = Math.min(percent || 0, 100)

  return (
    <div className="mb-3">
      <div className="flex items-center justify-between mb-1">
        <span className="text-sm" style={{ color: '#e8eaf0' }}>{category}</span>
        <span className="text-xs" style={{ color: '#8b92a5' }}>
          {formatINR(spent)} / {formatINR(limit)}
        </span>
      </div>
      <div className="h-1.5 rounded-full overflow-hidden" style={{ background: '#1e2430' }}>
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${pct}%`, background: barColor }}
        />
      </div>
      <p className="text-xs mt-0.5 text-right" style={{ color: barColor }}>{pct.toFixed(0)}%</p>
    </div>
  )
}
