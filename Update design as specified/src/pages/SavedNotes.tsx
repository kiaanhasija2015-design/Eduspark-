import { useState, useEffect } from 'react'
import type { Page } from '../App'
import { contentService, type SavedNote } from '../api/services'
import { loadLocalNotes, saveLocalNotes, type StoredStudyNote } from '../utils/localNotes'
import { downloadNoteFile, NOTE_SAVE_OPTIONS, noteFileName, type NoteSaveFormat } from '../utils/noteFiles'

interface Props {
  navigate: (p: Page) => void
  userId: number
}

type NoteCard = SavedNote & {
  format?: NoteSaveFormat
  fileName?: string
}

const FORMAT_LABEL: Record<NoteSaveFormat, string> = {
  presentation: 'Presentation',
  excel: 'Excel document',
  word: 'Document',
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

function isStoredNote(note: NoteCard): note is StoredStudyNote {
  return note.format === 'presentation' || note.format === 'excel' || note.format === 'word'
}

export default function SavedNotes({ navigate, userId }: Props) {
  const [notes, setNotes] = useState<NoteCard[]>(defaultNotes)
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newContent, setNewContent] = useState('')
  const [saveAs, setSaveAs] = useState<NoteSaveFormat>('word')
  const [copiedId, setCopiedId] = useState<number | null>(null)
  const [saveError, setSaveError] = useState('')

  useEffect(() => {
    const local = loadLocalNotes(userId)
    setNotes(local.length > 0 ? local : defaultNotes)
    let cancelled = false
    contentService
      .getSavedNotes()
      .then((data) => {
        if (cancelled || !Array.isArray(data) || data.length === 0) return
        const stored = loadLocalNotes(userId)
        const remote = data.filter(
          (note) => !stored.some((item) => item.title === note.title && item.content === note.content),
        )
        const merged = [...stored, ...remote]
        if (merged.length > 0) setNotes(merged)
      })
      .catch(() => {
        // Local notes stay available when the server cannot be reached.
      })
    return () => { cancelled = true }
  }, [userId])

  const handleCreateNote = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newTitle.trim() || !newContent.trim()) return

    const title = newTitle.trim()
    const content = newContent.trim()
    const fileName = noteFileName(title, saveAs)
    const newNoteObj: StoredStudyNote = {
      id: Date.now(),
      title,
      content,
      is_ai_generated: false,
      updated_at: new Date().toISOString(),
      format: saveAs,
      fileName,
    }

    try {
      downloadNoteFile(saveAs, title, content, fileName)
      const stored = [newNoteObj, ...loadLocalNotes(userId).filter((note) => note.id !== newNoteObj.id)]
      saveLocalNotes(userId, stored)
      setNotes((current) => [
        newNoteObj,
        ...current.filter(
          (note) => !defaultNotes.some((sample) => sample.id === note.id && sample.title === note.title),
        ),
      ])
      setShowModal(false)
      setNewTitle('')
      setNewContent('')
      setSaveError('')
    } catch {
      setSaveError('Could not save this note on this device. Try again.')
      return
    }

    contentService.saveNote({ title, content }).catch(() => {
      // The file is already stored in this browser.
    })
  }

  const handleDelete = async (id: number) => {
    const stored = loadLocalNotes(userId).filter((note) => note.id !== id)
    if (stored.length !== loadLocalNotes(userId).length) {
      saveLocalNotes(userId, stored)
    }
    setNotes((current) => current.filter((note) => note.id !== id))
    try {
      await contentService.deleteNote(id)
    } catch {
      // The local copy is already removed.
    }
  }

  const handleDownload = (note: StoredStudyNote) => {
    downloadNoteFile(note.format, note.title, note.content, note.fileName)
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
    <div className="page-shell" style={{ fontFamily: 'Poppins, sans-serif', maxWidth: 1100 }}>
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
                    background: note.format ? 'rgba(79,70,229,0.12)' : note.is_ai_generated ? 'rgba(124,58,237,0.12)' : 'rgba(59,130,246,0.12)',
                    color: note.format ? 'var(--primary)' : note.is_ai_generated ? '#7C3AED' : '#2563EB',
                  }}
                >
                  {note.format ? FORMAT_LABEL[note.format] : note.is_ai_generated ? 'AI Generated' : 'Personal Note'}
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
              {isStoredNote(note) && (
                <button
                  onClick={() => handleDownload(note)}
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
                  Download
                </button>
              )}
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
              maxHeight: 'min(92vh, 860px)',
              overflow: 'auto',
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
                  className="form-field"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Snell's Law and Refraction Index"
                  required
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: 10,
                    border: '1px solid rgba(79,70,229,0.2)',
                    background: 'var(--card)',
                    color: 'var(--foreground)',
                    fontFamily: 'Poppins, sans-serif',
                    fontSize: 14,
                    outline: 'none',
                  }}
                />
              </div>
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--muted-foreground)', marginBottom: 6 }}>
                  Content / Formulas
                </label>
                <textarea
                  className="form-field"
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
                    background: 'var(--card)',
                    color: 'var(--foreground)',
                    fontFamily: 'Poppins, sans-serif',
                    fontSize: 14,
                    outline: 'none',
                    resize: 'vertical',
                  }}
                />
              </div>
              <div style={{ marginBottom: 20 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--muted-foreground)', marginBottom: 8 }}>
                  Save as
                </label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {NOTE_SAVE_OPTIONS.map((option) => {
                    const selected = saveAs === option.id
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => setSaveAs(option.id)}
                        style={{
                          textAlign: 'left',
                          borderRadius: 12,
                          padding: '10px 12px',
                          cursor: 'pointer',
                          fontFamily: 'Poppins, sans-serif',
                          border: selected ? '1.5px solid var(--primary)' : '1px solid rgba(79,70,229,0.16)',
                          background: selected ? 'rgba(79,70,229,0.08)' : 'var(--background)',
                        }}
                      >
                        <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--foreground)' }}>{option.name}</div>
                        <div style={{ fontSize: 12, color: 'var(--muted-foreground)', marginTop: 2 }}>{option.hint}</div>
                      </button>
                    )
                  })}
                </div>
                <p style={{ fontSize: 12, color: 'var(--text-subtle)', margin: '8px 0 0' }}>
                  Saved in this browser, and downloaded to your computer.
                </p>
                {saveError && (
                  <p style={{ fontSize: 12, color: '#B91C1C', margin: '8px 0 0' }}>{saveError}</p>
                )}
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
                  Save {FORMAT_LABEL[saveAs]}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
