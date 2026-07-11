import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { RefreshCw, TrendingUp, Shield, PiggyBank, BarChart2, Zap } from 'lucide-react'
import { healthApi } from '../lib/api'
import PageHeader from '../components/ui/PageHeader'
import toast from 'react-hot-toast'

const GRADE_STYLE = {
  A: { color: '#4caf7d', label: 'Excellent' },
  B: { color: '#4f8ef7', label: 'Good' },
  C: { color: '#d4c46f', label: 'Fair' },
  D: { color: '#e09040', label: 'Needs Work' },
  F: { color: '#e05a5a', label: 'Critical' },
}

const COMPONENT_META = {
  savingsRate:          { label: 'Savings Rate',         icon: PiggyBank, tip: 'Aim to save 20%+ of income' },
  budgetAdherence:      { label: 'Budget Adherence',     icon: BarChart2, tip: 'Stay within budget limits' },
  debtRatio:            { label: 'Debt Ratio',           icon: Shield,    tip: 'Keep debt below 40% of assets' },
  emergencyFund:        { label: 'Emergency Fund',       icon: Zap,       tip: 'Maintain 3-6 months of expenses' },
  spendingConsistency:  { label: 'Spending Consistency', icon: TrendingUp,tip: 'Consistent spending earns higher scores' },
}

function ScoreArc({ score }) {
  const r = 70
  const cx = 90; const cy = 90
  const circumference = Math.PI * r
  const offset = circumference * (1 - score / 100)
  const color = score >= 80 ? '#4caf7d' : score >= 65 ? '#4f8ef7' : score >= 50 ? '#d4c46f' : score >= 35 ? '#e09040' : '#e05a5a'

  return (
    <svg viewBox="0 0 180 100" className="w-48 mx-auto">
      <path
        d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
        fill="none" stroke="#1e2430" strokeWidth="14" strokeLinecap="round"
      />
      <path
        d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
        fill="none" stroke={color} strokeWidth="14" strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        style={{ transition: 'stroke-dashoffset 1s ease' }}
      />
      <text x={cx} y={cy - 10} textAnchor="middle" style={{ fill: '#e8eaf0', fontSize: '28px', fontWeight: 700 }}>{score}</text>
      <text x={cx} y={cy + 10} textAnchor="middle" style={{ fill: '#8b92a5', fontSize: '11px' }}>/100</text>
    </svg>
  )
}

export default function HealthScorePage() {
  const qc = useQueryClient()

  const { data: score, isLoading } = useQuery({
    queryKey: ['health-score'],
    queryFn: () => healthApi.latest().then(r => r.data),
  })

  const { data: history = [] } = useQuery({
    queryKey: ['health-score-history'],
    queryFn: () => healthApi.history().then(r => r.data),
  })

  const refreshMutation = useMutation({
    mutationFn: () => healthApi.refresh().then(r => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['health-score'] })
      qc.invalidateQueries({ queryKey: ['health-score-history'] })
      toast.success('Health score updated')
    },
  })

  const gradeStyle = score ? (GRADE_STYLE[score.grade] || GRADE_STYLE.C) : null

  return (
    <div className="p-6">
      <PageHeader
        title="Financial Health Score"
        subtitle="Your overall financial wellness at a glance"
        actions={
          <button
            onClick={() => refreshMutation.mutate()}
            disabled={refreshMutation.isPending}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium disabled:opacity-50"
            style={{ background: '#131920', border: '1px solid #1e2430', color: '#8b92a5' }}
          >
            <RefreshCw size={13} style={{ animation: refreshMutation.isPending ? 'spin 1s linear infinite' : 'none' }} />
            Recalculate
          </button>
        }
      />

      {isLoading ? (
        <div className="text-center py-16 text-sm" style={{ color: '#8b92a5' }}>Calculating your score...</div>
      ) : score ? (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">

          {/* Score card */}
          <div className="xl:col-span-1">
            <div className="card p-6 text-center mb-4">
              <ScoreArc score={score.score} />
              <div className="mt-3">
                <p className="text-3xl font-bold" style={{ color: gradeStyle.color }}>Grade: {score.grade}</p>
                <p className="text-sm mt-1" style={{ color: '#8b92a5' }}>{gradeStyle.label}</p>
                <p className="text-xs mt-2" style={{ color: '#444d5e' }}>Updated {score.snapshotDate}</p>
              </div>
            </div>

            {/* Suggestions */}
            <div className="card p-4">
              <p className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: '#444d5e' }}>Improvement Tips</p>
              <ul className="space-y-2">
                {(score.suggestions || []).map((s, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs" style={{ color: '#8b92a5' }}>
                    <span style={{ color: '#4f8ef7', flexShrink: 0 }}>→</span>
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Component breakdown */}
          <div className="xl:col-span-2 space-y-4">
            <div className="card p-5">
              <p className="text-sm font-semibold mb-5" style={{ color: '#e8eaf0' }}>Score Breakdown</p>
              {Object.entries(score.components || {}).map(([key, pts]) => {
                const meta = COMPONENT_META[key]
                if (!meta) return null
                const Icon = meta.icon
                const pct = (pts / 20) * 100
                const barColor = pct >= 80 ? '#4caf7d' : pct >= 50 ? '#4f8ef7' : pct >= 25 ? '#e09040' : '#e05a5a'
                return (
                  <div key={key} className="mb-5">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Icon size={14} style={{ color: barColor }} />
                        <span className="text-sm font-medium" style={{ color: '#e8eaf0' }}>{meta.label}</span>
                      </div>
                      <span className="text-sm font-bold" style={{ color: barColor }}>{pts}/20</span>
                    </div>
                    <div className="h-2 rounded-full overflow-hidden" style={{ background: '#1e2430' }}>
                      <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, background: barColor }} />
                    </div>
                    <p className="text-xs mt-1" style={{ color: '#444d5e' }}>{meta.tip}</p>
                  </div>
                )
              })}
            </div>

            {/* History */}
            {history.length > 1 && (
              <div className="card p-5">
                <p className="text-sm font-semibold mb-4" style={{ color: '#e8eaf0' }}>Score History</p>
                <div className="space-y-2">
                  {history.slice(0, 6).map((h, i) => {
                    const gs = GRADE_STYLE[h.grade] || GRADE_STYLE.C
                    return (
                      <div key={i} className="flex items-center justify-between p-2 rounded-lg" style={{ background: '#0d1117' }}>
                        <span className="text-xs" style={{ color: '#8b92a5' }}>{h.snapshotDate}</span>
                        <div className="flex items-center gap-3">
                          <div className="w-24 h-1.5 rounded-full overflow-hidden" style={{ background: '#1e2430' }}>
                            <div className="h-full rounded-full" style={{ width: `${h.score}%`, background: gs.color }} />
                          </div>
                          <span className="text-sm font-bold w-8 text-right" style={{ color: gs.color }}>{h.score}</span>
                          <span className="text-xs w-4" style={{ color: gs.color }}>{h.grade}</span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  )
}
