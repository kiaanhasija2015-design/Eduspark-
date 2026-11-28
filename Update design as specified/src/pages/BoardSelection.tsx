import type { Page } from '../App'

interface Props {
  navigate: (p: Page) => void
  selectedClass: number
  onSelect: (b: string) => void
}

const boards = [
  {
    name: 'CBSE',
    full: 'Central Board of Secondary Education',
    color: 'var(--primary)',
    gradient: 'linear-gradient(135deg, var(--primary), var(--secondary))',
    emoji: '🇮🇳',
    students: '250K+',
    desc: 'The most popular board in India with a comprehensive national curriculum.',
  },
  {
    name: 'ICSE',
    full: 'Indian Certificate of Secondary Education',
    color: '#7C3AED',
    gradient: 'linear-gradient(135deg, #7C3AED, #8B5CF6)',
    emoji: '📚',
    students: '80K+',
    desc: 'Known for its detailed and analytical approach to secondary education.',
  },
  {
    name: 'IGCSE',
    full: 'International General Certificate of Secondary Education',
    color: '#2563EB',
    gradient: 'linear-gradient(135deg, #2563EB, #3B82F6)',
    emoji: '🌍',
    students: '40K+',
    desc: 'Cambridge-designed international curriculum recognized worldwide.',
  },
  {
    name: 'IB',
    full: 'International Baccalaureate',
    color: '#059669',
    gradient: 'linear-gradient(135deg, #059669, #10B981)',
    emoji: '🎓',
    students: '25K+',
    desc: 'Globally prestigious program promoting inquiry-based critical thinking.',
  },
  {
    name: 'CISCE',
    full: 'Council for the Indian School Certificate Examinations',
    color: '#D97706',
    gradient: 'linear-gradient(135deg, #D97706, #F59E0B)',
    emoji: '📜',
    students: '60K+',
    desc: 'Conducting ISC (Class 12) and ICSE (Class 10) examinations across India.',
  },
]

export default function BoardSelection({ navigate, selectedClass, onSelect }: Props) {
  // Classes 1-9: CBSE, ICSE, IGCSE | Class 10: CBSE, CISCE, IB
  const allowedBoardNames =
    selectedClass === 10
      ? ['CBSE', 'CISCE', 'IB']
      : ['CBSE', 'ICSE', 'IGCSE']

  const activeBoards = boards.filter((b) => allowedBoardNames.includes(b.name))

  return (
    <div className="page-shell page-shell--narrow" style={{ fontFamily: 'Poppins, sans-serif', maxWidth: 960 }}>
      <div style={{ textAlign: 'center', marginBottom: 56 }}>
        <button
          onClick={() => navigate('classes')}
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted-foreground)', fontSize: 14, fontFamily: 'Poppins, sans-serif', fontWeight: 500, marginBottom: 20 }}
        >
          ← Back to Classes
        </button>
        <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--primary)', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 12 }}>
          Step 2 of 2 · Class {selectedClass}
        </div>
        <h1 style={{ fontSize: 'clamp(28px, 4vw, 44px)', fontWeight: 800, color: 'var(--foreground)', letterSpacing: '-1px', marginBottom: 14 }}>
          Choose Your <span className="gradient-text">Board</span>
        </h1>
        <p style={{ color: 'var(--muted-foreground)', fontSize: 16, maxWidth: 440, margin: '0 auto' }}>
          Select the curriculum board to get perfectly aligned study material.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 20 }}>
        {activeBoards.map((b) => (
          <button
            key={b.name}
            onClick={() => onSelect(b.name)}
            className="card-hover"
            style={{
              background: 'var(--card)',
              border: '2px solid rgba(79,70,229,0.1)',
              borderRadius: 22,
              padding: '28px',
              textAlign: 'left',
              cursor: 'pointer',
              fontFamily: 'Poppins, sans-serif',
              transition: 'all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)',
            }}
            onMouseEnter={e => {
              e.currentTarget.style.borderColor = b.color
              e.currentTarget.style.boxShadow = `0 12px 40px ${b.color}25`
            }}
            onMouseLeave={e => {
              e.currentTarget.style.borderColor = 'rgba(79,70,229,0.1)'
              e.currentTarget.style.boxShadow = '0 4px 24px rgba(79,70,229,0.06)'
            }}
          >
            {/* Top row */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
              <div style={{
                width: 56, height: 56, borderRadius: 16,
                background: b.gradient,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 26, boxShadow: `0 6px 20px ${b.color}40`,
              }}>
                {b.emoji}
              </div>
              <div style={{
                background: `${b.color}12`, color: b.color,
                fontSize: 11, fontWeight: 700, padding: '4px 10px', borderRadius: 8,
              }}>
                {b.students} students
              </div>
            </div>
            <div style={{ fontSize: 22, fontWeight: 800, color: b.color, marginBottom: 4 }}>{b.name}</div>
            <div style={{ fontSize: 12, color: 'var(--muted-foreground)', fontWeight: 600, marginBottom: 10 }}>{b.full}</div>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6, margin: 0 }}>{b.desc}</p>
          </button>
        ))}
      </div>
    </div>
  )
}
