import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { BarChart2 } from 'lucide-react'
import { txApi } from '../lib/api'
import { formatINR, CATEGORIES, getCategoryStyle } from '../lib/utils'
import PageHeader from '../components/ui/PageHeader'
import CategoryPill from '../components/ui/CategoryPill'

function getDefaultRange() {
  const to = new Date()
  const from = new Date()
  from.setMonth(from.getMonth() - 3)
  return {
    from: from.toISOString().split('T')[0],
    to: to.toISOString().split('T')[0],
  }
}

export default function CategoriesPage() {
  const defaults = getDefaultRange()
  const [from, setFrom] = useState(defaults.from)
  const [to, setTo] = useState(defaults.to)

  const { data: summary, isLoading } = useQuery({
    queryKey: ['tx-summary', from, to],
    queryFn: () => txApi.summary(from, to).then(r => r.data),
    enabled: !!from && !!to,
  })

  // Normalise: summary may be an array or an object with a `categories` key
  const rawCategories = Array.isArray(summary)
    ? summary
    : summary?.categories ?? []

  // Sort by total descending
  const categories = [...rawCategories].sort((a, b) => Number(b.total ?? b.amount ?? 0) - Number(a.total ?? a.amount ?? 0))

  const maxAmount = categories.length > 0
    ? Number(categories[0].total ?? categories[0].amount ?? 0)
    : 0

  const grandTotal = categories.reduce((acc, c) => acc + Number(c.total ?? c.amount ?? 0), 0)

  const inputStyle = {
    background: '#131920',
    border: '1px solid #1e2430',
    borderRadius: '8px',
    padding: '7px 10px',
    color: '#e8eaf0',
    fontSize: '13px',
    outline: 'none',
  }

  return (
    <div style={{ padding: '24px' }}>
      <PageHeader
        title="Categories"
        subtitle="Spending breakdown by category"
      />

      {/* Filters */}
      <div
        style={{
          background: '#131920',
          border: '1px solid #1e2430',
          borderRadius: '12px',
          padding: '14px 16px',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          marginBottom: '20px',
          flexWrap: 'wrap',
        }}
      >
        <span style={{ color: '#8b92a5', fontSize: '13px' }}>Date range:</span>
        <input
          type="date"
          value={from}
          onChange={e => setFrom(e.target.value)}
          style={inputStyle}
        />
        <span style={{ color: '#444d5e', fontSize: '13px' }}>to</span>
        <input
          type="date"
          value={to}
          onChange={e => setTo(e.target.value)}
          style={inputStyle}
        />
      </div>

      {/* Total summary */}
      {!isLoading && grandTotal > 0 && (
        <div
          style={{
            background: '#131920',
            border: '1px solid #1e2430',
            borderRadius: '12px',
            padding: '14px 18px',
            marginBottom: '20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <p style={{ color: '#8b92a5', fontSize: '12px', margin: '0 0 2px', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
              Total Spending
            </p>
            <p style={{ color: '#e8eaf0', fontSize: '24px', fontWeight: 700, margin: 0 }}>
              {formatINR(grandTotal)}
            </p>
          </div>
          <div style={{ textAlign: 'right' }}>
            <p style={{ color: '#8b92a5', fontSize: '12px', margin: '0 0 2px' }}>Categories</p>
            <p style={{ color: '#4f8ef7', fontSize: '20px', fontWeight: 700, margin: 0 }}>
              {categories.length}
            </p>
          </div>
        </div>
      )}

      {/* Category grid */}
      {isLoading ? (
        <div style={{ textAlign: 'center', padding: '48px', color: '#8b92a5', fontSize: '14px' }}>
          Loading...
        </div>
      ) : categories.length === 0 ? (
        <div
          style={{
            background: '#131920',
            border: '1px dashed #1e2430',
            borderRadius: '12px',
            padding: '48px',
            textAlign: 'center',
          }}
        >
          <BarChart2 size={36} style={{ color: '#1e2430', margin: '0 auto 12px' }} />
          <p style={{ color: '#8b92a5', fontSize: '14px', margin: '0 0 4px' }}>No spending data found.</p>
          <p style={{ color: '#444d5e', fontSize: '13px', margin: 0 }}>
            Try adjusting the date range or upload transactions.
          </p>
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
            gap: '14px',
          }}
        >
          {categories.map((cat, i) => {
            const name = cat.category || cat.name || 'Other'
            const amount = Number(cat.total ?? cat.amount ?? 0)
            const count = cat.count ?? cat.transactionCount ?? null
            const pct = maxAmount > 0 ? (amount / maxAmount) * 100 : 0
            const style = getCategoryStyle(name)

            return (
              <div
                key={i}
                style={{
                  background: '#131920',
                  border: '1px solid #1e2430',
                  borderRadius: '12px',
                  padding: '16px',
                }}
              >
                {/* Header */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                  <CategoryPill category={name} />
                  {count !== null && (
                    <span style={{ color: '#444d5e', fontSize: '11px' }}>
                      {count} txn{count !== 1 ? 's' : ''}
                    </span>
                  )}
                </div>

                {/* Amount */}
                <p style={{ color: '#e8eaf0', fontWeight: 700, fontSize: '20px', margin: '0 0 10px' }}>
                  {formatINR(amount)}
                </p>

                {/* Mini bar */}
                <div
                  style={{
                    height: '4px',
                    background: '#1e2430',
                    borderRadius: '999px',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      height: '100%',
                      width: `${pct}%`,
                      background: style.text,
                      borderRadius: '999px',
                      transition: 'width 0.4s ease',
                    }}
                  />
                </div>
                <p style={{ color: '#444d5e', fontSize: '11px', margin: '5px 0 0', textAlign: 'right' }}>
                  {pct.toFixed(0)}% of top
                </p>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
