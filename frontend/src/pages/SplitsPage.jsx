import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Users, Trash2, Copy, Check, ArrowRight } from 'lucide-react'
import { splitApi } from '../lib/api'
import { formatINR, formatDate } from '../lib/utils'
import PageHeader from '../components/ui/PageHeader'
import Modal from '../components/ui/Modal'
import toast from 'react-hot-toast'

const EMPTY_MEMBER = { name: '', paid: '' }

function SettlementModal({ open, onClose, splitId, splitTitle }) {
  const { data: settlement, isLoading } = useQuery({
    queryKey: ['split-settlement', splitId],
    queryFn: () => splitApi.settlement(splitId).then(r => r.data),
    enabled: open && !!splitId,
  })

  const [copied, setCopied] = useState(false)

  function buildWhatsAppText() {
    if (!settlement) return ''
    const lines = [`*${splitTitle || 'Split Expense'} Settlement*`, '']
    settlement.members?.forEach(m => {
      if (m.owes > 0) {
        lines.push(`• ${m.name} owes ${formatINR(m.owes)}`)
      } else if (m.receives > 0) {
        lines.push(`• ${m.name} receives ${formatINR(m.receives)}`)
      } else {
        lines.push(`• ${m.name} is settled ✓`)
      }
    })
    if (settlement.transactions?.length) {
      lines.push('', '*Transfers:*')
      settlement.transactions.forEach(t => {
        lines.push(`${t.from} → ${t.to}: ${formatINR(t.amount)}`)
      })
    }
    return lines.join('\n')
  }

  function handleCopy() {
    const text = buildWhatsAppText()
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true)
      toast.success('Copied to clipboard')
      setTimeout(() => setCopied(false), 2000)
    })
  }

  return (
    <Modal open={open} onClose={onClose} title="Settlement Breakdown" width="500px">
      {isLoading ? (
        <div style={{ textAlign: 'center', padding: '32px', color: '#8b92a5' }}>Loading...</div>
      ) : !settlement ? (
        <div style={{ textAlign: 'center', padding: '32px', color: '#8b92a5' }}>No settlement data.</div>
      ) : (
        <>
          {/* Per-person breakdown */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '16px' }}>
            {settlement.members?.map((m, i) => (
              <div
                key={i}
                style={{
                  background: '#0d1117',
                  borderRadius: '10px',
                  padding: '12px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <p style={{ color: '#e8eaf0', fontWeight: 600, fontSize: '14px', margin: 0 }}>{m.name}</p>
                  <p style={{ color: '#8b92a5', fontSize: '12px', margin: '2px 0 0' }}>
                    Paid {formatINR(m.paid)} · Share {formatINR(m.share ?? m.owes + m.paid)}
                  </p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  {m.owes > 0 ? (
                    <>
                      <p style={{ color: '#e05a5a', fontWeight: 700, fontSize: '15px', margin: 0 }}>
                        -{formatINR(m.owes)}
                      </p>
                      <p style={{ color: '#e05a5a', fontSize: '11px', margin: 0 }}>owes</p>
                    </>
                  ) : m.receives > 0 ? (
                    <>
                      <p style={{ color: '#4caf7d', fontWeight: 700, fontSize: '15px', margin: 0 }}>
                        +{formatINR(m.receives)}
                      </p>
                      <p style={{ color: '#4caf7d', fontSize: '11px', margin: 0 }}>receives</p>
                    </>
                  ) : (
                    <p style={{ color: '#8b92a5', fontSize: '13px', margin: 0 }}>Settled ✓</p>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Transfer instructions */}
          {settlement.transactions?.length > 0 && (
            <div
              style={{
                background: '#131920',
                border: '1px solid #1e2430',
                borderRadius: '10px',
                padding: '12px 14px',
                marginBottom: '16px',
              }}
            >
              <p style={{ color: '#8b92a5', fontSize: '12px', fontWeight: 600, marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Transfers
              </p>
              {settlement.transactions.map((t, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                  <span style={{ color: '#e8eaf0', fontSize: '13px' }}>{t.from}</span>
                  <ArrowRight size={13} style={{ color: '#4f8ef7' }} />
                  <span style={{ color: '#e8eaf0', fontSize: '13px' }}>{t.to}</span>
                  <span style={{ color: '#4caf7d', fontWeight: 600, fontSize: '13px', marginLeft: 'auto' }}>
                    {formatINR(t.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}

          <button
            onClick={handleCopy}
            style={{
              width: '100%',
              padding: '10px',
              borderRadius: '8px',
              background: copied ? '#1a2d1a' : '#1a2430',
              border: `1px solid ${copied ? '#4caf7d' : '#1e2430'}`,
              color: copied ? '#4caf7d' : '#e8eaf0',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
            }}
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
            {copied ? 'Copied!' : 'Copy for WhatsApp'}
          </button>
        </>
      )}
    </Modal>
  )
}

export default function SplitsPage() {
  const qc = useQueryClient()
  const [createOpen, setCreateOpen] = useState(false)
  const [settlementSplit, setSettlementSplit] = useState(null)

  // Create form state
  const [title, setTitle] = useState('')
  const [totalAmount, setTotalAmount] = useState('')
  const [members, setMembers] = useState([{ ...EMPTY_MEMBER }, { ...EMPTY_MEMBER }])

  const { data: splits = [], isLoading } = useQuery({
    queryKey: ['splits'],
    queryFn: () => splitApi.list().then(r => r.data),
  })

  const createMutation = useMutation({
    mutationFn: (data) => splitApi.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['splits'] })
      setCreateOpen(false)
      resetForm()
      toast.success('Split created')
    },
    onError: () => toast.error('Failed to create split'),
  })

  function resetForm() {
    setTitle('')
    setTotalAmount('')
    setMembers([{ ...EMPTY_MEMBER }, { ...EMPTY_MEMBER }])
  }

  function handleAddMember() {
    setMembers(m => [...m, { ...EMPTY_MEMBER }])
  }

  function handleRemoveMember(idx) {
    setMembers(m => m.filter((_, i) => i !== idx))
  }

  function handleMemberChange(idx, field, value) {
    setMembers(m => m.map((mem, i) => i === idx ? { ...mem, [field]: value } : mem))
  }

  function handleSubmit() {
    if (!title.trim()) return toast.error('Title is required')
    if (!totalAmount || isNaN(parseFloat(totalAmount))) return toast.error('Enter a valid total amount')
    const validMembers = members.filter(m => m.name.trim())
    if (validMembers.length < 2) return toast.error('Add at least 2 members')

    createMutation.mutate({
      title: title.trim(),
      totalAmount: parseFloat(totalAmount),
      members: validMembers.map(m => ({
        name: m.name.trim(),
        amountPaid: parseFloat(m.paid) || 0,
      })),
    })
  }

  const inputStyle = {
    width: '100%',
    background: '#0d1117',
    border: '1px solid #1e2430',
    borderRadius: '8px',
    padding: '8px 10px',
    color: '#e8eaf0',
    fontSize: '13px',
    outline: 'none',
    boxSizing: 'border-box',
  }

  return (
    <div style={{ padding: '24px' }}>
      <PageHeader
        title="Split Expenses"
        subtitle="Track shared costs and settle up easily"
        actions={
          <button
            onClick={() => setCreateOpen(true)}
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
              cursor: 'pointer',
            }}
          >
            <Plus size={14} /> New Split
          </button>
        }
      />

      {/* Splits list */}
      {isLoading ? (
        <div style={{ textAlign: 'center', padding: '40px', color: '#8b92a5' }}>Loading...</div>
      ) : splits.length === 0 ? (
        <div
          style={{
            background: '#131920',
            border: '1px dashed #1e2430',
            borderRadius: '12px',
            padding: '48px',
            textAlign: 'center',
          }}
        >
          <Users size={36} style={{ color: '#1e2430', margin: '0 auto 12px' }} />
          <p style={{ color: '#8b92a5', fontSize: '14px', margin: '0 0 4px' }}>No splits yet.</p>
          <p style={{ color: '#444d5e', fontSize: '13px', margin: 0 }}>
            Create a split to track shared expenses with friends.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {splits.map(split => (
            <div
              key={split.id}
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
              <div style={{ flex: 1 }}>
                <p style={{ color: '#e8eaf0', fontWeight: 600, fontSize: '15px', margin: '0 0 4px' }}>
                  {split.title}
                </p>
                <div style={{ display: 'flex', gap: '16px' }}>
                  <span style={{ color: '#8b92a5', fontSize: '12px' }}>
                    {formatDate(split.createdAt || split.date)}
                  </span>
                  <span style={{ color: '#8b92a5', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Users size={11} /> {split.memberCount ?? split.members?.length ?? '—'} members
                  </span>
                </div>
              </div>
              <div style={{ textAlign: 'right', marginRight: '16px' }}>
                <p style={{ color: '#e8eaf0', fontWeight: 700, fontSize: '16px', margin: 0 }}>
                  {formatINR(split.totalAmount)}
                </p>
                <p style={{ color: '#8b92a5', fontSize: '11px', margin: 0 }}>total</p>
              </div>
              <button
                onClick={() => setSettlementSplit(split)}
                style={{
                  padding: '7px 14px',
                  borderRadius: '8px',
                  background: '#1a2430',
                  border: '1px solid #1e2430',
                  color: '#4f8ef7',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                View Settlement
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Create modal */}
      <Modal
        open={createOpen}
        onClose={() => { setCreateOpen(false); resetForm() }}
        title="New Split Expense"
        width="520px"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <label style={{ display: 'block', color: '#8b92a5', fontSize: '12px', marginBottom: '5px' }}>
              Title
            </label>
            <input
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="e.g. Goa Trip, Dinner at Taj"
              style={inputStyle}
            />
          </div>
          <div>
            <label style={{ display: 'block', color: '#8b92a5', fontSize: '12px', marginBottom: '5px' }}>
              Total Amount (₹)
            </label>
            <input
              type="number"
              value={totalAmount}
              onChange={e => setTotalAmount(e.target.value)}
              placeholder="0"
              style={inputStyle}
            />
          </div>

          {/* Members */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
              <label style={{ color: '#8b92a5', fontSize: '12px' }}>Members</label>
              <button
                onClick={handleAddMember}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  background: 'none',
                  border: 'none',
                  color: '#4f8ef7',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  padding: 0,
                }}
              >
                <Plus size={12} /> Add Member
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {members.map((m, idx) => (
                <div key={idx} style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <input
                    type="text"
                    value={m.name}
                    onChange={e => handleMemberChange(idx, 'name', e.target.value)}
                    placeholder={`Member ${idx + 1} name`}
                    style={{ ...inputStyle, flex: 2 }}
                  />
                  <input
                    type="number"
                    value={m.paid}
                    onChange={e => handleMemberChange(idx, 'paid', e.target.value)}
                    placeholder="Amount paid"
                    style={{ ...inputStyle, flex: 1 }}
                  />
                  {members.length > 2 && (
                    <button
                      onClick={() => handleRemoveMember(idx)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#e05a5a',
                        cursor: 'pointer',
                        padding: '4px',
                        display: 'flex',
                        alignItems: 'center',
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <button
            onClick={handleSubmit}
            disabled={createMutation.isPending}
            style={{
              width: '100%',
              padding: '10px',
              borderRadius: '8px',
              background: '#4f8ef7',
              color: 'white',
              fontSize: '13px',
              fontWeight: 600,
              border: 'none',
              cursor: createMutation.isPending ? 'not-allowed' : 'pointer',
              opacity: createMutation.isPending ? 0.7 : 1,
              marginTop: '4px',
            }}
          >
            {createMutation.isPending ? 'Creating...' : 'Create Split'}
          </button>
        </div>
      </Modal>

      {/* Settlement modal */}
      <SettlementModal
        open={!!settlementSplit}
        onClose={() => setSettlementSplit(null)}
        splitId={settlementSplit?.id}
        splitTitle={settlementSplit?.title}
      />
    </div>
  )
}
