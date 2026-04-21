import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Search, ChevronLeft, ChevronRight } from 'lucide-react'
import { txApi } from '../lib/api'
import { formatINR, formatDate, CATEGORIES, MOOD_STYLES } from '../lib/utils'
import CategoryPill from '../components/ui/CategoryPill'
import PageHeader from '../components/ui/PageHeader'
import toast from 'react-hot-toast'

export default function TransactionsPage() {
  const qc = useQueryClient()
  const [page, setPage] = useState(0)
  const [search, setSearch] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editCat, setEditCat] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['transactions', page],
    queryFn: () => txApi.list(page, 30).then(r => r.data),
  })

  const catMutation = useMutation({
    mutationFn: ({ id, category }) => txApi.updateCategory(id, category),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['transactions'] })
      setEditingId(null)
      toast.success('Category updated')
    },
  })

  const moodMutation = useMutation({
    mutationFn: ({ id, moodTag }) => txApi.updateMood(id, moodTag),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['transactions'] }),
  })

  const transactions = data?.content || []
  const filtered = search
    ? transactions.filter(t => t.merchant?.toLowerCase().includes(search.toLowerCase()))
    : transactions

  return (
    <div className="p-6">
      <PageHeader
        title="Transactions"
        subtitle={`${data?.totalElements || 0} total transactions`}
      />

      <div className="flex items-center gap-3 mb-4">
        <div className="flex-1 relative max-w-sm">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: '#444d5e' }} />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by merchant..."
            className="w-full pl-9 text-sm"
          />
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr style={{ borderBottom: '1px solid #1e2430' }}>
                {['Date', 'Merchant', 'Category', 'Mood', 'Amount', 'Status'].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wider" style={{ color: '#444d5e' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={6} className="text-center py-12 text-sm" style={{ color: '#444d5e' }}>Loading...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={6} className="text-center py-12 text-sm" style={{ color: '#444d5e' }}>
                  No transactions found. Import a CSV from the Dashboard.
                </td></tr>
              ) : filtered.map(tx => (
                <tr key={tx.id} style={{ borderBottom: '1px solid #1e2430' }} className="hover:bg-white/[0.02] transition-colors">
                  <td className="px-4 py-3 text-xs whitespace-nowrap" style={{ color: '#8b92a5' }}>{formatDate(tx.date)}</td>
                  <td className="px-4 py-3">
                    <p className="text-sm font-medium" style={{ color: '#e8eaf0' }}>{tx.merchant}</p>
                    {tx.isAnomaly && <span className="text-xs" style={{ color: '#e09040' }}>⚠ Anomaly detected</span>}
                  </td>
                  <td className="px-4 py-3">
                    {editingId === tx.id ? (
                      <div className="flex items-center gap-1">
                        <select
                          value={editCat}
                          onChange={e => setEditCat(e.target.value)}
                          className="text-xs py-1 px-2"
                          style={{ background: '#0d1117', border: '1px solid #1e2430', color: '#e8eaf0', borderRadius: '6px' }}
                        >
                          {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                        </select>
                        <button
                          onClick={() => catMutation.mutate({ id: tx.id, category: editCat })}
                          className="text-xs px-2 py-1 rounded"
                          style={{ background: '#4f8ef7', color: 'white' }}
                        >✓</button>
                        <button onClick={() => setEditingId(null)} className="text-xs px-1" style={{ color: '#8b92a5' }}>✕</button>
                      </div>
                    ) : (
                      <button onClick={() => { setEditingId(tx.id); setEditCat(tx.category || 'Other') }}>
                        <CategoryPill category={tx.category || 'Other'} size="xs" />
                      </button>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={tx.moodTag || ''}
                      onChange={e => e.target.value && moodMutation.mutate({ id: tx.id, moodTag: e.target.value })}
                      className="text-xs py-0.5 px-1.5 rounded"
                      style={{ background: 'transparent', border: '1px solid #1e2430', color: '#8b92a5' }}
                    >
                      <option value="">— Tag</option>
                      {Object.entries(MOOD_STYLES).map(([k, v]) => (
                        <option key={k} value={k}>{v.label}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3 text-sm font-semibold whitespace-nowrap" style={{ color: tx.type === 'CREDIT' ? '#4caf7d' : '#e05a5a' }}>
                    {tx.type === 'CREDIT' ? '+' : '-'}{formatINR(tx.amount)}
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-xs px-2 py-0.5 rounded-full" style={{
                      background: tx.isReviewed ? '#1a2d1a' : '#2d2214',
                      color: tx.isReviewed ? '#4caf7d' : '#e09040'
                    }}>
                      {tx.isReviewed ? 'Reviewed' : 'Pending'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 mt-4">
          <button
            onClick={() => setPage(p => Math.max(0, p - 1))}
            disabled={page === 0}
            className="p-1.5 rounded-lg disabled:opacity-40"
            style={{ background: '#131920', border: '1px solid #1e2430' }}
          >
            <ChevronLeft size={16} style={{ color: '#8b92a5' }} />
          </button>
          <span className="text-sm" style={{ color: '#8b92a5' }}>
            Page {page + 1} of {data.totalPages}
          </span>
          <button
            onClick={() => setPage(p => Math.min(data.totalPages - 1, p + 1))}
            disabled={page >= data.totalPages - 1}
            className="p-1.5 rounded-lg disabled:opacity-40"
            style={{ background: '#131920', border: '1px solid #1e2430' }}
          >
            <ChevronRight size={16} style={{ color: '#8b92a5' }} />
          </button>
        </div>
      )}
    </div>
  )
}
