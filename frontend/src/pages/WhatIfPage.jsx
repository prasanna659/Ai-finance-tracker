import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Sliders, TrendingUp, Sparkles } from 'lucide-react'
import { aiApi } from '../lib/api'
import { formatINR, CATEGORIES } from '../lib/utils'
import PageHeader from '../components/ui/PageHeader'

export default function WhatIfPage() {
  const [form, setForm] = useState({
    category: 'Restaurants',
    currentSpend: 8000,
    targetSpend: 4000,
    investmentReturnPercent: 12,
  })
  const [result, setResult] = useState(null)

  const mutation = useMutation({
    mutationFn: () => aiApi.whatif(form).then(r => r.data),
    onSuccess: (data) => setResult(data),
  })

  const saving = form.currentSpend - form.targetSpend
  const pct = form.currentSpend > 0 ? Math.round((saving / form.currentSpend) * 100) : 0

  return (
    <div className="p-6">
      <PageHeader
        title="What-If Simulator"
        subtitle="See how small changes compound into big savings"
      />

      <div className="grid grid-cols-2 gap-6">
        {/* Controls */}
        <div className="card p-5">
          <h2 className="text-sm font-semibold mb-5" style={{ color: '#e8eaf0' }}>Adjust Spending</h2>

          <div className="mb-5">
            <label className="block text-xs font-medium mb-2" style={{ color: '#8b92a5' }}>Category</label>
            <select
              value={form.category}
              onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
              className="w-full"
            >
              {CATEGORIES.filter(c => c !== 'Income').map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          <div className="mb-5">
            <div className="flex justify-between mb-2">
              <label className="text-xs font-medium" style={{ color: '#8b92a5' }}>Current Monthly Spend</label>
              <span className="text-sm font-semibold" style={{ color: '#e05a5a' }}>{formatINR(form.currentSpend)}</span>
            </div>
            <input
              type="range"
              min={0}
              max={50000}
              step={500}
              value={form.currentSpend}
              onChange={e => setForm(f => ({ ...f, currentSpend: Number(e.target.value) }))}
              className="w-full accent-red-400"
              style={{ accentColor: '#e05a5a' }}
            />
          </div>

          <div className="mb-5">
            <div className="flex justify-between mb-2">
              <label className="text-xs font-medium" style={{ color: '#8b92a5' }}>Target Monthly Spend</label>
              <span className="text-sm font-semibold" style={{ color: '#4caf7d' }}>{formatINR(form.targetSpend)}</span>
            </div>
            <input
              type="range"
              min={0}
              max={form.currentSpend}
              step={500}
              value={form.targetSpend}
              onChange={e => setForm(f => ({ ...f, targetSpend: Number(e.target.value) }))}
              className="w-full"
              style={{ accentColor: '#4caf7d' }}
            />
          </div>

          <div className="mb-5">
            <div className="flex justify-between mb-2">
              <label className="text-xs font-medium" style={{ color: '#8b92a5' }}>Investment Return %</label>
              <span className="text-sm font-semibold" style={{ color: '#4f8ef7' }}>{form.investmentReturnPercent}%</span>
            </div>
            <input
              type="range"
              min={4}
              max={24}
              step={1}
              value={form.investmentReturnPercent}
              onChange={e => setForm(f => ({ ...f, investmentReturnPercent: Number(e.target.value) }))}
              className="w-full"
              style={{ accentColor: '#4f8ef7' }}
            />
          </div>

          {/* Live preview */}
          <div className="p-3 rounded-lg mb-4" style={{ background: '#0d1117' }}>
            <p className="text-xs mb-1" style={{ color: '#8b92a5' }}>Monthly saving</p>
            <p className="text-xl font-bold" style={{ color: saving >= 0 ? '#4caf7d' : '#e05a5a' }}>
              {formatINR(saving)} <span className="text-sm font-normal">({pct}% reduction)</span>
            </p>
          </div>

          <button
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending || saving <= 0}
            className="w-full py-2.5 rounded-lg font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-50"
            style={{ background: 'linear-gradient(135deg, #4f8ef7, #c46fd4)', color: 'white' }}
          >
            <Sparkles size={14} />
            {mutation.isPending ? 'Calculating...' : 'Ask AI to Explain'}
          </button>
        </div>

        {/* Results */}
        <div className="space-y-4">
          {/* Projections */}
          <div className="card p-5">
            <h2 className="text-sm font-semibold mb-4" style={{ color: '#e8eaf0' }}>Savings Projections</h2>
            {[
              { label: '3 Months', saving: saving * 3, invested: saving * 3 * (1 + form.investmentReturnPercent / 100 / 4) },
              { label: '6 Months', saving: saving * 6, invested: saving * 6 * (1 + form.investmentReturnPercent / 100 / 2) },
              { label: '12 Months', saving: saving * 12, invested: saving * 12 * (1 + form.investmentReturnPercent / 100) },
            ].map(({ label, saving: s, invested }) => (
              <div key={label} className="flex items-center justify-between p-3 rounded-lg mb-2" style={{ background: '#0d1117' }}>
                <p className="text-sm font-medium" style={{ color: '#8b92a5' }}>{label}</p>
                <div className="text-right">
                  <p className="text-sm font-bold" style={{ color: '#4caf7d' }}>{formatINR(Math.max(0, s))}</p>
                  <p className="text-xs" style={{ color: '#4f8ef7' }}>
                    <TrendingUp size={10} className="inline mr-0.5" />
                    {formatINR(Math.max(0, invested))} invested
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* AI Explanation */}
          {result?.aiExplanation && (
            <div className="card p-5" style={{ borderColor: '#4f8ef720' }}>
              <div className="flex items-center gap-2 mb-3">
                <Sparkles size={14} style={{ color: '#4f8ef7' }} />
                <h2 className="text-sm font-semibold" style={{ color: '#e8eaf0' }}>AI Analysis</h2>
              </div>
              <p className="text-sm leading-relaxed" style={{ color: '#8b92a5' }}>{result.aiExplanation}</p>
            </div>
          )}

          {/* Months of expenses */}
          {result && (
            <div className="card p-5">
              <h2 className="text-sm font-semibold mb-3" style={{ color: '#e8eaf0' }}>Emergency Fund Impact</h2>
              <p className="text-3xl font-bold" style={{ color: '#4caf7d' }}>
                {Number(result.monthsOfExpenses || 0).toFixed(1)}
              </p>
              <p className="text-sm mt-1" style={{ color: '#8b92a5' }}>months of {form.category} expenses saved in 12 months</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
