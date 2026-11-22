import type { Page } from '../App'

interface Props {
  navigate: (p: Page) => void
  onSelect: (c: number) => void
}

const classInfo = [
  { num: 1, color: '#EF4444', bg: 'rgba(239,68,68,0.08)', emoji: '🌱', boards: 'CBSE · ICSE · IGCSE' },
  { num: 2, color: '#F59E0B', bg: 'rgba(245,158,11,0.08)', emoji: '🌿', boards: 'CBSE · ICSE · IGCSE' },
  { num: 3, color: '#22C55E', bg: 'rgba(34,197,94,0.08)', emoji: '🌳', boards: 'CBSE · ICSE · IGCSE' },
  { num: 4, color: '#06B6D4', bg: 'rgba(6,182,212,0.08)', emoji: '🚀', boards: 'CBSE · ICSE · IGCSE' },
  { num: 5, color: '#3B82F6', bg: 'rgba(59,130,246,0.08)', emoji: '⭐', boards: 'CBSE · ICSE · IGCSE · IB' },
  { num: 6, color: 'var(--primary)', bg: 'rgba(79,70,229,0.08)', emoji: '🔭', boards: 'CBSE · ICSE · IGCSE · IB' },
  { num: 7, color: '#7C3AED', bg: 'rgba(124,58,237,0.08)', emoji: '🧪', boards: 'CBSE · ICSE · IGCSE · IB · CISCE' },
  { num: 8, color: '#8B5CF6', bg: 'rgba(139,92,246,0.08)', emoji: '🧲', boards: 'CBSE · ICSE · IGCSE · IB · CISCE' },
  { num: 9, color: '#DB2777', bg: 'rgba(219,39,119,0.08)', emoji: '🏆', boards: 'CBSE · ICSE · IGCSE · IB · CISCE' },
  { num: 10, color: '#DC2626', bg: 'rgba(220,38,38,0.08)', emoji: '🎓', boards: 'CBSE · ICSE · IGCSE · IB · CISCE' },
]

export default function ClassSelection({ navigate, onSelect }: Props) {
  return (
    <div style={{ fontFamily: 'Poppins, sans-serif', padding: '48px 24px', maxWidth: 1100, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ textAlign: 'center', marginBottom: 56 }}>
        <button
          onClick={() => navigate('landing')}
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted-foreground)', fontSize: 14, fontFamily: 'Poppins, sans-serif', fontWeight: 500, marginBottom: 20 }}
        >
          ← Back to Home
        </button>
        <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--primary)', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 12 }}>
          Step 1 of 2
        </div>
        <h1 style={{ fontSize: 'clamp(28px, 4vw, 44px)', fontWeight: 800, color: 'var(--foreground)', letterSpacing: '-1px', marginBottom: 14 }}>
          Select Your <span className="gradient-text">Class</span>
        </h1>
        <p style={{ color: 'var(--muted-foreground)', fontSize: 16, maxWidth: 440, margin: '0 auto' }}>
          Choose your class to access personalized content, chapters, and AI tutoring.
        </p>
      </div>

      {/* Class grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 20 }}>
        {classInfo.map((c) => (
          <button
            key={c.num}
            onClick={() => onSelect(c.num)}
            className="card-hover"
            style={{
              background: 'var(--card)',
              border: `2px solid ${c.color}20`,
              borderRadius: 22,
              padding: '32px 20px',
              textAlign: 'center',
              cursor: 'pointer',
              boxShadow: '0 4px 24px rgba(79,70,229,0.06)',
              fontFamily: 'Poppins, sans-serif',
              transition: 'all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)',
            }}
            onMouseEnter={e => {
              const el = e.currentTarget
              el.style.borderColor = c.color
              el.style.background = c.bg
            }}
            onMouseLeave={e => {
              const el = e.currentTarget
              el.style.borderColor = `${c.color}20`
              el.style.background = 'white'
            }}
          >
            {/* Illustration area */}
            <div style={{
              width: 72, height: 72, borderRadius: '50%',
              background: c.bg, border: `2px solid ${c.color}30`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 32, margin: '0 auto 16px',
            }}>
              {c.emoji}
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: c.color, marginBottom: 4 }}>
              Class {c.num}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-subtle)', fontWeight: 500, lineHeight: 1.5 }}>
              {c.boards}
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}
