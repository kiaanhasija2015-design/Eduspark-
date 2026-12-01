import { useState, useRef, useEffect } from 'react'
import type { Page } from '../App'
import { ApiError } from '../api/client'
import {
  aiTutorService,
  type ChatMessageRecord,
  type ChatSessionSummary,
} from '../api/services'

interface Props {
  navigate: (p: Page) => void
  userName: string
}

interface Message {
  id: number
  role: 'user' | 'ai'
  text: string
  timestamp: string
}

function formatTime(value: string): string {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function toMessage(record: ChatMessageRecord): Message {
  return {
    id: record.id,
    role: record.role,
    text: record.content,
    timestamp: formatTime(record.timestamp),
  }
}

const suggestedPrompts = [
  '🔬 Explain Newton\'s Laws of Motion',
  '📐 Solve: x² - 5x + 6 = 0',
  '🧪 What is photosynthesis?',
  '🌍 Tell me about the French Revolution',
  '📚 Help me with English grammar tenses',
  '🔭 Explain the solar system',
]

const pinnedTopics = ['Quadratic Equations', 'Newton\'s Laws', 'World War II', 'Photosynthesis']

export default function AITutor({ navigate: _navigate, userName }: Props) {
  const firstName = userName.trim().split(/\s+/)[0] || 'there'
  const initial = firstName.charAt(0).toUpperCase() || 'E'
  const welcome = `Hi ${firstName}! 👋 I'm your AI study assistant. I can help you understand any concept, solve problems step-by-step, or explain topics in simple language. What would you like to learn today?`

  const [sessions, setSessions] = useState<ChatSessionSummary[]>([])
  const [activeSessionId, setActiveSessionId] = useState<number | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [loadingList, setLoadingList] = useState(true)
  const [loadingChat, setLoadingChat] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const activeSessionRef = useRef<number | null>(null)

  useEffect(() => {
    activeSessionRef.current = activeSessionId
  }, [activeSessionId])

  const refreshSessions = async () => {
    const list = await aiTutorService.listSessions()
    setSessions(list)
    return list
  }

  useEffect(() => {
    let cancelled = false
    setLoadingList(true)
    aiTutorService.listSessions()
      .then((list) => {
        if (!cancelled) setSessions(list)
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : 'Could not load your chats.')
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingList(false)
      })
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isTyping])

  const openSession = async (sessionId: number) => {
    if (isTyping || sessionId === activeSessionId) return
    setActiveSessionId(sessionId)
    setLoadingChat(true)
    setError(null)
    setInput('')
    try {
      const detail = await aiTutorService.getSession(sessionId)
      if (activeSessionRef.current !== sessionId) return
      setMessages(detail.messages.map(toMessage))
    } catch (err: unknown) {
      if (activeSessionRef.current !== sessionId) return
      setMessages([])
      setError(err instanceof ApiError ? err.message : 'Could not open that chat.')
    } finally {
      if (activeSessionRef.current === sessionId) setLoadingChat(false)
    }
  }

  const startNewChat = () => {
    if (isTyping) return
    setActiveSessionId(null)
    setMessages([])
    setInput('')
    setError(null)
  }

  const sendMessage = async (text: string) => {
    const trimmed = text.trim()
    if (!trimmed || isTyping) return
    const sessionAtSend = activeSessionId
    setInput('')
    setError(null)
    setIsTyping(true)
    setMessages((prev) => [
      ...prev,
      {
        id: -Date.now(),
        role: 'user',
        text: trimmed,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ])
    try {
      const result = await aiTutorService.sendMessage(trimmed, sessionAtSend)
      if (activeSessionRef.current !== sessionAtSend && activeSessionRef.current !== result.session_id) {
        await refreshSessions()
        return
      }
      setActiveSessionId(result.session_id)
      setMessages((prev) => {
        const withoutPending = prev.filter((msg) => msg.id > 0 || msg.text !== trimmed)
        const savedUser = toMessage(result.user_message)
        const savedAi = toMessage(result.ai_response)
        const hasUser = withoutPending.some((msg) => msg.id === savedUser.id)
        return hasUser ? [...withoutPending, savedAi] : [...withoutPending, savedUser, savedAi]
      })
      await refreshSessions()
    } catch (err: unknown) {
      setMessages((prev) => prev.filter((msg) => msg.id > 0 || msg.text !== trimmed))
      setInput(trimmed)
      setError(err instanceof ApiError ? err.message : 'Could not save this message. Try again.')
    } finally {
      setIsTyping(false)
    }
  }

  const shownMessages: Message[] = messages.length === 0 && !loadingChat
    ? [{ id: 0, role: 'ai', text: welcome, timestamp: '' }]
    : messages

  return (
    <div className="ai-tutor-layout" style={{ fontFamily: 'Poppins, sans-serif' }}>
      {/* Sidebar */}
      {sidebarOpen && (
        <div className="ai-tutor-sidebar" style={{
          width: 260, flexShrink: 0, background: 'var(--card)',
          borderRight: '1px solid rgba(79,70,229,0.1)',
          display: 'flex', flexDirection: 'column', overflow: 'hidden',
        }}>
          <div style={{ padding: '20px 16px', borderBottom: '1px solid rgba(79,70,229,0.08)' }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: 'var(--foreground)', margin: '0 0 14px' }}>SparkAI</h2>
            <button className="btn-primary" style={{ width: '100%', fontSize: 13, padding: '10px 16px' }}
              onClick={startNewChat}>
              + New Chat
            </button>
          </div>

          <div style={{ flex: 1, overflow: 'auto', padding: '16px' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-subtle)', letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 10 }}>
              📌 Pinned Topics
            </div>
            {pinnedTopics.map((t, i) => (
              <button key={i} onClick={() => sendMessage(`Explain ${t}`)} style={{
                display: 'block', width: '100%', background: 'rgba(79,70,229,0.05)',
                border: '1px solid rgba(79,70,229,0.1)', borderRadius: 10, padding: '8px 12px',
                fontFamily: 'Poppins, sans-serif', fontSize: 13, fontWeight: 500, color: 'var(--primary)',
                cursor: 'pointer', textAlign: 'left', marginBottom: 8,
              }}>{t}</button>
            ))}

            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-subtle)', letterSpacing: 1.5, textTransform: 'uppercase', margin: '20px 0 10px' }}>
              Your chats
            </div>
            {loadingList && (
              <div style={{ fontSize: 13, color: 'var(--text-subtle)', padding: '8px 12px' }}>Loading chats…</div>
            )}
            {!loadingList && sessions.length === 0 && (
              <div style={{ fontSize: 13, color: 'var(--text-subtle)', padding: '8px 12px', lineHeight: 1.5 }}>
                Chats you start are saved to this account.
              </div>
            )}
            {sessions.map((chat) => {
              const selected = chat.id === activeSessionId
              return (
                <button
                  key={chat.id}
                  type="button"
                  onClick={() => openSession(chat.id)}
                  style={{
                    display: 'block', width: '100%', textAlign: 'left',
                    padding: '9px 12px', borderRadius: 10, cursor: 'pointer',
                    fontSize: 13, color: selected ? 'var(--primary)' : 'var(--text-secondary)',
                    fontWeight: selected ? 700 : 500, marginBottom: 4,
                    background: selected ? 'rgba(79,70,229,0.1)' : 'transparent',
                    border: 'none', fontFamily: 'Poppins, sans-serif',
                  }}
                  onMouseEnter={e => { if (!selected) e.currentTarget.style.background = 'rgba(79,70,229,0.06)' }}
                  onMouseLeave={e => { if (!selected) e.currentTarget.style.background = 'transparent' }}
                >
                  💬 {chat.title}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Main chat area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {/* Chat header */}
        <div style={{
          padding: '14px 24px', background: 'var(--card)',
          borderBottom: '1px solid rgba(79,70,229,0.1)',
          display: 'flex', alignItems: 'center', gap: 14,
        }}>
          <button onClick={() => setSidebarOpen(!sidebarOpen)} style={{
            background: 'rgba(79,70,229,0.08)', border: 'none', borderRadius: 8,
            width: 34, height: 34, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="2">
              <line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>
            </svg>
          </button>
          <div style={{
            width: 36, height: 36, borderRadius: '50%',
            background: 'linear-gradient(135deg, var(--primary), #8B5CF6)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18,
          }}>🤖</div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--foreground)' }}>SparkAI</div>
            <div style={{ fontSize: 12, color: '#22C55E', fontWeight: 600 }}>● Online · Ready to help</div>
          </div>
        </div>

        {/* Messages */}
        <div style={{ flex: 1, overflow: 'auto', padding: '24px', display: 'flex', flexDirection: 'column', gap: 18 }}>
          {error && (
            <div style={{
              background: 'rgba(239,68,68,0.08)', color: '#B91C1C', borderRadius: 12,
              padding: '10px 14px', fontSize: 13, fontWeight: 600,
            }}>{error}</div>
          )}
          {loadingChat && (
            <div style={{ fontSize: 13, color: 'var(--text-subtle)' }}>Opening chat…</div>
          )}
          {shownMessages.map((msg) => (
            <div key={msg.id} style={{
              display: 'flex',
              justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start',
              gap: 12,
            }}>
              {msg.role === 'ai' && (
                <div style={{
                  width: 36, height: 36, borderRadius: '50%', flexShrink: 0,
                  background: 'linear-gradient(135deg, var(--primary), #8B5CF6)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18,
                }}>🤖</div>
              )}
              <div className="ai-tutor-bubble-wrap">
                <div style={{
                  background: msg.role === 'user' ? 'linear-gradient(135deg, var(--primary), var(--secondary))' : 'white',
                  color: msg.role === 'user' ? 'white' : 'var(--foreground)',
                  borderRadius: msg.role === 'user' ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                  padding: '14px 18px',
                  fontSize: 14, lineHeight: 1.7,
                  border: msg.role === 'ai' ? '1px solid rgba(79,70,229,0.1)' : 'none',
                  boxShadow: msg.role === 'ai' ? '0 4px 20px rgba(79,70,229,0.06)' : '0 4px 20px rgba(79,70,229,0.3)',
                  whiteSpace: 'pre-wrap',
                }}>
                  {msg.text.replace(/\*\*(.*?)\*\*/g, '$1')}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-subtle)', marginTop: 4, textAlign: msg.role === 'user' ? 'right' : 'left' }}>
                  {msg.timestamp}
                </div>
              </div>
              {msg.role === 'user' && (
                <div style={{
                  width: 36, height: 36, borderRadius: '50%', flexShrink: 0,
                  background: 'linear-gradient(135deg, var(--muted-foreground), var(--text-subtle))',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: 'white', fontWeight: 700, fontSize: 14,
                }}>{initial}</div>
              )}
            </div>
          ))}

          {isTyping && (
            <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end' }}>
              <div style={{
                width: 36, height: 36, borderRadius: '50%',
                background: 'linear-gradient(135deg, var(--primary), #8B5CF6)',
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, flexShrink: 0,
              }}>🤖</div>
              <div style={{
                background: 'var(--card)', border: '1px solid rgba(79,70,229,0.1)',
                borderRadius: '18px 18px 18px 4px', padding: '14px 18px',
                display: 'flex', gap: 5, alignItems: 'center',
              }}>
                {[0, 1, 2].map(i => (
                  <div key={i} style={{
                    width: 8, height: 8, borderRadius: '50%', background: 'var(--primary)',
                    animation: `typing 1.2s ${i * 0.2}s infinite`,
                  }} />
                ))}
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Suggested prompts */}
        {!loadingChat && messages.length === 0 && (
          <div style={{ padding: '0 24px 16px', display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {suggestedPrompts.map((p, i) => (
              <button key={i} onClick={() => sendMessage(p.replace(/^[^\s]+ /, ''))} style={{
                background: 'rgba(79,70,229,0.06)', border: '1px solid rgba(79,70,229,0.15)',
                borderRadius: 100, padding: '7px 14px', fontFamily: 'Poppins, sans-serif',
                fontSize: 12, fontWeight: 600, color: 'var(--primary)', cursor: 'pointer',
                transition: 'all 0.2s',
              }}
                onMouseEnter={e => (e.currentTarget.style.background = 'rgba(79,70,229,0.12)')}
                onMouseLeave={e => (e.currentTarget.style.background = 'rgba(79,70,229,0.06)')}
              >{p}</button>
            ))}
          </div>
        )}

        {/* Input area */}
        <div style={{
          padding: '16px 24px', background: 'var(--card)',
          borderTop: '1px solid rgba(79,70,229,0.1)',
        }}>
          <div style={{
            display: 'flex', gap: 12, alignItems: 'flex-end',
            background: 'var(--background)', borderRadius: 16, padding: '10px 14px',
            border: '1.5px solid rgba(79,70,229,0.15)',
            transition: 'border-color 0.2s',
          }}>
            {/* Attach buttons */}
            <div style={{ display: 'flex', gap: 6, paddingBottom: 2 }}>
              {['📎', '🖼️', '🎤'].map((icon, i) => (
                <button key={i} style={{
                  background: 'rgba(79,70,229,0.08)', border: 'none', borderRadius: 8,
                  width: 32, height: 32, cursor: 'pointer', fontSize: 15,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>{icon}</button>
              ))}
            </div>
            <textarea
              className="form-field"
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(input) } }}
              placeholder="Ask me anything... (Press Enter to send)"
              rows={1}
              style={{
                flex: 1, border: 'none', outline: 'none', resize: 'none',
                fontFamily: 'Poppins, sans-serif', fontSize: 14, color: 'var(--foreground)',
                background: 'transparent', lineHeight: 1.5, maxHeight: 120, overflowY: 'auto',
              }}
            />
            <button
              onClick={() => sendMessage(input)}
              disabled={!input.trim() || isTyping}
              style={{
                width: 38, height: 38, borderRadius: 10, flexShrink: 0,
                background: input.trim() ? 'linear-gradient(135deg, var(--primary), var(--secondary))' : 'rgba(79,70,229,0.15)',
                border: 'none', cursor: input.trim() ? 'pointer' : 'default',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                transition: 'all 0.2s',
              }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5">
                <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
              </svg>
            </button>
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-subtle)', marginTop: 8, textAlign: 'center' }}>
            AI responses are for educational purposes. Always verify with your teacher.
          </div>
        </div>
      </div>
    </div>
  )
}
