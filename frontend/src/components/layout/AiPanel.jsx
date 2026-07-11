import { useState, useRef, useEffect } from 'react'
import { Send, Bot, Zap } from 'lucide-react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { aiApi } from '../../lib/api'

const QUICK_PROMPTS = [
  'Am I overspending?',
  'Top spending category?',
  'How to save more?',
  'Budget advice',
]

export default function AiPanel() {
  const [messages, setMessages] = useState([
    { role: 'assistant', content: "Hi! Ask me anything about your finances — spending patterns, savings goals, or budget advice." }
  ])
  const [input, setInput] = useState('')
  const bottomRef = useRef(null)

  const { data: nudges } = useQuery({
    queryKey: ['nudges'],
    queryFn: () => aiApi.nudges().then(r => r.data),
    staleTime: 300000,
  })

  const { data: quota } = useQuery({
    queryKey: ['ai-quota'],
    queryFn: () => aiApi.quota().then(r => r.data),
    staleTime: 60000,
  })

  const chatMutation = useMutation({
    mutationFn: (msg) => aiApi.chat(msg).then(r => r.data),
    onSuccess: (data) => {
      setMessages(prev => [...prev, { role: 'assistant', content: data.message, data: data.structuredData }])
    },
    onError: () => {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Sorry, I had trouble connecting. Please try again.' }])
    }
  })

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const send = (msg) => {
    const text = msg || input.trim()
    if (!text) return
    setMessages(prev => [...prev, { role: 'user', content: text }])
    setInput('')
    chatMutation.mutate(text)
  }

  const nudgeTypeColor = { warning: '#e09040', tip: '#4f8ef7', milestone: '#4caf7d' }

  return (
    <aside className="w-64 flex-shrink-0 flex flex-col h-full" style={{ background: '#0a0d12', borderLeft: '1px solid #1e2430' }}>
      {/* Header */}
      <div className="px-4 py-4 border-b" style={{ borderColor: '#1e2430' }}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-full flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #4f8ef7, #c46fd4)' }}>
              <Bot size={12} color="white" />
            </div>
            <span className="text-sm font-semibold" style={{ color: '#e8eaf0' }}>AI Coach</span>
          </div>
          {quota && (
            <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: '#1e2430', color: '#8b92a5' }}>
              {quota.remaining}/{quota.total}
            </span>
          )}
        </div>
      </div>

      {/* Nudges */}
      {nudges && nudges.length > 0 && (
        <div className="px-3 py-3 border-b space-y-2" style={{ borderColor: '#1e2430' }}>
          <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: '#444d5e' }}>
            <Zap size={10} className="inline mr-1" />Nudges
          </p>
          {nudges.slice(0, 2).map((n, i) => (
            <div key={i} className="p-2 rounded-lg" style={{ background: '#131920', border: '1px solid #1e2430' }}>
              <p className="text-xs font-medium mb-0.5" style={{ color: nudgeTypeColor[n.type] || '#4f8ef7' }}>{n.title}</p>
              <p className="text-xs leading-relaxed" style={{ color: '#8b92a5' }}>{n.message}</p>
            </div>
          ))}
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-3">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className="max-w-[90%] rounded-xl px-3 py-2 text-xs leading-relaxed"
              style={m.role === 'user'
                ? { background: '#4f8ef7', color: 'white' }
                : { background: '#131920', color: '#e8eaf0', border: '1px solid #1e2430' }
              }
            >
              {m.content}
              {m.data && typeof m.data === 'object' && !Array.isArray(m.data) && (
                <div className="mt-2 pt-2" style={{ borderTop: '1px solid #1e2430' }}>
                  {Object.entries(m.data).map(([key, val]) => (
                    <div key={key} className="flex justify-between gap-2 text-xs py-0.5">
                      <span style={{ color: '#8b92a5' }}>{key}</span>
                      <span style={{ color: '#4caf7d', fontWeight: 600 }}>{String(val)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
        {chatMutation.isPending && (
          <div className="flex justify-start">
            <div className="px-3 py-2 rounded-xl text-xs" style={{ background: '#131920', border: '1px solid #1e2430', color: '#8b92a5' }}>
              <span className="animate-pulse">Thinking...</span>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Quick prompts */}
      <div className="px-3 py-2 border-t" style={{ borderColor: '#1e2430' }}>
        <div className="flex flex-wrap gap-1 mb-2">
          {QUICK_PROMPTS.map((p, i) => (
            <button key={i} onClick={() => send(p)}
              className="text-xs px-2 py-1 rounded-full hover:opacity-80 transition-opacity"
              style={{ background: '#1e2430', color: '#8b92a5' }}>
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* Input */}
      <div className="px-3 pb-4">
        <div className="flex gap-2 items-center p-2 rounded-xl" style={{ background: '#131920', border: '1px solid #1e2430' }}>
          <input
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && send()}
            placeholder="Ask your AI coach..."
            className="flex-1 bg-transparent text-xs outline-none"
            style={{ color: '#e8eaf0', border: 'none', padding: '4px 0' }}
          />
          <button
            onClick={() => send()}
            disabled={!input.trim() || chatMutation.isPending}
            className="w-6 h-6 rounded-lg flex items-center justify-center disabled:opacity-40"
            style={{ background: '#4f8ef7' }}
          >
            <Send size={11} color="white" />
          </button>
        </div>
      </div>
    </aside>
  )
}
