import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Zap, Loader2 } from 'lucide-react'
import { setuApi } from '../../lib/api'
import toast from 'react-hot-toast'

export default function BankSyncButton({ className = '', size = 'default' }) {
  const [isLoading, setIsLoading] = useState(false)

  const syncMutation = useMutation({
    mutationFn: () => setuApi.initiateSync().then(r => r.data),
    onSuccess: (data) => {
      if (data.url) {
        // Redirect to Setu Sandbox UI for consent authorization
        window.location.href = data.url
      } else {
        toast.error('Failed to get consent URL')
        setIsLoading(false)
      }
    },
    onError: (error) => {
      console.error('Bank sync initiation failed:', error)
      toast.error('Failed to initiate bank sync. Please try again.')
      setIsLoading(false)
    }
  })

  const handleSync = () => {
    setIsLoading(true)
    syncMutation.mutate()
  }

  const sizeClasses = {
    default: 'px-4 py-2 text-sm',
    small: 'px-3 py-1.5 text-xs',
    large: 'px-6 py-3 text-base'
  }

  return (
    <button
      onClick={handleSync}
      disabled={isLoading || syncMutation.isPending}
      className={`
        flex items-center justify-center gap-2 rounded-lg font-semibold
        bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-800 disabled:opacity-50
        text-white transition-all duration-200
        ${sizeClasses[size]}
        ${className}
      `}
    >
      {isLoading || syncMutation.isPending ? (
        <>
          <Loader2 size={size === 'small' ? 14 : 18} className="animate-spin" />
          <span>Connecting...</span>
        </>
      ) : (
        <>
          <Zap size={size === 'small' ? 14 : 18} />
          <span>Sync Real Bank Account via UPI/AA</span>
        </>
      )}
    </button>
  )
}
