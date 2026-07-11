import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Radar, RefreshCw, PauseCircle, XCircle, Calendar, DollarSign } from 'lucide-react'
import { subApi } from '../lib/api'
import { formatINR, formatDate } from '../lib/utils'
import PageHeader from '../components/ui/PageHeader'
import toast from 'react-hot-toast'

const STATUS_STYLE = {
  ACTIVE:    { bg: '#1a2d1a', text: '#4caf7d', label: 'Active' },
  CANCELLED: { bg: '#2d1a1a', text: '#e05a5a', label: 'Cancelled' },
  PAUSED:    { bg: '#2d2214', text: '#e09040', label: 'Paused' },
}

function StatusPill({ status }) {
  const s = STATUS_STYLE[status] || STATUS_STYLE.ACTIVE
  return (
    <span
      style={{
        background: s.bg,
        color: s.text,
        padding: '2px 10px',
        borderRadius: '999px',
        fontSize: '11px',
        fontWeight: 600,
      }}
    >
      {s.label}
    </span>
  )
}

function SubCard({ sub, onStatusChange, isPending }) {
  return (
    <div
      style={{
        background: '#131920',
        border: '1px solid #1e2430',
        borderRadius: '12px',
        padding: '16px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px',
      }}
    >
      {/* Left: name + meta */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
          <p style={{ color: '#e8eaf0', fontWeight: 600, fontSize: '15px', margin: 0 }}>
            {sub.merchantName || sub.merchant || 'Unknown'}
          </p>
          <StatusPill status={sub.status} />
        </div>
        <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
          <span style={{ color: '#8b92a5', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Calendar size={12} />
            {sub.frequency || 'Monthly'}
          </span>
          {sub.lastChargeDate && (
            <span style={{ color: '#8b92a5', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px' }}>
              Last: {formatDate(sub.lastChargeDate)}
            </span>
          )}
        </div>
      </div>

      {/* Center: amount */}
      <div style={{ textAlign: 'right', minWidth: '90px' }}>
        <p style={{ color: '#e8eaf0', fontWeight: 700, fontSize: '16px', margin: 0 }}>
          {formatINR(sub.monthlyAmount ?? sub.amount)}
        </p>
        <p style={{ color: '#8b92a5', fontSize: '11px', margin: 0 }}>/ month</p>
      </div>

      {/* Actions */}
      {sub.status === 'ACTIVE' && (
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            onClick={() => onStatusChange(sub.id, 'PAUSED')}
            disabled={isPending}
            title="Pause"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              padding: '6px 12px',
              borderRadius: '8px',
              border: '1px solid #2d2214',
              background: '#2d2214',
              color: '#e09040',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
              opacity: isPending ? 0.5 : 1,
            }}
          >
            <PauseCircle size={13} /> Pause
          </button>
          <button
            onClick={() => onStatusChange(sub.id, 'CANCELLED')}
            disabled={isPending}
            title="Cancel"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              padding: '6px 12px',
              borderRadius: '8px',
              border: '1px solid #2d1a1a',
              background: '#2d1a1a',
              color: '#e05a5a',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
              opacity: isPending ? 0.5 : 1,
            }}
          >
            <XCircle size={13} /> Cancel
          </button>
        </div>
      )}
      {sub.status === 'PAUSED' && (
        <button
          onClick={() => onStatusChange(sub.id, 'ACTIVE')}
          disabled={isPending}
          title="Resume"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
            padding: '6px 12px',
            borderRadius: '8px',
            border: '1px solid #1a2d1a',
            background: '#1a2d1a',
            color: '#4caf7d',
            fontSize: '12px',
            fontWeight: 600,
            cursor: 'pointer',
            opacity: isPending ? 0.5 : 1,
          }}
        >
          ▶ Resume
        </button>
      )}
    </div>
  )
}

export default function RecurringsPage() {
  const qc = useQueryClient()
  const [pendingId, setPendingId] = useState(null)

  const { data: subs = [], isLoading: subsLoading } = useQuery({
    queryKey: ['subscriptions'],
    queryFn: () => subApi.list().then(r => r.data),
  })

  const { data: summary } = useQuery({
    queryKey: ['subscriptions', 'summary'],
    queryFn: () => subApi.summary().then(r => r.data),
  })

  const detectMutation = useMutation({
    mutationFn: () => subApi.detect(),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['subscriptions'] })
      const count = res.data?.detected ?? res.data?.length ?? 0
      toast.success(`Scan complete — ${count} subscription${count !== 1 ? 's' : ''} found`)
    },
    onError: () => toast.error('Scan failed. Please try again.'),
  })

  const statusMutation = useMutation({
    mutationFn: ({ id, status }) => subApi.updateStatus(id, status),
    onMutate: ({ id }) => setPendingId(id),
    onSuccess: (_, { status }) => {
      qc.invalidateQueries({ queryKey: ['subscriptions'] })
      toast.success(`Subscription ${status === 'PAUSED' ? 'paused' : 'cancelled'}`)
    },
    onError: () => toast.error('Failed to update status'),
    onSettled: () => setPendingId(null),
  })

  const activeSubs = subs.filter(s => s.status === 'ACTIVE')
  const inactiveSubs = subs.filter(s => s.status !== 'ACTIVE')

  const monthlyBurn = summary?.monthlyBurn ?? activeSubs.reduce((acc, s) => acc + Number(s.monthlyAmount ?? s.amount ?? 0), 0)
  const annualBurn = summary?.annualBurn ?? monthlyBurn * 12
  const totalActive = summary?.totalActive ?? activeSubs.length

  return (
    <div style={{ padding: '24px' }}>
      <PageHeader
        title="Subscription Radar"
        subtitle="Monitor and manage your recurring charges"
        actions={
          <button
            onClick={() => detectMutation.mutate()}
            disabled={detectMutation.isPending}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '7px 14px',
              borderRadius: '8px',
              background: '#4f8ef7',
              color: 'white',
              fontSize: '13px',
              fontWeight: 600,
              border: 'none',
              cursor: detectMutation.isPending ? 'not-allowed' : 'pointer',
              opacity: detectMutation.isPending ? 0.7 : 1,
            }}
          >
            <RefreshCw size={14} style={{ animation: detectMutation.isPending ? 'spin 1s linear infinite' : 'none' }} />
            {detectMutation.isPending ? 'Scanning...' : 'Scan Transactions'}
          </button>
        }
      />

      {/* Summary cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginBottom: '24px' }}>
        <div style={{ background: '#131920', border: '1px solid #1e2430', borderRadius: '12px', padding: '16px' }}>
          <p style={{ color: '#8b92a5', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.08em', margin: '0 0 6px' }}>
            Total Active
          </p>
          <p style={{ color: '#4caf7d', fontSize: '28px', fontWeight: 700, margin: 0 }}>{totalActive}</p>
          <p style={{ color: '#8b92a5', fontSize: '12px', margin: '2px 0 0' }}>subscriptions</p>
        </div>
        <div style={{ background: '#131920', border: '1px solid #1e2430', borderRadius: '12px', padding: '16px' }}>
          <p style={{ color: '#8b92a5', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.08em', margin: '0 0 6px' }}>
            Monthly Burn
          </p>
          <p style={{ color: '#e09040', fontSize: '28px', fontWeight: 700, margin: 0 }}>{formatINR(monthlyBurn)}</p>
          <p style={{ color: '#8b92a5', fontSize: '12px', margin: '2px 0 0' }}>per month</p>
        </div>
        <div style={{ background: '#131920', border: '1px solid #1e2430', borderRadius: '12px', padding: '16px' }}>
          <p style={{ color: '#8b92a5', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.08em', margin: '0 0 6px' }}>
            Annual Burn
          </p>
          <p style={{ color: '#e05a5a', fontSize: '28px', fontWeight: 700, margin: 0 }}>{formatINR(annualBurn)}</p>
          <p style={{ color: '#8b92a5', fontSize: '12px', margin: '2px 0 0' }}>per year</p>
        </div>
      </div>

      {/* Active subscriptions */}
      <div style={{ marginBottom: '24px' }}>
        <h2 style={{ color: '#e8eaf0', fontSize: '14px', fontWeight: 600, marginBottom: '12px' }}>
          Active Subscriptions
        </h2>

        {subsLoading ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#8b92a5', fontSize: '14px' }}>
            Loading...
          </div>
        ) : activeSubs.length === 0 ? (
          <div
            style={{
              background: '#131920',
              border: '1px dashed #1e2430',
              borderRadius: '12px',
              padding: '40px',
              textAlign: 'center',
            }}
          >
            <Radar size={32} style={{ color: '#1e2430', margin: '0 auto 12px' }} />
            <p style={{ color: '#8b92a5', fontSize: '14px', margin: '0 0 4px' }}>
              No subscriptions detected.
            </p>
            <p style={{ color: '#444d5e', fontSize: '13px', margin: 0 }}>
              Click <strong style={{ color: '#4f8ef7' }}>Scan Transactions</strong> to auto-detect from your transactions.
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {activeSubs.map(sub => (
              <SubCard
                key={sub.id}
                sub={sub}
                onStatusChange={(id, status) => statusMutation.mutate({ id, status })}
                isPending={pendingId === sub.id}
              />
            ))}
          </div>
        )}
      </div>

      {/* Cancelled / Paused */}
      {inactiveSubs.length > 0 && (
        <div>
          <h2 style={{ color: '#8b92a5', fontSize: '14px', fontWeight: 600, marginBottom: '12px' }}>
            Paused &amp; Cancelled
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {inactiveSubs.map(sub => (
              <SubCard
                key={sub.id}
                sub={sub}
                onStatusChange={(id, status) => statusMutation.mutate({ id, status })}
                isPending={pendingId === sub.id}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
