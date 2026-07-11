import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Bell, Check, Trash2, CheckCheck } from 'lucide-react'
import { notificationApi } from '../lib/api'
import PageHeader from '../components/ui/PageHeader'
import toast from 'react-hot-toast'

const TYPE_STYLE = {
  BUDGET_ALERT:         { bg: '#2d1e14', text: '#e09040', label: 'Budget' },
  BILL_DUE:             { bg: '#2d2214', text: '#d4c46f', label: 'Bill' },
  SUBSCRIPTION_RENEWAL: { bg: '#1a2d1a', text: '#4caf7d', label: 'Subscription' },
  LARGE_TRANSACTION:    { bg: '#2d1a1a', text: '#e05a5a', label: 'Transaction' },
  GOAL_MILESTONE:       { bg: '#1a2d1a', text: '#4caf7d', label: 'Goal' },
  AI_INSIGHT:           { bg: '#1a1a2d', text: '#6fa0e0', label: 'AI Insight' },
  PAYMENT_STATUS:       { bg: '#1a2430', text: '#4f8ef7', label: 'Payment' },
}

export default function NotificationsPage() {
  const qc = useQueryClient()

  const { data: notifications = [], isLoading } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => notificationApi.list().then(r => r.data),
  })

  const markReadMutation = useMutation({
    mutationFn: (id) => notificationApi.markRead(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
  })

  const markAllMutation = useMutation({
    mutationFn: () => notificationApi.markAllRead(),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['notifications'] }); toast.success('All marked as read') },
  })

  const deleteMutation = useMutation({
    mutationFn: (id) => notificationApi.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
  })

  const unread = notifications.filter(n => !n.isRead).length

  return (
    <div className="p-6 max-w-2xl">
      <PageHeader
        title="Notifications"
        subtitle={unread > 0 ? `${unread} unread` : 'All caught up'}
        actions={
          unread > 0 ? (
            <button
              onClick={() => markAllMutation.mutate()}
              disabled={markAllMutation.isPending}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium"
              style={{ background: '#131920', border: '1px solid #1e2430', color: '#8b92a5' }}
            >
              <CheckCheck size={14} /> Mark all read
            </button>
          ) : null
        }
      />

      {isLoading ? (
        <div className="text-center py-12 text-sm" style={{ color: '#8b92a5' }}>Loading...</div>
      ) : notifications.length === 0 ? (
        <div className="card p-12 text-center">
          <Bell size={40} className="mx-auto mb-3" style={{ color: '#1e2430' }} />
          <p className="text-sm" style={{ color: '#8b92a5' }}>No notifications yet.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {notifications.map(n => {
            const style = TYPE_STYLE[n.type] || TYPE_STYLE.AI_INSIGHT
            return (
              <div
                key={n.id}
                className="card p-4 flex items-start gap-3"
                style={{ opacity: n.isRead ? 0.6 : 1, borderLeft: n.isRead ? 'none' : `3px solid ${style.text}` }}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs px-1.5 py-0.5 rounded-full font-medium" style={{ background: style.bg, color: style.text }}>
                      {style.label}
                    </span>
                    <p className="text-sm font-semibold" style={{ color: '#e8eaf0' }}>{n.title}</p>
                  </div>
                  <p className="text-xs leading-relaxed" style={{ color: '#8b92a5' }}>{n.message}</p>
                  <p className="text-xs mt-1" style={{ color: '#444d5e' }}>
                    {new Date(n.createdAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                  {!n.isRead && (
                    <button
                      onClick={() => markReadMutation.mutate(n.id)}
                      className="p-1.5 rounded hover:opacity-70"
                      title="Mark read"
                      style={{ color: '#4caf7d' }}
                    >
                      <Check size={14} />
                    </button>
                  )}
                  <button
                    onClick={() => deleteMutation.mutate(n.id)}
                    className="p-1.5 rounded hover:opacity-70"
                    style={{ color: '#444d5e' }}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
