import { useState, useRef, useEffect } from 'react'
import { queryDocument } from '../api'
import { Send, BookOpen } from 'lucide-react'
import ReactMarkdown from 'react-markdown'

function SourceCard({ source, index }) {
  const [open, setOpen] = useState(false)
  return (
    <div
      style={{
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius)',
        overflow: 'hidden',
        fontSize: 13,
      }}
    >
      <button
        onClick={() => setOpen(o => !o)}
        style={{
          width: '100%', textAlign: 'left', background: 'var(--paper-dark)',
          border: 'none', padding: '8px 12px', cursor: 'pointer',
          display: 'flex', alignItems: 'center', gap: 8,
          fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--muted)',
        }}
      >
        <BookOpen size={12} />
        Page {source.page} · Source {index + 1}
        <span style={{ marginLeft: 'auto' }}>{open ? '▲' : '▼'}</span>
      </button>
      {open && (
        <p style={{
          padding: '10px 12px', margin: 0,
          fontSize: 12, color: 'var(--muted)',
          lineHeight: 1.7, fontStyle: 'italic',
          borderTop: '1px solid var(--border)',
        }}>
          "{source.snippet}"
        </p>
      )}
    </div>
  )
}

function Message({ msg }) {
  const isUser = msg.role === 'user'
  return (
    <div
      className="fade-up"
      style={{
        display: 'flex',
        justifyContent: isUser ? 'flex-end' : 'flex-start',
        gap: 10,
        alignItems: 'flex-start',
      }}
    >
      {!isUser && (
        <div style={{
          width: 28, height: 28, borderRadius: '50%',
          background: 'var(--ink)', color: 'var(--paper)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 11, fontFamily: 'var(--font-mono)', flexShrink: 0, marginTop: 2,
        }}>
          DC
        </div>
      )}
      <div style={{ maxWidth: '78%' }}>
        <div style={{
          background: isUser ? 'var(--ink)' : 'var(--panel)',
          color: isUser ? 'var(--paper)' : 'var(--ink)',
          border: isUser ? 'none' : '1px solid var(--border)',
          borderRadius: isUser ? '14px 14px 4px 14px' : '4px 14px 14px 14px',
          padding: '12px 16px',
          fontSize: 14, lineHeight: 1.7,
          boxShadow: 'var(--shadow-sm)',
        }}>
          {isUser ? (
            <p style={{ margin: 0 }}>{msg.content}</p>
          ) : (
            <div className="prose">
              <ReactMarkdown>{msg.content}</ReactMarkdown>
            </div>
          )}
        </div>

        {msg.sources && msg.sources.length > 0 && (
          <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <p style={{ fontSize: 11, color: 'var(--muted)', fontFamily: 'var(--font-mono)', marginBottom: 2 }}>
              CITED SOURCES ({msg.sources.length})
            </p>
            {msg.sources.map((s, i) => (
              <SourceCard key={i} source={s} index={i} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function ThinkingIndicator() {
  return (
    <div className="fade-in" style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
      <div style={{
        width: 28, height: 28, borderRadius: '50%',
        background: 'var(--ink)', color: 'var(--paper)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 11, fontFamily: 'var(--font-mono)', flexShrink: 0,
      }}>
        DC
      </div>
      <div style={{ display: 'flex', gap: 5, padding: '12px 16px', background: 'var(--panel)', border: '1px solid var(--border)', borderRadius: '4px 14px 14px 14px' }}>
        {[0, 1, 2].map(i => (
          <div key={i} style={{
            width: 7, height: 7, borderRadius: '50%',
            background: 'var(--muted)',
            animation: `pulse-dot 1.2s ease-in-out ${i * 0.2}s infinite`,
          }} />
        ))}
      </div>
    </div>
  )
}

export default function ChatPanel({ doc }) {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef()
  const inputRef = useRef()

  useEffect(() => {
    setMessages([])
    setInput('')
  }, [doc?.doc_id])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  async function send() {
    const q = input.trim()
    if (!q || loading) return

    setMessages(m => [...m, { role: 'user', content: q }])
    setInput('')
    setLoading(true)

    try {
      const result = await queryDocument(q, doc.doc_id)
      setMessages(m => [...m, {
        role: 'assistant',
        content: result.answer,
        sources: result.sources,
      }])
    } catch (e) {
      setMessages(m => [...m, {
        role: 'assistant',
        content: `⚠ Error: ${e.message}`,
        sources: [],
      }])
    } finally {
      setLoading(false)
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }

  const suggestions = [
    'Summarize this document',
    'What are the key findings?',
    'List the main topics covered',
  ]

  return (
    <div style={{
      display: 'flex', flexDirection: 'column',
      height: '100%', overflow: 'hidden',
    }}>
      {/* Header */}
      <div style={{
        padding: '16px 24px',
        borderBottom: '1px solid var(--border)',
        background: 'var(--panel)',
        backdropFilter: 'blur(8px)',
        flexShrink: 0,
      }}>
        <p style={{ fontSize: 12, color: 'var(--muted)', fontFamily: 'var(--font-mono)', marginBottom: 2 }}>
          ACTIVE DOCUMENT
        </p>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 400 }}>
          {doc.filename}
        </h2>
      </div>

      {/* Messages */}
      <div style={{
        flex: 1, overflowY: 'auto',
        padding: '24px',
        display: 'flex', flexDirection: 'column', gap: 20,
      }}>
        {messages.length === 0 && (
          <div className="fade-in" style={{ textAlign: 'center', paddingTop: 40 }}>
            <p style={{ fontFamily: 'var(--font-display)', fontSize: 22, color: 'var(--muted)', fontStyle: 'italic', marginBottom: 24 }}>
              What would you like to know?
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
              {suggestions.map(s => (
                <button
                  key={s}
                  onClick={() => { setInput(s); inputRef.current?.focus() }}
                  style={{
                    background: 'var(--paper-dark)', border: '1px solid var(--border)',
                    borderRadius: 20, padding: '8px 16px',
                    fontSize: 13, cursor: 'pointer', color: 'var(--ink)',
                    fontFamily: 'var(--font-body)',
                    transition: 'all 0.15s',
                  }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.color = 'var(--accent)' }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--ink)' }}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, i) => <Message key={i} msg={msg} />)}
        {loading && <ThinkingIndicator />}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div style={{
        padding: '16px 24px',
        borderTop: '1px solid var(--border)',
        background: 'var(--panel)',
        backdropFilter: 'blur(8px)',
        flexShrink: 0,
      }}>
        <div style={{
          display: 'flex', gap: 10, alignItems: 'flex-end',
          border: '1.5px solid var(--border-strong)',
          borderRadius: 'var(--radius-lg)',
          padding: '10px 12px 10px 16px',
          background: 'white',
          boxShadow: 'var(--shadow-sm)',
          transition: 'border-color 0.2s',
        }}
          onFocusCapture={e => e.currentTarget.style.borderColor = 'var(--accent)'}
          onBlurCapture={e => e.currentTarget.style.borderColor = 'var(--border-strong)'}
        >
          <textarea
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }}
            placeholder="Ask anything about this document…"
            rows={1}
            style={{
              flex: 1, border: 'none', outline: 'none', resize: 'none',
              fontFamily: 'var(--font-body)', fontSize: 14,
              background: 'transparent', color: 'var(--ink)',
              lineHeight: 1.6, maxHeight: 120, overflowY: 'auto',
            }}
          />
          <button
            onClick={send}
            disabled={!input.trim() || loading}
            style={{
              background: input.trim() && !loading ? 'var(--accent)' : 'var(--border)',
              border: 'none', borderRadius: 8,
              width: 36, height: 36, cursor: input.trim() && !loading ? 'pointer' : 'not-allowed',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: 'white', flexShrink: 0,
              transition: 'background 0.2s',
            }}
          >
            <Send size={15} />
          </button>
        </div>
        <p style={{ fontSize: 11, color: 'var(--muted)', marginTop: 6, textAlign: 'center', fontFamily: 'var(--font-mono)' }}>
          Enter to send · Shift+Enter for new line
        </p>
      </div>
    </div>
  )
}
