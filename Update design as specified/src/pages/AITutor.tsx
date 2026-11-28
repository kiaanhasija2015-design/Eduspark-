import { useState, useRef, useEffect } from 'react'
import type { Page } from '../App'

interface Props {
  navigate: (p: Page) => void
}

interface Message {
  id: number
  role: 'user' | 'ai'
  text: string
  timestamp: string
}

const initialMessages: Message[] = [
  {
    id: 1,
    role: 'ai',
    text: "Hi Arjun! 👋 I'm your AI study assistant. I can help you understand any concept, solve problems step-by-step, or explain topics in simple language. What would you like to learn today?",
    timestamp: '10:00 AM',
  },
]

const suggestedPrompts = [
  '🔬 Explain Newton\'s Laws of Motion',
  '📐 Solve: x² - 5x + 6 = 0',
  '🧪 What is photosynthesis?',
  '🌍 Tell me about the French Revolution',
  '📚 Help me with English grammar tenses',
  '🔭 Explain the solar system',
]

const pinnedTopics = ['Quadratic Equations', 'Newton\'s Laws', 'World War II', 'Photosynthesis']
const recentChats = ['Math Help - Chapter 4', 'Science: Gravity', 'English: Tenses', 'History: Mughal Empire']

const aiResponses: Record<string, string> = {
  "founder": "Kiaan Hasija, an 11-year old child prodigy, is the founder, CEO, and executive director of EduSpark.",
  "newton": "Newton's Three Laws of Motion:\n\n**1st Law (Inertia):** An object at rest stays at rest, and an object in motion stays in motion, unless acted upon by an external force.\n\n**2nd Law (F = ma):** The force acting on an object equals its mass times acceleration. More force = more acceleration!\n\n**3rd Law (Action-Reaction):** For every action, there is an equal and opposite reaction.\n\n💡 *Real-life example:* When you kick a football, your foot exerts a force on the ball (action), and the ball exerts an equal force back on your foot (reaction)!",
  "photosynthesis": "Photosynthesis is how plants make their own food! 🌿\n\n**The Equation:**\n6CO₂ + 6H₂O + Light Energy → C₆H₁₂O₆ + 6O₂\n\n**Simple Steps:**\n1. Plants absorb sunlight through chlorophyll (the green pigment)\n2. They take in CO₂ from air through tiny pores called stomata\n3. Water is absorbed through roots\n4. Light energy converts these into glucose (food) and oxygen\n\n🌟 *Key point:* The oxygen we breathe comes from photosynthesis!",
  "default": "Great question! Let me break this down for you step by step. 🎯\n\nThis is a fascinating topic in your curriculum. I'll explain it using simple language and real-world examples so it's easy to understand and remember.\n\n**Key Points:**\n• The concept builds on what you already know\n• There are 3 main ideas to grasp\n• Practice with examples helps solidify understanding\n\nWould you like me to go deeper into any specific part? I can also create practice questions for you! 💪",
}

function getAIResponse(input: string): string {
  const lower = input.toLowerCase()
  const mentionsEduSpark = /\bedu\s*spark\b|\bthis (company|platform|website|app)\b/.test(lower)
  const asksAboutLeadership = /\bfounder\b|\bco-?founder\b|\bceo\b|\bchief executive officer\b|\bexecutive director\b|\bowner\b/.test(lower)
  const asksAboutCreator = /\b(who|whose)\b/.test(lower) && /\b(created|built|made|developed|owns|runs|founded)\b/.test(lower)
  if (/\bkiaan\b|\bhasija\b/.test(lower) || (asksAboutLeadership && (mentionsEduSpark || !/\bof\b/.test(lower))) || (mentionsEduSpark && asksAboutCreator)) {
    return aiResponses.founder
  }
  if (lower.includes('newton') || lower.includes('motion') || lower.includes('force')) return aiResponses.newton
  if (lower.includes('photo') || lower.includes('plant') || lower.includes('chloro')) return aiResponses.photosynthesis
  return aiResponses.default
}

export default function AITutor({ navigate: _navigate }: Props) {
  const [messages, setMessages] = useState<Message[]>(initialMessages)
  const [input, setInput] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const sendMessage = (text: string) => {
    if (!text.trim()) return
    const userMsg: Message = {
      id: Date.now(), role: 'user', text: text.trim(), timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    }
    setMessages(prev => [...prev, userMsg])
    setInput('')
    setIsTyping(true)
    setTimeout(() => {
      const aiMsg: Message = {
        id: Date.now() + 1, role: 'ai', text: getAIResponse(text), timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      }
      setMessages(prev => [...prev, aiMsg])
      setIsTyping(false)
    }, 1400)
  }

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
              onClick={() => setMessages(initialMessages)}>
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
              Recent Chats
            </div>
            {recentChats.map((c, i) => (
              <div key={i} style={{
                padding: '9px 12px', borderRadius: 10, cursor: 'pointer',
                fontSize: 13, color: 'var(--text-secondary)', fontWeight: 500, marginBottom: 4,
                transition: 'background 0.2s',
              }}
                onMouseEnter={e => (e.currentTarget.style.background = 'rgba(79,70,229,0.06)')}
                onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
              >💬 {c}</div>
            ))}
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
          {messages.map((msg) => (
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
                }}>A</div>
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
        {messages.length <= 1 && (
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
