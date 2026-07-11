import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { CreditCard, CheckCircle, XCircle, Clock, Send } from 'lucide-react'
import { paymentApi } from '../lib/api'
import { formatINR } from '../lib/utils'
import PageHeader from '../components/ui/PageHeader'
import Modal from '../components/ui/Modal'
import { usePaymentGateway } from '../components/ui/PaymentGateway'
import toast from 'react-hot-toast'

const STATUS_ICON = {
  PAID:    { icon: CheckCircle, color: '#4caf7d' },
  FAILED:  { icon: XCircle,     color: '#e05a5a' },
  CREATED: { icon: Clock,       color: '#e09040' },
  REFUNDED:{ icon: Clock,       color: '#8b92a5' },
}

const PAYMENT_PURPOSES = [
  'Credit Card Bill', 'Electricity Bill', 'Water Bill', 'Internet Bill',
  'Rent', 'Loan EMI', 'Insurance Premium', 'Savings Transfer', 'Other'
]

export default function PaymentsPage() {
  const qc = useQueryClient()
  const [payOpen, setPayOpen] = useState(false)
  const [form, setForm] = useState({ amount: '', purpose: 'Credit Card Bill' })
  const [page, setPage] = useState(0)

  const { data: historyData } = useQuery({
    queryKey: ['payments-history', page],
    queryFn: () => paymentApi.history(page, 15).then(r => r.data),
  })

  const { handlePayment, isProcessing } = usePaymentGateway({
    onPaymentSuccess: () => {
      qc.invalidateQueries({ queryKey: ['payments-history'] })
      setPayOpen(false)
    },
    onPaymentFailed: () => {
      qc.invalidateQueries({ queryKey: ['payments-history'] })
    },
  })

  const payments = historyData?.content || []
  const totalPaid = payments
    .filter(p => p.status === 'PAID')
    .reduce((s, p) => s + Number(p.amount || 0), 0)

  return (
    <div className="p-6">
      <PageHeader
        title="Payments"
        subtitle="Make and track your payments"
        actions={
          <button
            onClick={() => setPayOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium"
            style={{ background: '#4f8ef7', color: 'white' }}
          >
            <Send size={14} /> Make Payment
          </button>
        }
      />

      {/* Summary */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider mb-1" style={{ color: '#8b92a5' }}>Total Paid</p>
          <p className="text-xl font-bold" style={{ color: '#4caf7d' }}>{formatINR(totalPaid)}</p>
          <p className="text-xs mt-1" style={{ color: '#444d5e' }}>this page</p>
        </div>
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider mb-1" style={{ color: '#8b92a5' }}>Transactions</p>
          <p className="text-xl font-bold" style={{ color: '#e8eaf0' }}>{historyData?.totalElements || 0}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider mb-1" style={{ color: '#8b92a5' }}>Payment Gateway</p>
          <p className="text-sm font-semibold mt-1" style={{ color: '#4f8ef7' }}>Razorpay</p>
          <p className="text-xs" style={{ color: '#444d5e' }}>Secured & verified</p>
        </div>
      </div>

      {/* Payment history */}
      <div className="card overflow-hidden">
        <div className="p-4 border-b" style={{ borderColor: '#1e2430' }}>
          <h2 className="text-sm font-semibold" style={{ color: '#e8eaf0' }}>Payment History</h2>
        </div>
        {payments.length === 0 ? (
          <div className="text-center py-12">
            <CreditCard size={36} className="mx-auto mb-3" style={{ color: '#1e2430' }} />
            <p className="text-sm" style={{ color: '#8b92a5' }}>No payments yet.</p>
            <p className="text-xs mt-1" style={{ color: '#444d5e' }}>Make your first payment using the button above.</p>
          </div>
        ) : (
          <div className="divide-y" style={{ borderColor: '#1e2430' }}>
            {payments.map(p => {
              const st = STATUS_ICON[p.status] || STATUS_ICON.CREATED
              const Icon = st.icon
              return (
                <div key={p.id} className="flex items-center gap-4 px-4 py-3">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: `${st.color}15` }}>
                    <Icon size={16} style={{ color: st.color }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium" style={{ color: '#e8eaf0' }}>{p.purpose}</p>
                    <p className="text-xs" style={{ color: '#8b92a5' }}>
                      {p.paymentId ? `ID: ${p.paymentId.slice(0, 20)}...` : p.orderId?.slice(0, 24) || '—'}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold" style={{ color: '#e8eaf0' }}>{formatINR(p.amount)}</p>
                    <span className="text-xs px-2 py-0.5 rounded-full" style={{
                      background: `${st.color}15`, color: st.color
                    }}>{p.status}</span>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Make Payment Modal */}
      <Modal open={payOpen} onClose={() => setPayOpen(false)} title="Make a Payment">
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: '#8b92a5' }}>Purpose</label>
            <select value={form.purpose} onChange={e => setForm(f => ({ ...f, purpose: e.target.value }))} className="w-full">
              {PAYMENT_PURPOSES.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: '#8b92a5' }}>Amount (₹)</label>
            <input type="number" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}
              placeholder="5000" className="w-full" />
          </div>
          <div className="p-3 rounded-lg text-xs" style={{ background: '#0d1117', color: '#8b92a5' }}>
            <p>🔒 Payments are processed securely via <strong style={{ color: '#e8eaf0' }}>Razorpay</strong>. Add your Razorpay keys in the environment config to enable live payments.</p>
          </div>
          <button
            onClick={() => handlePayment(parseFloat(form.amount), form.purpose)}
            disabled={!form.amount || isProcessing}
            className="w-full py-2.5 rounded-lg font-semibold text-sm disabled:opacity-50 flex items-center justify-center gap-2"
            style={{ background: '#4f8ef7', color: 'white' }}
          >
            <Send size={14} />
            {isProcessing ? 'Processing...' : 'Proceed to Pay'}
          </button>
        </div>
      </Modal>
    </div>
  )
}
