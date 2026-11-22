import { useState, useEffect } from 'react'
import type { Page } from '../App'
import { contentService, SavedNote } from '../api/services'

interface Props {
  navigate: (p: Page) => void
}

const defaultNotes: SavedNote[] = [
  {
    id: 1,
    title: 'Key formulas for Light (Mirror & Lens)',
    content:
      'Mirror Formula: 1/f = 1/v + 1/u, Magnification m = -v/u = h\'/h\nLens Formula: 1/f = 1/v - 1/u, Magnification m = v/u\nPower: P = 1/f (in meters), convex lens has positive power (+D), concave has negative (-D).',
    is_ai_generated: false,
    updated_at: '2025-02-20T10:30:00Z',
  },
  {
    id: 2,
    title: 'Newton\'s Three Laws Quick Reference',
    content:
      '1st Law: Law of Inertia (objects resist change in motion).\n2nd Law: F = dp/dt = ma (Force is rate of change of momentum).\n3rd Law: Action = -Reaction (forces always occur in matched pairs).',
    is_ai_generated: true,
    updated_at: '2025-02-19T14:15:00Z',
  },
  {
    id: 3,
    title: 'Chemical Reactions: Color Changes to Remember',
    content:
      '• Fe + CuSO4 (blue) -> FeSO4 (light green) + Cu (brown deposit)\n• Pb(NO3)2 + 2KI -> PbI2 (yellow ppt) + 2KNO3\n• Electrolysis of water: H2 : O2 volume ratio is 2 : 1',
    is_ai_generated: false,
    updated_at: '2025-02-18T09:00:00Z',
  },
]

export default function SavedNotes({ navigate }: Props) {
  const [notes, setNotes] = useState<SavedNote[]>(defaultNotes)
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newContent, setNewContent] = useState('')
  const [copiedId, setCopiedId] = useState<number | null>(null)

  useEffect(() => {
    contentService
      .getSavedNotes()
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          setNotes(data)
        }
      })
      .catch(() => {
        // Uses fallback notes
      })
  }, [])

  const handleCreateNote = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newTitle.trim() || !newContent.trim()) return

    const newNoteObj: SavedNote = {
      id: Date.now(),
      title: newTitle.trim(),
      content: newContent.trim(),
      is_ai_generated: false,
      updated_at: new Date().toISOString(),
    }

    setNotes([newNoteObj, ...notes])
    setShowModal(false)
    setNewTitle('')
    setNewContent('')

    try {
      await contentService.saveNote({
        title: newNoteObj.title,
        content: newNoteObj.content,
      })
    } catch {
      // offline persistence in state
    }
  }

  const handleDelete = async (id: number) => {
    setNotes(notes.filter((n) => n.id !== id))
    try {
      await contentService.deleteNote(id)
    } catch {
      // offline
    }
  }

  const handleCopy = (id: number, text: string) => {
    navigator.clipboard.writeText(text)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const filtered = notes.filter(
    (n) =>
      n.title.toLowerCase().includes(search.toLowerCase()) ||
      n.content.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div style={{ fontFamily: 'Poppins, sans-serif', padding: '40px 24px', maxWidth: 1100, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32, flexWrap: 'wrap', gap: 16 }}>
        <div>
          <button
            onClick={() => navigate('landing')}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted-foreground)', fontSize: 14, fontWeight: 500, marginBottom: 8, padding: 0 }}
          >
            ← Back to Home
          </button>
          <h1 style={{ fontSize: 'clamp(26px, 4vw, 36px)', fontWeight: 800, color: 'var(--foreground)', margin: 0 }}>
            Saved <span className="gradient-text">Study Notes</span>
          </h1>
          <p style={{ color: 'var(--muted-foreground)', fontSize: 14, margin: '4px 0 0' }}>
            Review key definitions, formulas, and AI summaries anytime.
          </p>
        </div>

        <button
          className="btn-primary"
          style={{ padding: '10px 20px', fontSize: 14, display: 'flex', alignItems: 'center', gap: 8 }}
          onClick={() => setShowModal(true)}
        >
          <span>✍️</span> New Note
        </button>
      </div>

      {/* Search Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: '12px 18px',
          background: 'var(--card)',
          borderRadius: 14,
          border: '1px solid rgba(79,70,229,0.1)',
          marginBottom: 28,
        }}
      >
        <span style={{ fontSize: 16 }}>🔍</span>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search through your saved notes and formulas..."
          style={{
            border: 'none',
            outline: 'none',
            background: 'transparent',
            color: 'var(--foreground)',
            fontFamily: 'Poppins, sans-serif',
            fontSize: 14,
            width: '100%',
          }}
        />
        {search && (
          <button
            onClick={() => setSearch('')}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted-foreground)' }}
          >
            ✕
          </button>
        )}
      </div>

      {/* Notes Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 20 }}>
        {filtered.map((note) => (
          <div
            key={note.id}
            className="section-card card-hover"
            style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              borderRadius: 18,
              padding: 24,
              border: '1px solid rgba(79,70,229,0.1)',
              background: 'var(--card)',
            }}
          >
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    padding: '3px 8px',
                    borderRadius: 6,
                    background: note.is_ai_generated ? 'rgba(124,58,237,0.12)' : 'rgba(59,130,246,0.12)',
                    color: note.is_ai_generated ? '#7C3AED' : '#2563EB',
                  }}
                >
                  {note.is_ai_generated ? '🤖 AI Generated' : '📌 Personal Note'}
                </span>
                <span style={{ fontSize: 11, color: 'var(--text-subtle)' }}>
                  {new Date(note.updated_at).toLocaleDateString()}
                </span>
              </div>

              <h3 style={{ fontSize: 17, fontWeight: 700, color: 'var(--foreground)', margin: '0 0 10px', lineHeight: 1.4 }}>
                {note.title}
              </h3>
              <p
                style={{
                  fontSize: 13,
                  color: 'var(--text-secondary)',
                  lineHeight: 1.7,
                  whiteSpace: 'pre-line',
                  margin: 0,
                }}
              >
                {note.content}
              </p>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                alignItems: 'center',
                gap: 10,
                marginTop: 20,
                paddingTop: 14,
                borderTop: '1px solid rgba(79,70,229,0.06)',
              }}
            >
              <button
                onClick={() => handleCopy(note.id, `${note.title}\n\n${note.content}`)}
                style={{
                  background: 'none',
                  border: '1px solid rgba(79,70,229,0.2)',
                  borderRadius: 8,
                  padding: '6px 12px',
                  fontSize: 12,
                  fontWeight: 600,
                  color: 'var(--primary)',
                  cursor: 'pointer',
                }}
              >
                {copiedId === note.id ? '✓ Copied' : '📋 Copy'}
              </button>
              <button
                onClick={() => handleDelete(note.id)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: 12,
                  fontWeight: 600,
                  color: '#EF4444',
                  cursor: 'pointer',
                  padding: '6px 8px',
                }}
              >
                🗑️ Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      {filtered.length === 0 && (
        <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--muted-foreground)' }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>📓</div>
          <div style={{ fontSize: 16, fontWeight: 600 }}>No notes found</div>
          <p style={{ fontSize: 13, marginTop: 4 }}>Click &quot;New Note&quot; to save formulas and revision points.</p>
        </div>
      )}

      {/* New Note Modal */}
      {showModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: 20,
          }}
        >
          <div
            style={{
              background: 'var(--card)',
              borderRadius: 22,
              padding: 32,
              maxWidth: 520,
              width: '100%',
              boxShadow: '0 20px 60px rgba(0,0,0,0.25)',
              border: '1px solid rgba(79,70,229,0.15)',
            }}
          >
            <h2 style={{ fontSize: 20, fontWeight: 800, color: 'var(--foreground)', margin: '0 0 16px' }}>
              Create New Note
            </h2>
            <form onSubmit={handleCreateNote}>
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--muted-foreground)', marginBottom: 6 }}>
                  Title
                </label>
                <input
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Snell's Law and Refraction Index"
                  required
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: 10,
                    border: '1px solid rgba(79,70,229,0.2)',
                    background: 'var(--background)',
                    color: 'var(--foreground)',
                    fontFamily: 'Poppins, sans-serif',
                    fontSize: 14,
                    outline: 'none',
                  }}
                />
              </div>
              <div style={{ marginBottom: 20 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--muted-foreground)', marginBottom: 6 }}>
                  Content / Formulas
                </label>
                <textarea
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  placeholder="Type or paste formulas, definitions, and chapter summaries..."
                  rows={5}
                  required
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: 10,
                    border: '1px solid rgba(79,70,229,0.2)',
                    background: 'var(--background)',
                    color: 'var(--foreground)',
                    fontFamily: 'Poppins, sans-serif',
                    fontSize: 14,
                    outline: 'none',
                    resize: 'vertical',
                  }}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  style={{
                    padding: '10px 18px',
                    borderRadius: 10,
                    border: '1px solid rgba(79,70,229,0.2)',
                    background: 'transparent',
                    color: 'var(--muted-foreground)',
                    fontWeight: 600,
                    fontSize: 13,
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary" style={{ padding: '10px 22px', fontSize: 13 }}>
                  Save Note
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
