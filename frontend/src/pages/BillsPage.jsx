import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Bell, Check, Trash2, Calendar } from 'lucide-react'
import { billApi } from '../lib/api'
import { formatINR, formatDate } from '../lib/utils'
import PageHeader from '../components/ui/PageHeader'
import Modal from '../components/ui/Modal'
import toast from 'react-hot-toast'

const URGENCY_STYLE = {
  OVERDUE: { bg: '#2d1a1a', text: '#e05a5a', label: 'Overdue' },
  URGENT:  { bg: '#2d1e14', text: '#e09040', label: 'Due Soon' },
  SOON:    { bg: '#2d2a14', text: '#d4c46f', label: 'Upcoming' },
  OK:      { bg: '#1a2430', text: '#8b92a5', label: 'Scheduled' },
}

const FREQ_OPTIONS = ['ONCE', 'MONTHLY', 'QUARTERLY', 'YEARLY']
const BILL_CATEGORIES = ['Bills', 'EMI', 'Rent', 'Electricity', 'Water', 'Internet', 'Insurance', 'Subscription', 'Other']

export default function BillsPage() {
  const qc = useQueryClient()
  const [createOpen, setCreateOpen] = useState(false)
  const [form, setForm] = useState({ title: '', amount: '', dueDate: '', frequency: 'MONTHLY', category: 'Bills', notes: '' })

  const { data: bills = [], isLoading } = useQuery({
    queryKey: ['bills'],
    queryFn: () => billApi.list().then(r => r.data),
  })

  const { data: upcoming = [] } = useQuery({
    queryKey: ['bills-upcoming'],
    queryFn: () => billApi.upcoming(14).then(r => r.data),
  })

  const createMutation = useMutation({
    mutationFn: (data) => billApi.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['bills'] })
      qc.invalidateQueries({ queryKey: ['bills-upcoming'] })
      setCreateOpen(false)
      setForm({ title: '', amount: '', dueDate: '', frequency: 'MONTHLY', category: 'Bills', notes: '' })
      toast.success('Bill reminder added')
    },
    onError: () => toast.error('Failed to create reminder'),
  })

  const paidMutation = useMutation({
    mutationFn: (id) => billApi.markPaid(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['bills'] })
      qc.invalidateQueries({ queryKey: ['bills-upcoming'] })
      toast.success('Marked as paid — next reminder scheduled')
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id) => billApi.delete(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['bills'] }); toast.success('Reminder deleted') },
  })

  const unpaid = bills.filter(b => !b.isPaid)
  const paid = bills.filter(b => b.isPaid)

  return (
    <div className="p-6">
      <PageHeader
        title="Bill & EMI Reminders"
        subtitle="Never miss a payment again"
        actions={
          <button
            onClick={() => setCreateOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium"
            style={{ background: '#4f8ef7', color: 'white' }}
          >
            <Plus size={14} /> Add Reminder
          </button>
        }
      />

      {/* Upcoming alert strip */}
      {upcoming.length > 0 && (
        <div className="mb-5 p-3 rounded-xl flex items-center gap-3" style={{ background: 'rgba(224,144,64,0.08)', border: '1px solid rgba(224,144,64,0.2)' }}>
          <Bell size={15} style={{ color: '#e09040', flexShrink: 0 }} />
          <p className="text-sm" style={{ color: '#e09040' }}>
            <strong>{upcoming.length}</strong> bill{upcoming.length !== 1 ? 's' : ''} due in the next 14 days:&nbsp;
            {upcoming.slice(0, 3).map(b => b.title).join(', ')}{upcoming.length > 3 ? ` +${upcoming.length - 3} more` : ''}
          </p>
        </div>
      )}

      {isLoading ? (
        <div className="text-center py-12 text-sm" style={{ color: '#8b92a5' }}>Loading...</div>
      ) : bills.length === 0 ? (
        <div className="card p-12 text-center">
          <Bell size={40} className="mx-auto mb-3" style={{ color: '#1e2430' }} />
          <p className="text-sm mb-1" style={{ color: '#8b92a5' }}>No bill reminders yet.</p>
          <p className="text-xs mb-4" style={{ color: '#444d5e' }}>Add reminders for rent, EMIs, utilities, and more.</p>
          <button onClick={() => setCreateOpen(true)} className="px-4 py-2 rounded-lg text-sm font-medium" style={{ background: '#4f8ef7', color: 'white' }}>
            Add First Reminder
          </button>
        </div>
      ) : (
        <>
          {/* Unpaid */}
          {unpaid.length > 0 && (
            <div className="mb-6">
              <h2 className="text-sm font-semibold mb-3" style={{ color: '#e8eaf0' }}>Pending ({unpaid.length})</h2>
              <div className="space-y-3">
                {unpaid.map(bill => {
                  const urgency = URGENCY_STYLE[bill.urgency] || URGENCY_STYLE.OK
                  return (
                    <div key={bill.id} className="card p-4 flex items-center gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <p className="text-sm font-semibold" style={{ color: '#e8eaf0' }}>{bill.title}</p>
                          <span className="text-xs px-2 py-0.5 rounded-full font-medium" style={{ background: urgency.bg, color: urgency.text }}>
                            {urgency.label}
                          </span>
                        </div>
                        <div className="flex gap-4">
                          <span className="text-xs flex items-center gap-1" style={{ color: '#8b92a5' }}>
                            <Calendar size={11} /> {formatDate(bill.dueDate)}
                          </span>
                          <span className="text-xs" style={{ color: '#444d5e' }}>{bill.frequency} · {bill.category}</span>
                          {bill.daysUntilDue !== null && (
                            <span className="text-xs font-medium" style={{ color: bill.daysUntilDue < 0 ? '#e05a5a' : bill.daysUntilDue <= 3 ? '#e09040' : '#8b92a5' }}>
                              {bill.daysUntilDue < 0 ? `${Math.abs(bill.daysUntilDue)}d overdue` : bill.daysUntilDue === 0 ? 'Due today' : `${bill.daysUntilDue}d left`}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="text-right mr-2">
                        {bill.amount && <p className="text-base font-bold" style={{ color: '#e8eaf0' }}>{formatINR(bill.amount)}</p>}
                      </div>
                      <button
                        onClick={() => paidMutation.mutate(bill.id)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold"
                        style={{ background: '#1a2d1a', color: '#4caf7d', border: '1px solid rgba(76,175,125,0.2)' }}
                      >
                        <Check size={12} /> Mark Paid
                      </button>
                      <button onClick={() => deleteMutation.mutate(bill.id)} className="p-1.5 rounded hover:opacity-70" style={{ color: '#444d5e' }}>
                        <Trash2 size={13} />
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Paid */}
          {paid.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold mb-3" style={{ color: '#444d5e' }}>Paid ({paid.length})</h2>
              <div className="space-y-2">
                {paid.map(bill => (
                  <div key={bill.id} className="card p-3 flex items-center gap-4 opacity-50">
                    <div className="flex-1">
                      <p className="text-sm" style={{ color: '#8b92a5', textDecoration: 'line-through' }}>{bill.title}</p>
                      <p className="text-xs" style={{ color: '#444d5e' }}>{formatDate(bill.dueDate)}</p>
                    </div>
                    {bill.amount && <p className="text-sm font-medium" style={{ color: '#8b92a5' }}>{formatINR(bill.amount)}</p>}
                    <button onClick={() => deleteMutation.mutate(bill.id)} className="p-1 rounded hover:opacity-70" style={{ color: '#444d5e' }}>
                      <Trash2 size={12} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* Create Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Add Bill Reminder">
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: '#8b92a5' }}>Title</label>
            <input type="text" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
              placeholder="e.g. HDFC Credit Card, Rent, Netflix" className="w-full" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: '#8b92a5' }}>Amount (₹, optional)</label>
              <input type="number" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}
                placeholder="5000" className="w-full" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: '#8b92a5' }}>Due Date</label>
              <input type="date" value={form.dueDate} onChange={e => setForm(f => ({ ...f, dueDate: e.target.value }))} className="w-full" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: '#8b92a5' }}>Frequency</label>
              <select value={form.frequency} onChange={e => setForm(f => ({ ...f, frequency: e.target.value }))} className="w-full">
                {FREQ_OPTIONS.map(f => <option key={f} value={f}>{f}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: '#8b92a5' }}>Category</label>
              <select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} className="w-full">
                {BILL_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <button
            onClick={() => createMutation.mutate({ ...form, amount: form.amount ? parseFloat(form.amount) : null })}
            disabled={!form.title || !form.dueDate || createMutation.isPending}
            className="w-full py-2.5 rounded-lg font-semibold text-sm disabled:opacity-50"
            style={{ background: '#4f8ef7', color: 'white' }}
          >
            {createMutation.isPending ? 'Saving...' : 'Add Reminder'}
          </button>
        </div>
      </Modal>
    </div>
  )
}
