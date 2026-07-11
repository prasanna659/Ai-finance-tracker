import { useState, useEffect } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { User, Mail, IndianRupee, Zap, Calendar, ShieldCheck } from 'lucide-react'
import { profileApi, aiApi } from '../lib/api'
import { formatDate } from '../lib/utils'
import PageHeader from '../components/ui/PageHeader'
import toast from 'react-hot-toast'

const inputStyle = {
  width: '100%',
  background: '#0d1117',
  border: '1px solid #1e2430',
  borderRadius: '8px',
  padding: '9px 12px',
  color: '#e8eaf0',
  fontSize: '14px',
  outline: 'none',
  boxSizing: 'border-box',
}

const readonlyInputStyle = {
  ...inputStyle,
  color: '#8b92a5',
  cursor: 'not-allowed',
  opacity: 0.7,
}

export default function ProfilePage() {
  const [name, setName] = useState('')
  const [income, setIncome] = useState('')

  const { data: profile, isLoading: profileLoading } = useQuery({
    queryKey: ['profile'],
    queryFn: () => profileApi.get().then(r => r.data),
  })

  const { data: quota } = useQuery({
    queryKey: ['ai-quota'],
    queryFn: () => aiApi.quota().then(r => r.data),
  })

  // Populate form when profile loads
  useEffect(() => {
    if (profile) {
      setName(profile.fullName ?? profile.name ?? '')
      setIncome(profile.monthlyIncome != null ? String(profile.monthlyIncome) : '')
    }
  }, [profile])

  const updateMutation = useMutation({
    mutationFn: (data) => profileApi.update(data),
    onSuccess: () => toast.success('Profile saved'),
    onError: (err) => {
      const msg = err?.response?.data?.message || 'Failed to save profile'
      toast.error(msg)
    },
  })

  function handleSave() {
    if (!name.trim()) return toast.error('Name cannot be empty')
    updateMutation.mutate({
      fullName: name.trim(),
      monthlyIncome: income ? parseFloat(income) : null,
    })
  }

  // Backend returns { remaining: X, total: 20 }
  const totalCalls = quota?.total ?? 20
  const usedCalls = totalCalls - (quota?.remaining ?? totalCalls)
  const remainingCalls = quota?.remaining ?? 0
  const quotaPct = totalCalls > 0 ? Math.min(100, (usedCalls / totalCalls) * 100) : 0
  const quotaColor = quotaPct > 80 ? '#e05a5a' : quotaPct > 50 ? '#e09040' : '#4caf7d'

  return (
    <div style={{ padding: '24px', maxWidth: '680px' }}>
      <PageHeader
        title="Profile & Settings"
        subtitle="Manage your account details and preferences"
      />

      {profileLoading ? (
        <div style={{ textAlign: 'center', padding: '48px', color: '#8b92a5' }}>Loading...</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

          {/* Profile form */}
          <div
            style={{
              background: '#131920',
              border: '1px solid #1e2430',
              borderRadius: '12px',
              padding: '20px',
            }}
          >
            <h2
              style={{
                color: '#e8eaf0',
                fontSize: '14px',
                fontWeight: 600,
                margin: '0 0 16px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <User size={15} style={{ color: '#4f8ef7' }} /> Personal Info
            </h2>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {/* Full Name */}
              <div>
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                    color: '#8b92a5',
                    fontSize: '12px',
                    marginBottom: '6px',
                  }}
                >
                  <User size={11} /> Full Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="Your full name"
                  style={inputStyle}
                />
              </div>

              {/* Email (read-only) */}
              <div>
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                    color: '#8b92a5',
                    fontSize: '12px',
                    marginBottom: '6px',
                  }}
                >
                  <Mail size={11} /> Email
                </label>
                <input
                  type="email"
                  value={profile?.email ?? ''}
                  readOnly
                  style={readonlyInputStyle}
                />
              </div>

              {/* Monthly Income */}
              <div>
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                    color: '#8b92a5',
                    fontSize: '12px',
                    marginBottom: '6px',
                  }}
                >
                  <IndianRupee size={11} /> Monthly Income (₹)
                </label>
                <input
                  type="number"
                  value={income}
                  onChange={e => setIncome(e.target.value)}
                  placeholder="e.g. 80000"
                  style={inputStyle}
                />
              </div>
            </div>

            <button
              onClick={handleSave}
              disabled={updateMutation.isPending}
              style={{
                marginTop: '18px',
                padding: '10px 24px',
                borderRadius: '8px',
                background: '#4f8ef7',
                color: 'white',
                fontSize: '13px',
                fontWeight: 600,
                border: 'none',
                cursor: updateMutation.isPending ? 'not-allowed' : 'pointer',
                opacity: updateMutation.isPending ? 0.7 : 1,
              }}
            >
              {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
            </button>
          </div>

          {/* AI Usage */}
          <div
            style={{
              background: '#131920',
              border: '1px solid #1e2430',
              borderRadius: '12px',
              padding: '20px',
            }}
          >
            <h2
              style={{
                color: '#e8eaf0',
                fontSize: '14px',
                fontWeight: 600,
                margin: '0 0 16px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <Zap size={15} style={{ color: '#c46fd4' }} /> AI Usage
            </h2>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
              <span style={{ color: '#8b92a5', fontSize: '13px' }}>Calls used this month</span>
              <span style={{ color: '#e8eaf0', fontWeight: 600, fontSize: '14px' }}>
                {usedCalls} / {totalCalls}
              </span>
            </div>

            {/* Progress bar */}
            <div
              style={{
                height: '6px',
                background: '#1e2430',
                borderRadius: '999px',
                overflow: 'hidden',
                marginBottom: '8px',
              }}
            >
              <div
                style={{
                  height: '100%',
                  width: `${quotaPct}%`,
                  background: quotaColor,
                  borderRadius: '999px',
                  transition: 'width 0.4s ease',
                }}
              />
            </div>

            <p style={{ color: quotaColor, fontSize: '12px', margin: 0, fontWeight: 600 }}>
              {remainingCalls} call{remainingCalls !== 1 ? 's' : ''} remaining
            </p>

            {quotaPct > 80 && (
              <p style={{ color: '#e09040', fontSize: '12px', margin: '6px 0 0' }}>
                You're running low on AI calls. Quota resets at the start of next month.
              </p>
            )}
          </div>

          {/* Account info */}
          <div
            style={{
              background: '#131920',
              border: '1px solid #1e2430',
              borderRadius: '12px',
              padding: '20px',
            }}
          >
            <h2
              style={{
                color: '#e8eaf0',
                fontSize: '14px',
                fontWeight: 600,
                margin: '0 0 16px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <ShieldCheck size={15} style={{ color: '#4caf7d' }} /> Account Info
            </h2>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 12px',
                  background: '#0d1117',
                  borderRadius: '8px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Mail size={13} style={{ color: '#8b92a5' }} />
                  <span style={{ color: '#8b92a5', fontSize: '13px' }}>Email</span>
                </div>
                <span style={{ color: '#e8eaf0', fontSize: '13px', fontWeight: 500 }}>
                  {profile?.email ?? '—'}
                </span>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 12px',
                  background: '#0d1117',
                  borderRadius: '8px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Calendar size={13} style={{ color: '#8b92a5' }} />
                  <span style={{ color: '#8b92a5', fontSize: '13px' }}>Member since</span>
                </div>
                <span style={{ color: '#e8eaf0', fontSize: '13px', fontWeight: 500 }}>
                  {profile?.createdAt ? formatDate(profile.createdAt) : '—'}
                </span>
              </div>
            </div>
          </div>

        </div>
      )}
    </div>
  )
}
