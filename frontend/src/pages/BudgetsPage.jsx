import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Lightbulb } from 'lucide-react'
import { budgetApi } from '../lib/api'
import { formatINR, getCurrentMonthYear, CATEGORIES } from '../lib/utils'
import BudgetBar from '../components/ui/BudgetBar'
import PageHeader from '../components/ui/PageHeader'
import Modal from '../components/ui/Modal'
import toast from 'react-hot-toast'

export default function BudgetsPage() {
  const qc = useQueryClient()
  const [monthYear, setMonthYear] = useState(getCurrentMonthYear())
  const [modal, setModal] = useState(false)
  const [form, setForm] = useState({ category: 'Groceries', monthlyLimit: '' })

  const { data: budgets = [], isLoading } = useQuery({
    queryKey: ['budgets', monthYear],
    queryFn: () => budgetApi.list(monthYear).then(r => r.data),
  })

  const { data: suggestions = [] } = useQuery({
    queryKey: ['budget-suggestions'],
    queryFn: () => budgetApi.suggestions().then(r => r.data),
    staleTime: 300000,
  })

  const createMutation = useMutation({
    mutationFn: (data) => budgetApi.create({ ...data, monthYear }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['budgets'] })
      setModal(false)
      setForm({ category: 'Groceries', monthlyLimit: '' })
      toast.success('Budget saved')
    },
  })

  const totalBudgeted = budgets.reduce((s, b) => s + Number(b.monthlyLimit), 0)
  const totalSpent = budgets.reduce((s, b) => s + Number(b.spent || 0), 0)
  const overBudget = budgets.filter(b => b.status === 'RED').length

  return (
    <div className="p-6">
      <PageHeader
        title="Budgets"
        subtitle="Set and track monthly spending limits"
        actions={
          <div className="flex items-center gap-2">
            <input
              type="month"
              value={monthYear}
              onChange={e => setMonthYear(e.target.value)}
              className="text-sm py-1.5 px-2"
              style={{ background: '#131920', border: '1px solid #1e2430', color: '#8b92a5', borderRadius: '8px' }}
            />
            <button
              onClick={() => setModal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium"
              style={{ background: '#4f8ef7', color: 'white' }}
            >
              <Plus size={14} /> Add Budget
            </button>
          </div>
        }
      />

      {/* Summary */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider mb-1" style={{ color: '#8b92a5' }}>Total Budgeted</p>
          <p className="text-xl font-bold" style={{ color: '#4f8ef7' }}>{formatINR(totalBudgeted)}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider mb-1" style={{ color: '#8b92a5' }}>Total Spent</p>
          <p className="text-xl font-bold" style={{ color: '#e05a5a' }}>{formatINR(totalSpent)}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider mb-1" style={{ color: '#8b92a5' }}>Over Budget</p>
          <p className="text-xl font-bold" style={{ color: overBudget > 0 ? '#e05a5a' : '#4caf7d' }}>{overBudget} categories</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-6">
        {/* Budget Progress */}
        <div className="card p-5">
          <h2 className="text-sm font-semibold mb-4" style={{ color: '#e8eaf0' }}>Budget Progress — {monthYear}</h2>
          {isLoading ? (
            <p className="text-sm" style={{ color: '#444d5e' }}>Loading...</p>
          ) : budgets.length === 0 ? (
            <div className="text-center py-6">
              <p className="text-sm mb-3" style={{ color: '#8b92a5' }}>No budgets set for this month.</p>
              <button onClick={() => setModal(true)} className="text-sm" style={{ color: '#4f8ef7' }}>+ Add your first budget</button>
            </div>
          ) : (
            budgets.map(b => (
              <BudgetBar
                key={b.id}
                category={b.category}
                spent={b.spent}
                limit={b.monthlyLimit}
                percent={b.percentUsed}
                status={b.status}
              />
            ))
          )}
        </div>

        {/* AI Suggestions */}
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-4">
            <Lightbulb size={15} style={{ color: '#e09040' }} />
            <h2 className="text-sm font-semibold" style={{ color: '#e8eaf0' }}>AI Budget Suggestions</h2>
          </div>
          {suggestions.length === 0 ? (
            <p className="text-sm" style={{ color: '#444d5e' }}>Import transactions to get AI-powered budget suggestions.</p>
          ) : (
            <div className="space-y-3">
              {suggestions.map((s, i) => (
                <div key={i} className="flex items-center justify-between p-3 rounded-lg" style={{ background: '#0d1117' }}>
                  <div>
                    <p className="text-sm font-medium" style={{ color: '#e8eaf0' }}>{s.category}</p>
                    <p className="text-xs" style={{ color: '#8b92a5' }}>Avg spend: {formatINR(s.avgSpend)}/mo</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold" style={{ color: '#4caf7d' }}>{formatINR(s.suggestedLimit)}</p>
                    <button
                      onClick={() => createMutation.mutate({ category: s.category, monthlyLimit: s.suggestedLimit })}
                      className="text-xs mt-0.5"
                      style={{ color: '#4f8ef7' }}
                    >
                      Apply →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <Modal open={modal} onClose={() => setModal(false)} title="Set Budget">
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: '#8b92a5' }}>Category</label>
            <select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} className="w-full">
              {CATEGORIES.filter(c => c !== 'Income').map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: '#8b92a5' }}>Monthly Limit (₹)</label>
            <input
              type="number"
              value={form.monthlyLimit}
              onChange={e => setForm(f => ({ ...f, monthlyLimit: e.target.value }))}
              placeholder="e.g. 8000"
              className="w-full"
            />
          </div>
          <button
            onClick={() => createMutation.mutate(form)}
            disabled={!form.monthlyLimit || createMutation.isPending}
            className="w-full py-2.5 rounded-lg font-semibold text-sm disabled:opacity-50"
            style={{ background: '#4f8ef7', color: 'white' }}
          >
            {createMutation.isPending ? 'Saving...' : 'Save Budget'}
          </button>
        </div>
      </Modal>
    </div>
  )
}
