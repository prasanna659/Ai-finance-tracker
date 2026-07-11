import { useState, useRef, useEffect } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { Send, Sparkles, Zap, Bot, TrendingUp, Sliders } from 'lucide-react'
import { aiApi } from '../lib/api'
import { formatINR, CATEGORIES } from '../lib/utils'
import PageHeader from '../components/ui/PageHeader'

const QUICK_PROMPTS = [
  { label: 'Spending summary', prompt: 'Give me a summary of my spending this month' },
  { label: 'Save ₹10K/mo', prompt: 'How can I save ₹10,000 per month?' },
  { label: 'Top categories', prompt: 'What are my highest spending categories?' },
  { label: 'Cancel subscriptions?', prompt: 'Which subscriptions should I cancel?' },
  { label: 'Emergency fund', prompt: 'How long would it take me to build a 3-month emergency fund?' },
  { label: 'Reduce dining 50%', prompt: 'What if I reduce my dining expenses by 50%? Show the 12-month impact.' },
]

function WhatIfPanel({ onAsk }) {
  const [form, setForm] = useState({ category: 'Restaurants', currentSpend: 8000, targetSpend: 4000, returnPercent: 12 })
  const saving = form.currentSpend - form.targetSpend
  const pct = form.currentSpend > 0 ? Math.round((saving / form.currentSpend) * 100) : 0

  function handleAsk() {
    const prompt = `What if I reduce my ${form.category} spending from ₹${form.currentSpend} to ₹${form.targetSpend} per month? ` +
      `Show the savings over 3, 6, and 12 months, and the investment impact at ${form.returnPercent}% annual return.`
    onAsk(prompt)
  }

  return (
    <div className="card p-4 mb-4">
      <p className="text-xs font-semibold uppercase tracking-wider mb-3 flex items-center gap-1.5" style={{ color: '#c46fd4' }}>
        <Sliders size={12} /> What-If Simulator
      </p>

      <div className="mb-3">
        <label className="block text-xs mb-1" style={{ color: '#8b92a5' }}>Category</label>
        <select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
          className="w-full text-xs py-1.5 px-2" style={{ background: '#0d1117', border: '1px solid #1e2430', color: '#e8eaf0', borderRadius: '6px' }}>
          {CATEGORIES.filter(c => c !== 'Income').map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      <div className="mb-3">
        <div className="flex justify-between mb-1">
          <label className="text-xs" style={{ color: '#8b92a5' }}>Current spend</label>
          <span className="text-xs font-semibold" style={{ color: '#e05a5a' }}>{formatINR(form.currentSpend)}</span>
        </div>
        <input type="range" min={0} max={50000} step={500} value={form.currentSpend}
          onChange={e => setForm(f => ({ ...f, currentSpend: Number(e.target.value) }))}
          className="w-full" style={{ accentColor: '#e05a5a' }} />
      </div>

      <div className="mb-3">
        <div className="flex justify-between mb-1">
          <label className="text-xs" style={{ color: '#8b92a5' }}>Target spend</label>
          <span className="text-xs font-semibold" style={{ color: '#4caf7d' }}>{formatINR(form.targetSpend)}</span>
        </div>
        <input type="range" min={0} max={form.currentSpend} step={500} value={form.targetSpend}
          onChange={e => setForm(f => ({ ...f, targetSpend: Number(e.target.value) }))}
          className="w-full" style={{ accentColor: '#4caf7d' }} />
      </div>

      <div className="mb-4">
        <div className="flex justify-between mb-1">
          <label className="text-xs" style={{ color: '#8b92a5' }}>Return %</label>
          <span className="text-xs font-semibold" style={{ color: '#4f8ef7' }}>{form.returnPercent}%</span>
        </div>
        <input type="range" min={4} max={24} step={1} value={form.returnPercent}
          onChange={e => setForm(f => ({ ...f, returnPercent: Number(e.target.value) }))}
          className="w-full" style={{ accentColor: '#4f8ef7' }} />
      </div>

      <div className="p-2.5 rounded-lg mb-3" style={{ background: '#0d1117' }}>
        <p className="text-xs" style={{ color: '#8b92a5' }}>Monthly saving</p>
        <p className="text-base font-bold" style={{ color: saving >= 0 ? '#4caf7d' : '#e05a5a' }}>
          {formatINR(saving)} <span className="text-xs font-normal">({pct}% less)</span>
        </p>
      </div>

      <button
        onClick={handleAsk}
        disabled={saving <= 0}
        className="w-full py-2 rounded-lg text-xs font-semibold disabled:opacity-40 flex items-center justify-center gap-1.5"
        style={{ background: 'linear-gradient(135deg, #4f8ef7, #c46fd4)', color: 'white' }}
      >
        <Sparkles size={11} /> Ask AI to Analyse
      </button>
    </div>
  )
}

export default function AiAssistantPage() {
  const [messages, setMessages] = useState([
    { role: 'assistant', content: "Hi! I'm your WealthMind AI Financial Coach. I can help with spending analysis, budget advice, what-if simulations, savings projections, and personalized financial tips. What would you like to explore?" }
  ])
  const [input, setInput] = useState('')
  const [activeTab, setActiveTab] = useState('chat')
  const bottomRef = useRef(null)

  const { data: quota } = useQuery({
    queryKey: ['ai-quota'],
    queryFn: () => aiApi.quota().then(r => r.data),
    staleTime: 60000,
  })

  const { data: nudges = [] } = useQuery({
    queryKey: ['nudges'],
    queryFn: () => aiApi.nudges().then(r => r.data),
    staleTime: 300000,
  })

  const chatMutation = useMutation({
    mutationFn: (msg) => aiApi.chat(msg).then(r => r.data),
    onSuccess: (data) => {
      setMessages(prev => [...prev, { role: 'assistant', content: data.message, structuredData: data.structuredData }])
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

  const nudgeColor = { warning: '#e09040', tip: '#4f8ef7', milestone: '#4caf7d' }

  return (
    <div className="p-6 h-full flex flex-col">
      <PageHeader
        title="AI Financial Coach"
        subtitle="Chat, analyse, simulate — all in one place"
        actions={
          quota && (
            <span className="text-xs px-2.5 py-1 rounded-full" style={{ background: '#1e2430', color: '#8b92a5' }}>
              {quota.remaining}/{quota.total} AI calls
            </span>
          )
        }
      />

      <div className="flex gap-6 flex-1 min-h-0">
        {/* Left: What-If + Nudges */}
        <div className="w-72 flex-shrink-0 overflow-y-auto">
          <WhatIfPanel onAsk={(prompt) => { setActiveTab('chat'); send(prompt) }} />

          {/* AI Nudges */}
          {nudges.length > 0 && (
            <div className="card p-4">
              <p className="text-xs font-semibold uppercase tracking-wider mb-3 flex items-center gap-1.5" style={{ color: '#444d5e' }}>
                <Zap size={11} /> Smart Nudges
              </p>
              <div className="space-y-2">
                {nudges.slice(0, 3).map((n, i) => (
                  <button
                    key={i}
                    onClick={() => send(n.message)}
                    className="w-full text-left p-2.5 rounded-lg hover:opacity-80 transition-opacity"
                    style={{ background: '#0d1117', border: '1px solid #1e2430' }}
                  >
                    <p className="text-xs font-medium mb-0.5" style={{ color: nudgeColor[n.type] || '#4f8ef7' }}>{n.title}</p>
                    <p className="text-xs leading-relaxed" style={{ color: '#8b92a5' }}>{n.message}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quick prompts */}
          <div className="card p-4 mt-4">
            <p className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: '#444d5e' }}>Quick Questions</p>
            <div className="space-y-1.5">
              {QUICK_PROMPTS.map((p, i) => (
                <button
                  key={i}
                  onClick={() => send(p.prompt)}
                  className="w-full text-left text-xs px-2.5 py-1.5 rounded-lg hover:opacity-80"
                  style={{ background: '#1e2430', color: '#8b92a5' }}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Chat */}
        <div className="flex-1 flex flex-col card overflow-hidden">
          {/* Chat header */}
          <div className="flex items-center gap-2 px-4 py-3 border-b" style={{ borderColor: '#1e2430' }}>
            <div className="w-7 h-7 rounded-full flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #4f8ef7, #c46fd4)' }}>
              <Bot size={14} color="white" />
            </div>
            <div>
              <p className="text-sm font-semibold" style={{ color: '#e8eaf0' }}>WealthMind AI Coach</p>
              <p className="text-xs" style={{ color: '#4caf7d' }}>● Online</p>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                {m.role === 'assistant' && (
                  <div className="w-6 h-6 rounded-full flex items-center justify-center mr-2 flex-shrink-0 mt-1"
                    style={{ background: 'linear-gradient(135deg, #4f8ef7, #c46fd4)' }}>
                    <Bot size={11} color="white" />
                  </div>
                )}
                <div
                  className="max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed"
                  style={m.role === 'user'
                    ? { background: '#4f8ef7', color: 'white', borderBottomRightRadius: '4px' }
                    : { background: '#131920', color: '#e8eaf0', border: '1px solid #1e2430', borderBottomLeftRadius: '4px' }
                  }
                >
                  <p style={{ whiteSpace: 'pre-wrap' }}>{m.content}</p>
                  {m.structuredData && typeof m.structuredData === 'object' && !Array.isArray(m.structuredData) && (
                    <div className="mt-2 pt-2" style={{ borderTop: '1px solid #1e2430' }}>
                      {Object.entries(m.structuredData).map(([key, val]) => (
                        <div key={key} className="flex justify-between gap-4 text-xs py-0.5">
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
                <div className="w-6 h-6 rounded-full flex items-center justify-center mr-2 flex-shrink-0"
                  style={{ background: 'linear-gradient(135deg, #4f8ef7, #c46fd4)' }}>
                  <Bot size={11} color="white" />
                </div>
                <div className="px-4 py-2.5 rounded-2xl text-sm" style={{ background: '#131920', border: '1px solid #1e2430' }}>
                  <span className="animate-pulse" style={{ color: '#8b92a5' }}>Thinking...</span>
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <div className="px-4 py-3 border-t" style={{ borderColor: '#1e2430' }}>
            <div className="flex gap-2 items-end p-3 rounded-xl" style={{ background: '#0d1117', border: '1px solid #1e2430' }}>
              <textarea
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }}
                placeholder="Ask anything about your finances... (Enter to send)"
                rows={1}
                className="flex-1 bg-transparent text-sm outline-none resize-none"
                style={{ color: '#e8eaf0', border: 'none', lineHeight: '1.5' }}
              />
              <button
                onClick={() => send()}
                disabled={!input.trim() || chatMutation.isPending}
                className="w-8 h-8 rounded-xl flex items-center justify-center disabled:opacity-40 flex-shrink-0"
                style={{ background: 'linear-gradient(135deg, #4f8ef7, #c46fd4)' }}
              >
                <Send size={13} color="white" />
              </button>
            </div>
            <p className="text-xs mt-1.5 text-center" style={{ color: '#444d5e' }}>
              Shift+Enter for new line · {quota?.remaining ?? '?'} AI calls remaining today
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
