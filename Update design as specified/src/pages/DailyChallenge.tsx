import { useState, useEffect } from 'react'
import type { Page } from '../App'
import { quizService, DailyChallenge as IDailyChallenge, Question } from '../api/services'

interface Props {
  navigate: (p: Page) => void
}

const fallbackChallenge: IDailyChallenge = {
  id: 1,
  date: new Date().toISOString().split('T')[0],
  title: 'Daily Spark Challenge: Optics & Chemical Reactions',
  description: '5 high-yield questions to maintain your streak and earn +200 bonus XP!',
  xp_bonus: 200,
  time_limit_seconds: 300,
  question_count: 5,
  questions: [
    {
      id: 1,
      question_type: 'mcq',
      difficulty: 'easy',
      text: 'An object is placed at a distance of 0.25 m in front of a plane mirror. The distance between the object and its image will be:',
      options: ['0.25 m', '1.0 m', '0.5 m', '0.125 m'],
      correct_answer: '0.5 m',
      explanation: 'In a plane mirror, object distance = image distance. Total distance = 0.25 + 0.25 = 0.5 m.',
      xp_reward: 10,
    },
    {
      id: 2,
      question_type: 'mcq',
      difficulty: 'medium',
      text: 'A concave mirror produces 3 times magnified real image of an object placed at 10 cm in front of it. Where is the image formed?',
      options: ['-30 cm', '+30 cm', '-20 cm', '+20 cm'],
      correct_answer: '-30 cm',
      explanation: 'm = -v/u => -3 = -v/(-10) => v = -30 cm.',
      xp_reward: 15,
    },
    {
      id: 3,
      question_type: 'assertion_reason',
      difficulty: 'hard',
      text: 'Assertion (A): The center of curvature of a concave mirror lies in front of it.\nReason (R): The reflecting surface of a concave mirror is curved inwards.',
      options: [
        'Both A and R are true and R is the correct explanation of A',
        'Both A and R are true but R is not the correct explanation of A',
        'A is true but R is false',
        'A is false but R is true',
      ],
      correct_answer: 'Both A and R are true and R is the correct explanation of A',
      explanation: 'Because a concave mirror curves inward, its center of curvature lies in front of its reflective surface.',
      xp_reward: 20,
    },
    {
      id: 4,
      question_type: 'mcq',
      difficulty: 'easy',
      text: 'Which of the following is a decomposition reaction?',
      options: [
        '2H2 + O2 -> 2H2O',
        'CaCO3 -> CaO + CO2',
        'Zn + H2SO4 -> ZnSO4 + H2',
        'NaOH + HCl -> NaCl + H2O',
      ],
      correct_answer: 'CaCO3 -> CaO + CO2',
      explanation: 'Thermal decomposition of calcium carbonate produces calcium oxide and carbon dioxide gas.',
      xp_reward: 10,
    },
    {
      id: 5,
      question_type: 'numerical',
      difficulty: 'hard',
      text: 'A convex lens has a focal length of 20 cm. At what distance should an object be placed from the lens so that it forms a real image at 40 cm on the other side? (Enter distance in cm, e.g. 40)',
      options: [],
      correct_answer: '40',
      explanation: '1/f = 1/v - 1/u => 1/20 = 1/40 - 1/u => 1/u = 1/40 - 1/20 = -1/40 => u = -40 cm.',
      xp_reward: 25,
    },
  ],
}

export default function DailyChallenge({ navigate }: Props) {
  const [challenge, setChallenge] = useState<IDailyChallenge>(fallbackChallenge)
  const [started, setStarted] = useState(false)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, string>>({})
  const [showExplanation, setShowExplanation] = useState(false)
  const [timer, setTimer] = useState(300)
  const [finished, setFinished] = useState(false)
  const [score, setScore] = useState(0)
  const [totalXP, setTotalXP] = useState(0)

  useEffect(() => {
    quizService
      .getDailyChallenge()
      .then((data) => {
        if (data && data.questions && data.questions.length > 0) {
          setChallenge(data)
          setTimer(data.time_limit_seconds || 300)
        }
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (!started || finished) return
    const interval = setInterval(() => {
      setTimer((prev) => {
        if (prev <= 1) {
          clearInterval(interval)
          handleFinish()
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(interval)
  }, [started, finished])

  const handleStart = () => {
    setStarted(true)
    setCurrentIndex(0)
    setSelectedAnswers({})
    setShowExplanation(false)
    setFinished(false)
    setScore(0)
  }

  const handleSelectOption = (opt: string) => {
    const q = challenge.questions[currentIndex]
    if (selectedAnswers[q.id]) return

    const isCorrect = opt.trim().toLowerCase() === (q.correct_answer || '').trim().toLowerCase()
    setSelectedAnswers({ ...selectedAnswers, [q.id]: opt })
    setShowExplanation(true)

    if (isCorrect) {
      setScore((prev) => prev + 1)
      setTotalXP((prev) => prev + q.xp_reward)
    }
  }

  const handleNext = () => {
    if (currentIndex + 1 >= challenge.questions.length) {
      handleFinish()
    } else {
      setCurrentIndex((prev) => prev + 1)
      setShowExplanation(false)
    }
  }

  const handleFinish = () => {
    setFinished(true)
    // Bonus XP if at least 60%
    const bonus = score >= 3 ? challenge.xp_bonus : 50
    setTotalXP((prev) => prev + bonus)
  }

  const formatTimer = (s: number) => {
    const m = Math.floor(s / 60)
    const sec = s % 60
    return `${m}:${sec.toString().padStart(2, '0')}`
  }

  const currentQ: Question | undefined = challenge.questions[currentIndex]

  return (
    <div className="page-shell page-shell--narrow" style={{ fontFamily: 'Poppins, sans-serif', maxWidth: 860 }}>
      <button
        onClick={() => navigate('landing')}
        style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted-foreground)', fontSize: 14, fontWeight: 500, marginBottom: 20, padding: 0 }}
      >
        ← Back to Home
      </button>

      {!started ? (
        <div className="section-card card-hover" style={{ borderRadius: 26, padding: '48px 36px', textAlign: 'center', border: '1px solid rgba(79,70,229,0.15)' }}>
          <div style={{ fontSize: 64, marginBottom: 16 }}>⚡</div>
          <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--primary)', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 8 }}>
            Today&apos;s Challenge · {challenge.date}
          </div>
          <h1 style={{ fontSize: 'clamp(26px, 4vw, 38px)', fontWeight: 800, color: 'var(--foreground)', margin: '0 0 12px' }}>
            {challenge.title}
          </h1>
          <p style={{ color: 'var(--muted-foreground)', fontSize: 16, maxWidth: 520, margin: '0 auto 32px', lineHeight: 1.6 }}>
            {challenge.description}
          </p>

          <div style={{ display: 'flex', justifyContent: 'center', gap: 20, flexWrap: 'wrap', marginBottom: 40 }}>
            <div style={{ padding: '16px 24px', background: 'rgba(79,70,229,0.06)', borderRadius: 14, border: '1px solid rgba(79,70,229,0.1)' }}>
              <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--primary)' }}>{challenge.questions.length}</div>
              <div style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>High-Yield Questions</div>
            </div>
            <div style={{ padding: '16px 24px', background: 'rgba(245,158,11,0.06)', borderRadius: 14, border: '1px solid rgba(245,158,11,0.1)' }}>
              <div style={{ fontSize: 22, fontWeight: 800, color: '#F59E0B' }}>+{challenge.xp_bonus} XP</div>
              <div style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>Streak Bonus</div>
            </div>
            <div style={{ padding: '16px 24px', background: 'rgba(34,197,94,0.06)', borderRadius: 14, border: '1px solid rgba(34,197,94,0.1)' }}>
              <div style={{ fontSize: 22, fontWeight: 800, color: '#22C55E' }}>{Math.floor(challenge.time_limit_seconds / 60)} Mins</div>
              <div style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>Speed Limit</div>
            </div>
          </div>

          <button
            className="btn-primary"
            onClick={handleStart}
            style={{ fontSize: 16, padding: '14px 44px', borderRadius: 14 }}
          >
            Start Today&apos;s Challenge →
          </button>
        </div>
      ) : finished ? (
        /* Results View */
        <div className="section-card" style={{ borderRadius: 26, padding: '48px 36px', textAlign: 'center', border: '1px solid rgba(79,70,229,0.15)' }}>
          <div style={{ fontSize: 64, marginBottom: 16 }}>{score >= 3 ? '🏆' : '💪'}</div>
          <h2 style={{ fontSize: 32, fontWeight: 800, color: 'var(--foreground)', margin: '0 0 8px' }}>
            {score >= 3 ? 'Challenge Conquered!' : 'Good Effort!'}
          </h2>
          <p style={{ color: 'var(--muted-foreground)', fontSize: 16, margin: '0 0 28px' }}>
            You solved {score} out of {challenge.questions.length} questions correctly.
          </p>

          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 12, padding: '14px 28px', background: 'rgba(79,70,229,0.1)', borderRadius: 16, marginBottom: 36 }}>
            <span style={{ fontSize: 24 }}>⚡</span>
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--primary)' }}>+{totalXP} XP Earned</div>
              <div style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>Streak advanced to Day 8 🔥</div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', gap: 16 }}>
            <button className="btn-secondary" onClick={() => navigate('dashboard')}>
              Go to Dashboard
            </button>
            <button className="btn-primary" onClick={() => navigate('quiz')}>
              Practice More Questions →
            </button>
          </div>
        </div>
      ) : (
        /* Question Card */
        currentQ && (
          <div className="section-card" style={{ borderRadius: 22, padding: 32, border: '1px solid rgba(79,70,229,0.12)' }}>
            {/* Question Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <span style={{ fontSize: 12, fontWeight: 700, padding: '4px 10px', borderRadius: 8, background: 'rgba(79,70,229,0.1)', color: 'var(--primary)' }}>
                Question {currentIndex + 1} of {challenge.questions.length}
              </span>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 14px', borderRadius: 10, background: 'rgba(239,68,68,0.08)', color: '#EF4444', fontWeight: 700, fontSize: 14 }}>
                <span>⏱</span> {formatTimer(timer)}
              </div>
            </div>

            <h3 style={{ fontSize: 18, fontWeight: 700, color: 'var(--foreground)', lineHeight: 1.6, marginBottom: 24, whiteSpace: 'pre-line' }}>
              {currentQ.text}
            </h3>

            {/* Options */}
            {currentQ.options && currentQ.options.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 24 }}>
                {currentQ.options.map((opt, idx) => {
                  const userChosen = selectedAnswers[currentQ.id]
                  const isSelected = userChosen === opt
                  const isCorrect = (currentQ.correct_answer || '').trim().toLowerCase() === opt.trim().toLowerCase()

                  let borderCol = 'rgba(79,70,229,0.12)'
                  let bgCol = 'var(--card)'
                  if (showExplanation) {
                    if (isCorrect) {
                      borderCol = '#22C55E'
                      bgCol = 'rgba(34,197,94,0.08)'
                    } else if (isSelected) {
                      borderCol = '#EF4444'
                      bgCol = 'rgba(239,68,68,0.08)'
                    }
                  }

                  return (
                    <button
                      key={idx}
                      disabled={showExplanation}
                      onClick={() => handleSelectOption(opt)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 14,
                        padding: '14px 18px',
                        borderRadius: 12,
                        border: `1.5px solid ${borderCol}`,
                        background: bgCol,
                        cursor: showExplanation ? 'default' : 'pointer',
                        textAlign: 'left',
                        fontFamily: 'Poppins, sans-serif',
                        fontSize: 14,
                        fontWeight: 500,
                        color: 'var(--foreground)',
                      }}
                    >
                      <span
                        style={{
                          width: 28,
                          height: 28,
                          borderRadius: '50%',
                          background: 'rgba(79,70,229,0.06)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 700,
                          fontSize: 12,
                          flexShrink: 0,
                        }}
                      >
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span style={{ flex: 1 }}>{opt}</span>
                      {showExplanation && isCorrect && <span style={{ color: '#22C55E', fontWeight: 700 }}>✓ Correct</span>}
                      {showExplanation && isSelected && !isCorrect && <span style={{ color: '#EF4444', fontWeight: 700 }}>✗ Incorrect</span>}
                    </button>
                  )
                })}
              </div>
            ) : (
              <div style={{ marginBottom: 24 }}>
                <input
                  disabled={showExplanation}
                  placeholder="Enter numerical answer..."
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSelectOption((e.target as HTMLInputElement).value)
                  }}
                  style={{
                    width: '100%',
                    padding: '14px 18px',
                    borderRadius: 12,
                    border: '1.5px solid rgba(79,70,229,0.2)',
                    background: 'var(--background)',
                    color: 'var(--foreground)',
                    fontFamily: 'Poppins, sans-serif',
                    fontSize: 15,
                    outline: 'none',
                  }}
                />
              </div>
            )}

            {/* Explanation card */}
            {showExplanation && (
              <div style={{ padding: '16px 20px', borderRadius: 12, background: 'rgba(79,70,229,0.05)', border: '1px solid rgba(79,70,229,0.12)', marginBottom: 24 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--primary)', marginBottom: 4 }}>💡 Solution & Concept</div>
                <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: 0, lineHeight: 1.6 }}>
                  {currentQ.explanation}
                </p>
              </div>
            )}

            {/* Next Button */}
            {showExplanation && (
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button className="btn-primary" onClick={handleNext} style={{ padding: '10px 28px', fontSize: 14 }}>
                  {currentIndex + 1 < challenge.questions.length ? 'Next Question →' : 'View Results →'}
                </button>
              </div>
            )}
          </div>
        )
      )}
    </div>
  )
}
