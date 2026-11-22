import { useState, useEffect } from 'react'
import type { Page } from '../App'

interface Props {
  navigate: (p: Page) => void
}

interface Question {
  id: number
  text: string
  options: string[]
  correct: number
  explanation: string
  subject: string
}

const questions: Question[] = [
  {
    id: 1, subject: 'Physics',
    text: "According to Newton's Second Law of Motion, if the net force on an object is doubled while its mass stays the same, what happens to its acceleration?",
    options: ['Stays the same', 'Doubles', 'Halves', 'Quadruples'],
    correct: 1,
    explanation: "Newton's 2nd Law: F = ma. If F doubles and m stays constant, then a must double. So acceleration also doubles!",
  },
  {
    id: 2, subject: 'Mathematics',
    text: "What are the roots of the quadratic equation x² - 5x + 6 = 0?",
    options: ['x = 2 and x = 3', 'x = -2 and x = -3', 'x = 1 and x = 6', 'x = 2 and x = -3'],
    correct: 0,
    explanation: "Factoring: x² - 5x + 6 = (x-2)(x-3) = 0, so x = 2 or x = 3. Verify: 2+3=5 ✓, 2×3=6 ✓",
  },
  {
    id: 3, subject: 'Biology',
    text: "Which organelle is known as the 'powerhouse of the cell'?",
    options: ['Nucleus', 'Ribosome', 'Mitochondria', 'Chloroplast'],
    correct: 2,
    explanation: "Mitochondria produce ATP (energy) through cellular respiration, earning the nickname 'powerhouse of the cell'.",
  },
  {
    id: 4, subject: 'History',
    text: "The Battle of Plassey (1757) was fought between the British East India Company and?",
    options: ['Maratha Empire', 'Nawab of Bengal', 'Mughal Emperor', 'Kingdom of Mysore'],
    correct: 1,
    explanation: "The Battle of Plassey was fought between the British EIC (led by Robert Clive) and Siraj ud-Daulah, the Nawab of Bengal.",
  },
  {
    id: 5, subject: 'Chemistry',
    text: "What is the chemical formula for water?",
    options: ['HO₂', 'H₂O₂', 'H₂O', 'H₃O'],
    correct: 2,
    explanation: "Water (H₂O) consists of 2 hydrogen atoms covalently bonded to 1 oxygen atom. It's the most essential compound for life!",
  },
]

const TIMER_SECONDS = 30

export default function Quiz({ navigate }: Props) {
  const [started, setStarted] = useState(false)
  const [current, setCurrent] = useState(0)
  const [selected, setSelected] = useState<number | null>(null)
  const [showExplanation, setShowExplanation] = useState(false)
  const [score, setScore] = useState(0)
  const [finished, setFinished] = useState(false)
  const [timer, setTimer] = useState(TIMER_SECONDS)
  const [showConfetti, setShowConfetti] = useState(false)
  const [answers, setAnswers] = useState<(number | null)[]>(Array(questions.length).fill(null))


  useEffect(() => {
    if (!started || selected !== null || finished) return
    if (timer <= 0) { handleSelect(-1); return }
    const t = setTimeout(() => setTimer(prev => prev - 1), 1000)
    return () => clearTimeout(t)
  }, [timer, started, selected, finished])

  const handleSelect = (idx: number) => {
    if (selected !== null) return
    setSelected(idx)
    setShowExplanation(true)
    const newAnswers = [...answers]
    newAnswers[current] = idx
    setAnswers(newAnswers)
    if (idx === questions[current].correct) setScore(prev => prev + 1)
  }

  const handleNext = () => {
    if (current + 1 >= questions.length) {
      setFinished(true)
      if (score + (selected === questions[current].correct ? 1 : 0) >= 3) {
        setShowConfetti(true)
        setTimeout(() => setShowConfetti(false), 3000)
      }
    } else {
      setCurrent(prev => prev + 1)
      setSelected(null)
      setShowExplanation(false)
      setTimer(TIMER_SECONDS)
    }
  }

  const q = questions[current]

  if (!started) {
    return (
      <div style={{ fontFamily: 'Poppins, sans-serif', padding: '48px 24px', maxWidth: 700, margin: '0 auto' }}>
        <button onClick={() => navigate('subjects')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted-foreground)', fontSize: 14, fontFamily: 'Poppins, sans-serif', fontWeight: 500, marginBottom: 32 }}>
          ← Back
        </button>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 72, marginBottom: 20 }}>🧠</div>
          <h1 style={{ fontSize: 36, fontWeight: 800, color: 'var(--foreground)', letterSpacing: '-0.5px', marginBottom: 12 }}>
            Knowledge <span className="gradient-text">Quiz</span>
          </h1>
          <p style={{ color: 'var(--muted-foreground)', fontSize: 16, marginBottom: 36, maxWidth: 420, margin: '0 auto 36px' }}>
            Test your knowledge across multiple subjects. {questions.length} questions · {TIMER_SECONDS}s each · Earn XP!
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 36, maxWidth: 420, margin: '0 auto 36px' }}>
            {[
              { icon: '📋', label: `${questions.length} Questions` },
              { icon: '⏱️', label: `${TIMER_SECONDS}s per Q` },
              { icon: '⚡', label: '50 XP Reward' },
            ].map((s, i) => (
              <div key={i} className="section-card" style={{ textAlign: 'center', padding: '16px 12px' }}>
                <div style={{ fontSize: 24, marginBottom: 6 }}>{s.icon}</div>
                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)' }}>{s.label}</div>
              </div>
            ))}
          </div>
          <button className="btn-primary" style={{ fontSize: 16, padding: '14px 48px' }} onClick={() => setStarted(true)}>
            Start Quiz →
          </button>
        </div>
      </div>
    )
  }

  if (finished) {
    const finalScore = answers.filter((a, i) => a === questions[i].correct).length
    const finalPct = Math.round((finalScore / questions.length) * 100)
    return (
      <div style={{ fontFamily: 'Poppins, sans-serif', padding: '48px 24px', maxWidth: 600, margin: '0 auto', textAlign: 'center', position: 'relative' }}>
        {showConfetti && (
          <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 999, overflow: 'hidden' }}>
            {Array.from({ length: 30 }).map((_, i) => (
              <div key={i} style={{
                position: 'absolute',
                left: `${Math.random() * 100}%`,
                top: '-10px',
                width: 10, height: 10,
                borderRadius: Math.random() > 0.5 ? '50%' : 2,
                background: ['var(--primary)', '#22C55E', '#F59E0B', '#EF4444', '#8B5CF6'][i % 5],
                animation: `confetti-fall ${1.5 + Math.random()}s ${Math.random() * 0.5}s ease-in forwards`,
              }} />
            ))}
          </div>
        )}
        <div style={{ fontSize: 80, marginBottom: 16 }}>
          {finalPct >= 80 ? '🏆' : finalPct >= 60 ? '🎯' : '💪'}
        </div>
        <h1 style={{ fontSize: 36, fontWeight: 800, color: 'var(--foreground)', letterSpacing: '-0.5px', marginBottom: 12 }}>
          {finalPct >= 80 ? 'Excellent!' : finalPct >= 60 ? 'Good Job!' : 'Keep Practicing!'}
        </h1>
        <div style={{ fontSize: 64, fontWeight: 800, color: 'var(--primary)', marginBottom: 8 }}>{finalPct}%</div>
        <p style={{ color: 'var(--muted-foreground)', fontSize: 16, marginBottom: 32 }}>
          You scored {finalScore} out of {questions.length} questions correctly.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 36 }}>
          {[
            { label: 'Correct', value: finalScore, color: '#22C55E' },
            { label: 'Wrong', value: questions.length - finalScore, color: '#EF4444' },
            { label: 'XP Earned', value: finalScore * 10, color: 'var(--primary)' },
          ].map((s, i) => (
            <div key={i} className="section-card" style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 28, fontWeight: 800, color: s.color }}>{s.value}</div>
              <div style={{ fontSize: 13, color: 'var(--muted-foreground)', fontWeight: 500 }}>{s.label}</div>
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 14, justifyContent: 'center', flexWrap: 'wrap' }}>
          <button className="btn-primary" onClick={() => { setCurrent(0); setSelected(null); setShowExplanation(false); setScore(0); setFinished(false); setAnswers(Array(questions.length).fill(null)); setTimer(TIMER_SECONDS) }}>
            Try Again
          </button>
          <button className="btn-secondary" onClick={() => navigate('dashboard')}>Back to Dashboard</button>
        </div>
      </div>
    )
  }

  return (
    <div style={{ fontFamily: 'Poppins, sans-serif', padding: '32px 24px', maxWidth: 760, margin: '0 auto' }}>
      {/* Progress header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--muted-foreground)' }}>
          Question {current + 1} of {questions.length}
        </div>
        {/* Timer */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: 8,
          background: timer <= 10 ? 'rgba(239,68,68,0.1)' : 'rgba(79,70,229,0.08)',
          border: `1px solid ${timer <= 10 ? 'rgba(239,68,68,0.3)' : 'rgba(79,70,229,0.2)'}`,
          borderRadius: 100, padding: '6px 16px',
        }}>
          <span style={{ fontSize: 15 }}>⏱️</span>
          <span style={{ fontSize: 16, fontWeight: 800, color: timer <= 10 ? '#EF4444' : 'var(--primary)', fontVariantNumeric: 'tabular-nums' }}>
            {String(timer).padStart(2, '0')}s
          </span>
        </div>
        <div style={{ fontSize: 14, fontWeight: 700, color: '#22C55E' }}>Score: {score}</div>
      </div>

      {/* Progress dots */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 28 }}>
        {questions.map((_, i) => (
          <div key={i} style={{
            flex: 1, height: 5, borderRadius: 100,
            background: i < current
              ? (answers[i] === questions[i].correct ? '#22C55E' : '#EF4444')
              : i === current ? 'var(--primary)' : 'var(--border)',
            transition: 'background 0.3s',
          }} />
        ))}
      </div>

      {/* Question card */}
      <div className="section-card" style={{ marginBottom: 20, padding: '28px 32px' }}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 16 }}>
          <span style={{
            background: 'rgba(79,70,229,0.1)', color: 'var(--primary)',
            fontSize: 12, fontWeight: 700, padding: '3px 10px', borderRadius: 8,
          }}>{q.subject}</span>
        </div>
        <h2 style={{ fontSize: 20, fontWeight: 700, color: 'var(--foreground)', lineHeight: 1.5, margin: 0 }}>
          {q.text}
        </h2>
      </div>

      {/* Options */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 20 }}>
        {q.options.map((opt, idx) => {
          let bg = 'white', border = '1.5px solid rgba(79,70,229,0.15)', color = 'var(--foreground)'
          if (selected !== null) {
            if (idx === q.correct) { bg = 'rgba(34,197,94,0.08)'; border = '2px solid #22C55E'; color = '#166534' }
            else if (idx === selected && selected !== q.correct) { bg = 'rgba(239,68,68,0.08)'; border = '2px solid #EF4444'; color = '#991B1B' }
          }
          if (selected === null && idx === selected) { bg = 'rgba(79,70,229,0.08)'; border = '2px solid var(--primary)' }
          return (
            <button key={idx} onClick={() => handleSelect(idx)} style={{
              background: bg, border, color,
              borderRadius: 14, padding: '16px 20px', textAlign: 'left',
              fontFamily: 'Poppins, sans-serif', fontWeight: 600, fontSize: 15,
              cursor: selected !== null ? 'default' : 'pointer',
              display: 'flex', alignItems: 'center', gap: 14,
              transition: 'all 0.2s',
            }}
              onMouseEnter={e => { if (selected === null) e.currentTarget.style.background = 'rgba(79,70,229,0.06)' }}
              onMouseLeave={e => { if (selected === null) e.currentTarget.style.background = 'white' }}
            >
              <span style={{
                width: 30, height: 30, borderRadius: '50%', flexShrink: 0,
                background: selected !== null && idx === q.correct ? '#22C55E'
                  : selected !== null && idx === selected && selected !== q.correct ? '#EF4444'
                  : 'rgba(79,70,229,0.1)',
                color: selected !== null && (idx === q.correct || (idx === selected && selected !== q.correct)) ? 'white' : 'var(--primary)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontWeight: 700, fontSize: 13,
              }}>
                {selected !== null && idx === q.correct ? '✓'
                  : selected !== null && idx === selected && selected !== q.correct ? '✗'
                  : String.fromCharCode(65 + idx)}
              </span>
              {opt}
            </button>
          )
        })}
      </div>

      {/* Explanation */}
      {showExplanation && (
        <div style={{
          background: 'rgba(79,70,229,0.05)', border: '1px solid rgba(79,70,229,0.15)',
          borderRadius: 14, padding: '18px 20px', marginBottom: 20,
        }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--primary)', marginBottom: 8 }}>💡 Explanation</div>
          <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6, margin: 0 }}>{q.explanation}</p>
          <div style={{ marginTop: 10, fontSize: 14, fontWeight: 700, color: selected === q.correct ? '#22C55E' : '#EF4444' }}>
            {selected === q.correct ? '✅ Correct! +10 XP' : '❌ Incorrect. Review this topic.'}
          </div>
        </div>
      )}

      {/* Next button */}
      {showExplanation && (
        <button className="btn-primary" style={{ width: '100%', fontSize: 15, padding: '14px' }} onClick={handleNext}>
          {current + 1 >= questions.length ? 'See Results 🏆' : 'Next Question →'}
        </button>
      )}
    </div>
  )
}
