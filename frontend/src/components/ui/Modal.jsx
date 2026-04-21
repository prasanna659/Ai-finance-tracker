import { X } from 'lucide-react'
import { useEffect } from 'react'

export default function Modal({ open, onClose, title, children, width = '480px' }) {
  useEffect(() => {
    const handler = (e) => e.key === 'Escape' && onClose()
    if (open) document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.7)' }}
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div className="card w-full max-h-[90vh] overflow-y-auto" style={{ maxWidth: width }}>
        <div className="flex items-center justify-between p-4 border-b" style={{ borderColor: '#1e2430' }}>
          <h2 className="font-semibold" style={{ color: '#e8eaf0' }}>{title}</h2>
          <button onClick={onClose} className="hover:opacity-70">
            <X size={18} style={{ color: '#8b92a5' }} />
          </button>
        </div>
        <div className="p-4">{children}</div>
      </div>
    </div>
  )
}
