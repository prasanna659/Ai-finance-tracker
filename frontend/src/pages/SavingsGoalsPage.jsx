import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Target, Trash2, PlusCircle } from 'lucide-react'
import { goalApi } from '../lib/api'
import { formatINR } from '../lib/utils'
import PageHeader from '../components/ui/PageHeader'
import Modal from '../components/ui/Modal'
import toast from 'react-hot-toast'

const STATUS_STYLE = {
  ACTIVE:    { bg: '#1a2430', text: '#4f8ef7' },
  COMPLETED: { bg: '#1a2d1a', text: '#4caf7d' },
  PAUSED:    { bg: '#2d2214', text: '#e09040' },
}

const GOAL_CATEGORIES = ['General', 'Emergency Fund', 'Vacation', 'Gadget', 'Vehicle', 'Home', 'Education', 'Investment', 'Other']

export default function SavingsGoalsPage() {
  const qc = useQueryClient()
  const [createOpen, setCreateOpen] = useState(false)
  const [contributeGoal, setContributeGoal] = useState(null)
  const [contributeAmount, setContributeAmount] = useState('')
  const [form, setForm] = useState({ title: '', targetAmount: '', targetDate: '', category: 'General' })

  const { data: goals = [], isLoading } = useQuery({
    queryKey: ['goals'],
    queryFn: () => goalApi.list().then(r => r.data),
  })

  const createMutation = useMutation({
    mutationFn: (data) => goalApi.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['goals'] })
      setCreateOpen(false)
      setForm({ title: '', targetAmount: '', targetDate: '', category: 'General' })
      toast.success('Goal created!')
    },
    onError: () => toast.error('Failed to create goal'),
  })

  const contributeMutation = useMutation({
    mutationFn: ({ id, amount }) => goalApi.contribute(id, amount),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['goals'] })
      setContributeGoal(null)
      setContributeAmount('')
      toast.success('Contribution added!')
    },
    onError: () => toast.error('Failed to add contribution'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id) => goalApi.delete(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['goals'] }); toast.success('Goal deleted') },
  })

  const totalSaved = goals.reduce((s, g) => s + Number(g.currentAmount || 0), 0)
  const totalTarget = goals.reduce((s, g) => s + Number(g.targetAmount || 0), 0)
  const completed = goals.filter(g => g.status === 'COMPLETED').length

  return (
    <div className="p-6">
      <PageHeader
        title="Savings Goals"
        subtitle="Track your financial targets and milestones"
        actions={
          <button
            onClick={() => setCreateOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium"
            style={{ background: '#4f8ef7', color: 'white' }}
          >
            <Plus size={14} /> New Goal
          </button>
        }
      />

      {/* Summary */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider mb-1" style={{ color: '#8b92a5' }}>Total Saved</p>
          <p className="text-xl font-bold" style={{ color: '#4caf7d' }}>{formatINR(totalSaved)}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider mb-1" style={{ color: '#8b92a5' }}>Total Target</p>
          <p className="text-xl font-bold" style={{ color: '#4f8ef7' }}>{formatINR(totalTarget)}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider mb-1" style={{ color: '#8b92a5' }}>Goals Completed</p>
          <p className="text-xl font-bold" style={{ color: '#4caf7d' }}>{completed}</p>
        </div>
      </div>

      {/* Goals grid */}
      {isLoading ? (
        <div className="text-center py-12 text-sm" style={{ color: '#8b92a5' }}>Loading...</div>
      ) : goals.length === 0 ? (
        <div className="card p-12 text-center">
          <Target size={40} className="mx-auto mb-3" style={{ color: '#1e2430' }} />
          <p className="text-sm mb-1" style={{ color: '#8b92a5' }}>No savings goals yet.</p>
          <p className="text-xs mb-4" style={{ color: '#444d5e' }}>Set a goal to start tracking your progress.</p>
          <button onClick={() => setCreateOpen(true)} className="px-4 py-2 rounded-lg text-sm font-medium" style={{ background: '#4f8ef7', color: 'white' }}>
            Create First Goal
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {goals.map(goal => {
            const pct = Math.min(Number(goal.percentComplete || 0), 100)
            const style = STATUS_STYLE[goal.status] || STATUS_STYLE.ACTIVE
            const barColor = goal.status === 'COMPLETED' ? '#4caf7d' : '#4f8ef7'

            return (
              <div key={goal.id} className="card p-5">
                {/* Header */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1 min-w-0 mr-2">
                    <p className="text-sm font-semibold truncate" style={{ color: '#e8eaf0' }}>{goal.title}</p>
                    <span className="text-xs px-2 py-0.5 rounded-full mt-1 inline-block" style={{ background: style.bg, color: style.text }}>
                      {goal.status}
                    </span>
                  </div>
                  <button onClick={() => deleteMutation.mutate(goal.id)} className="p-1 rounded hover:opacity-70 flex-shrink-0" style={{ color: '#444d5e' }}>
                    <Trash2 size={13} />
                  </button>
                </div>

                {/* Amounts */}
                <div className="flex items-end justify-between mb-3">
                  <div>
                    <p className="text-2xl font-bold" style={{ color: '#e8eaf0' }}>{formatINR(goal.currentAmount)}</p>
                    <p className="text-xs" style={{ color: '#8b92a5' }}>of {formatINR(goal.targetAmount)}</p>
                  </div>
                  <p className="text-xl font-bold" style={{ color: barColor }}>{pct.toFixed(0)}%</p>
                </div>

                {/* Progress bar */}
                <div className="h-2 rounded-full overflow-hidden mb-3" style={{ background: '#1e2430' }}>
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${pct}%`, background: barColor }}
                  />
                </div>

                {/* Meta */}
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs" style={{ color: '#444d5e' }}>{goal.category}</span>
                  {goal.eta && <span className="text-xs" style={{ color: '#8b92a5' }}>{goal.eta}</span>}
                  {goal.targetDate && !goal.eta && (
                    <span className="text-xs" style={{ color: '#8b92a5' }}>Target: {goal.targetDate}</span>
                  )}
                </div>

                {/* Contribute button */}
                {goal.status === 'ACTIVE' && (
                  <button
                    onClick={() => setContributeGoal(goal)}
                    className="flex items-center justify-center gap-1.5 w-full py-2 rounded-lg text-xs font-semibold"
                    style={{ background: 'rgba(79,142,247,0.1)', color: '#4f8ef7', border: '1px solid rgba(79,142,247,0.2)' }}
                  >
                    <PlusCircle size={12} /> Add Contribution
                  </button>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Create Goal Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="New Savings Goal">
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: '#8b92a5' }}>Goal Title</label>
            <input type="text" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
              placeholder="e.g. Buy a laptop, Emergency Fund" className="w-full" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: '#8b92a5' }}>Target Amount (₹)</label>
            <input type="number" value={form.targetAmount} onChange={e => setForm(f => ({ ...f, targetAmount: e.target.value }))}
              placeholder="50000" className="w-full" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: '#8b92a5' }}>Category</label>
            <select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} className="w-full">
              {GOAL_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: '#8b92a5' }}>Target Date (optional)</label>
            <input type="date" value={form.targetDate} onChange={e => setForm(f => ({ ...f, targetDate: e.target.value }))} className="w-full" />
          </div>
          <button
            onClick={() => createMutation.mutate({ ...form, targetAmount: parseFloat(form.targetAmount) })}
            disabled={!form.title || !form.targetAmount || createMutation.isPending}
            className="w-full py-2.5 rounded-lg font-semibold text-sm disabled:opacity-50"
            style={{ background: '#4f8ef7', color: 'white' }}
          >
            {createMutation.isPending ? 'Creating...' : 'Create Goal'}
          </button>
        </div>
      </Modal>

      {/* Contribute Modal */}
      <Modal open={!!contributeGoal} onClose={() => { setContributeGoal(null); setContributeAmount('') }} title={`Add to: ${contributeGoal?.title}`}>
        <div className="space-y-4">
          <p className="text-sm" style={{ color: '#8b92a5' }}>
            Current: {formatINR(contributeGoal?.currentAmount)} / {formatINR(contributeGoal?.targetAmount)}
          </p>
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: '#8b92a5' }}>Amount to Add (₹)</label>
            <input type="number" value={contributeAmount} onChange={e => setContributeAmount(e.target.value)}
              placeholder="1000" className="w-full" autoFocus />
          </div>
          <button
            onClick={() => contributeMutation.mutate({ id: contributeGoal.id, amount: parseFloat(contributeAmount) })}
            disabled={!contributeAmount || contributeMutation.isPending}
            className="w-full py-2.5 rounded-lg font-semibold text-sm disabled:opacity-50"
            style={{ background: '#4caf7d', color: 'white' }}
          >
            {contributeMutation.isPending ? 'Adding...' : 'Add Contribution'}
          </button>
        </div>
      </Modal>
    </div>
  )
}
