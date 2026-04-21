import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Trash2, Edit2, CreditCard, Landmark, TrendingUp, PiggyBank } from 'lucide-react'
import { accountApi } from '../lib/api'
import { formatINR } from '../lib/utils'
import PageHeader from '../components/ui/PageHeader'
import Modal from '../components/ui/Modal'
import toast from 'react-hot-toast'

const TYPE_META = {
  CREDIT_CARD: { label: 'Credit Cards', icon: CreditCard, color: '#c46fd4' },
  SAVINGS:     { label: 'Savings Accounts', icon: Landmark, color: '#4f8ef7' },
  FD:          { label: 'Fixed Deposits', icon: PiggyBank, color: '#4caf7d' },
  INVESTMENT:  { label: 'Investments', icon: TrendingUp, color: '#e09040' },
  LOAN:        { label: 'Loans', icon: CreditCard, color: '#e05a5a' },
}

const EMPTY = { type: 'SAVINGS', name: '', institution: '', balance: '', accountNumber: '' }

export default function AccountsPage() {
  const qc = useQueryClient()
  const [modal, setModal] = useState(false)
  const [form, setForm] = useState(EMPTY)
  const [editing, setEditing] = useState(null)

  const { data: accounts = [], isLoading } = useQuery({
    queryKey: ['accounts'],
    queryFn: () => accountApi.list().then(r => r.data),
  })

  const createMutation = useMutation({
    mutationFn: (data) => editing ? accountApi.update(editing, data) : accountApi.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['accounts'] })
      setModal(false)
      setForm(EMPTY)
      setEditing(null)
      toast.success(editing ? 'Account updated' : 'Account added')
    },
    onError: () => toast.error('Failed to save account'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id) => accountApi.delete(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['accounts'] }); toast.success('Account removed') },
  })

  const grouped = accounts.reduce((acc, a) => {
    if (!acc[a.type]) acc[a.type] = []
    acc[a.type].push(a)
    return acc
  }, {})

  const totalAssets = accounts
    .filter(a => !['LOAN', 'CREDIT_CARD'].includes(a.type))
    .reduce((s, a) => s + Number(a.balance), 0)

  const totalLiabilities = accounts
    .filter(a => ['LOAN', 'CREDIT_CARD'].includes(a.type))
    .reduce((s, a) => s + Number(a.balance), 0)

  const openEdit = (acc) => {
    setForm({ type: acc.type, name: acc.name, institution: acc.institution || '', balance: acc.balance, accountNumber: acc.accountNumber || '' })
    setEditing(acc.id)
    setModal(true)
  }

  return (
    <div className="p-6">
      <PageHeader
        title="Accounts"
        subtitle="Manage your financial accounts"
        actions={
          <button
            onClick={() => { setForm(EMPTY); setEditing(null); setModal(true) }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium"
            style={{ background: '#4f8ef7', color: 'white' }}
          >
            <Plus size={14} /> Add Account
          </button>
        }
      />

      {/* Summary */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider mb-1" style={{ color: '#8b92a5' }}>Total Assets</p>
          <p className="text-xl font-bold" style={{ color: '#4caf7d' }}>{formatINR(totalAssets)}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider mb-1" style={{ color: '#8b92a5' }}>Total Liabilities</p>
          <p className="text-xl font-bold" style={{ color: '#e05a5a' }}>{formatINR(totalLiabilities)}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider mb-1" style={{ color: '#8b92a5' }}>Net Worth</p>
          <p className="text-xl font-bold" style={{ color: totalAssets - totalLiabilities >= 0 ? '#4caf7d' : '#e05a5a' }}>
            {formatINR(totalAssets - totalLiabilities)}
          </p>
        </div>
      </div>

      {isLoading ? (
        <p className="text-sm" style={{ color: '#444d5e' }}>Loading accounts...</p>
      ) : accounts.length === 0 ? (
        <div className="card p-8 text-center">
          <p className="text-sm mb-3" style={{ color: '#8b92a5' }}>No accounts yet. Add your first account to get started.</p>
          <button onClick={() => setModal(true)} className="px-4 py-2 rounded-lg text-sm font-medium" style={{ background: '#4f8ef7', color: 'white' }}>
            Add Account
          </button>
        </div>
      ) : (
        Object.entries(grouped).map(([type, accs]) => {
          const meta = TYPE_META[type] || { label: type, icon: Landmark, color: '#8b92a5' }
          const Icon = meta.icon
          return (
            <div key={type} className="mb-6">
              <div className="flex items-center gap-2 mb-3">
                <Icon size={15} style={{ color: meta.color }} />
                <h2 className="text-sm font-semibold" style={{ color: '#e8eaf0' }}>{meta.label}</h2>
              </div>
              <div className="space-y-2">
                {accs.map(acc => (
                  <div key={acc.id} className="card p-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ background: `${meta.color}18` }}>
                        <Icon size={16} style={{ color: meta.color }} />
                      </div>
                      <div>
                        <p className="text-sm font-medium" style={{ color: '#e8eaf0' }}>{acc.name}</p>
                        <p className="text-xs" style={{ color: '#8b92a5' }}>{acc.institution || '—'}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <p className="text-base font-bold" style={{ color: ['LOAN','CREDIT_CARD'].includes(acc.type) ? '#e05a5a' : '#4caf7d' }}>
                        {formatINR(acc.balance)}
                      </p>
                      <button onClick={() => openEdit(acc)} className="p-1.5 rounded hover:opacity-70" style={{ color: '#8b92a5' }}>
                        <Edit2 size={14} />
                      </button>
                      <button onClick={() => deleteMutation.mutate(acc.id)} className="p-1.5 rounded hover:opacity-70" style={{ color: '#e05a5a' }}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )
        })
      )}

      <Modal open={modal} onClose={() => { setModal(false); setEditing(null) }} title={editing ? 'Edit Account' : 'Add Account'}>
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: '#8b92a5' }}>Account Type</label>
            <select value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))} className="w-full">
              {Object.entries(TYPE_META).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
          </div>
          {[
            { key: 'name', label: 'Account Name', placeholder: 'HDFC Regalia' },
            { key: 'institution', label: 'Institution', placeholder: 'HDFC Bank' },
            { key: 'balance', label: 'Balance (₹)', placeholder: '50000', type: 'number' },
            { key: 'accountNumber', label: 'Account Number (optional)', placeholder: 'XXXX1234' },
          ].map(({ key, label, placeholder, type = 'text' }) => (
            <div key={key}>
              <label className="block text-xs font-medium mb-1.5" style={{ color: '#8b92a5' }}>{label}</label>
              <input
                type={type}
                value={form[key]}
                onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
                placeholder={placeholder}
                className="w-full"
              />
            </div>
          ))}
          <button
            onClick={() => createMutation.mutate(form)}
            disabled={!form.name || createMutation.isPending}
            className="w-full py-2.5 rounded-lg font-semibold text-sm disabled:opacity-50"
            style={{ background: '#4f8ef7', color: 'white' }}
          >
            {createMutation.isPending ? 'Saving...' : editing ? 'Update Account' : 'Add Account'}
          </button>
        </div>
      </Modal>
    </div>
  )
}
