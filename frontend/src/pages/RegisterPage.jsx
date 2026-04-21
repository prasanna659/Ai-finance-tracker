import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Sparkles } from 'lucide-react'
import { authApi } from '../lib/api'
import { useAuthStore } from '../store/authStore'
import toast from 'react-hot-toast'

export default function RegisterPage() {
  const [form, setForm] = useState({ fullName: '', email: '', password: '', monthlyIncome: '' })
  const [loading, setLoading] = useState(false)
  const { login } = useAuthStore()
  const navigate = useNavigate()

  const submit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const { data } = await authApi.register({
        ...form,
        monthlyIncome: form.monthlyIncome ? parseFloat(form.monthlyIncome) : 0,
      })
      login(data)
      navigate('/dashboard')
      toast.success('Welcome to WealthMind!')
    } catch (err) {
      toast.error(err.response?.data?.error || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ background: '#0d1117' }}>
      <div className="w-full max-w-sm">
        <div className="flex items-center justify-center gap-2 mb-8">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #4f8ef7, #c46fd4)' }}>
            <Sparkles size={20} color="white" />
          </div>
          <span className="text-2xl font-bold gradient-text">WealthMind</span>
        </div>

        <div className="card p-6">
          <h1 className="text-lg font-bold mb-1" style={{ color: '#e8eaf0' }}>Create account</h1>
          <p className="text-sm mb-6" style={{ color: '#8b92a5' }}>Start your financial journey</p>

          <form onSubmit={submit} className="space-y-4">
            {[
              { key: 'fullName', label: 'Full Name', type: 'text', placeholder: 'Rahul Sharma' },
              { key: 'email', label: 'Email', type: 'email', placeholder: 'you@example.com' },
              { key: 'password', label: 'Password', type: 'password', placeholder: '••••••••' },
              { key: 'monthlyIncome', label: 'Monthly Income (₹)', type: 'number', placeholder: '50000' },
            ].map(({ key, label, type, placeholder }) => (
              <div key={key}>
                <label className="block text-xs font-medium mb-1.5" style={{ color: '#8b92a5' }}>{label}</label>
                <input
                  type={type}
                  value={form[key]}
                  onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
                  placeholder={placeholder}
                  required={key !== 'monthlyIncome'}
                  className="w-full"
                />
              </div>
            ))}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-lg font-semibold text-sm disabled:opacity-50"
              style={{ background: '#4f8ef7', color: 'white' }}
            >
              {loading ? 'Creating account...' : 'Create account'}
            </button>
          </form>

          <p className="text-center text-sm mt-4" style={{ color: '#8b92a5' }}>
            Already have an account?{' '}
            <Link to="/login" style={{ color: '#4f8ef7' }}>Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
