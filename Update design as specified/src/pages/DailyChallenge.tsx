import { useState, useEffect, useRef, useCallback } from 'react'
import type { Page } from '../App'
import { ApiError } from '../api/client'
import {
  curriculumService,
  quizService,
  type AuthProfile,
  type ChallengeDifficulty,
  type DailyChallenge as IDailyChallenge,
  type Question,
} from '../api/services'

interface Props {
  navigate: (p: Page) => void
  profile: AuthProfile | null
  onProfileStatsUpdate?: (stats: Partial<AuthProfile>) => void
}

const TIME_LIMIT_SECONDS = 900
const QUESTION_COUNT = 5

const DIFFICULTY_OPTIONS: { value: ChallengeDifficulty; label: string; hint: string }[] = [
  { value: 'easy', label: 'Easy', hint: 'Core concepts and quick recall' },
  { value: 'medium', label: 'Medium', hint: 'Balanced exam-style practice' },
  { value: 'hard', label: 'Hard', hint: 'Tricky, application-based questions' },
]

const SUBJECT_SUGGESTIONS = [
  'Physics',
  'Chemistry',
  'Mathematics',
  'Biology',
  'English',
  'History',
  'Geography',
  'Economics',
  'Computer Science',
]

function formatTimer(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${minutes}:${seconds.toString().padStart(2, '0')}`
}

function answersMatch(userAnswer: string, correctAnswer?: string) {
  return userAnswer.trim().toLowerCase() === (correctAnswer || '').trim().toLowerCase()
}

function formatQuestionText(text: string) {
  return text
    .replace(/^\[[^\]]+\]\s*/, '')
    .replace(/[«»]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function scoreAnswers(questions: Question[], answers: Record<number, string>) {
  let correct = 0
  let xp = 0
  for (const question of questions) {
    const picked = answers[question.id]
    if (picked && answersMatch(picked, question.correct_answer)) {
      correct += 1
      xp += question.xp_reward
    }
  }
  return { correct, xp }
}

export default function DailyChallenge({ navigate, profile, onProfileStatsUpdate }: Props) {
  const [challenge, setChallenge] = useState<IDailyChallenge | null>(null)
  const [subjectOptions, setSubjectOptions] = useState<string[]>([])
  const [subjectsLoading, setSubjectsLoading] = useState(true)
  const [subject, setSubject] = useState('')
  const [difficulty, setDifficulty] = useState<ChallengeDifficulty>('medium')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [started, setStarted] = useState(false)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, string>>({})
  const [timer, setTimer] = useState(TIME_LIMIT_SECONDS)
  const [finished, setFinished] = useState(false)
  const [score, setScore] = useState(0)
  const [totalXP, setTotalXP] = useState(0)
  const [streakNote, setStreakNote] = useState('')
  const [claimingRewards, setClaimingRewards] = useState(false)
  const startedAtRef = useRef<number | null>(null)

  const answersRef = useRef(selectedAnswers)
  const challengeRef = useRef(challenge)

  useEffect(() => {
    answersRef.current = selectedAnswers
  }, [selectedAnswers])

  useEffect(() => {
    challengeRef.current = challenge
  }, [challenge])

  useEffect(() => {
    let cancelled = false
    setSubjectsLoading(true)
    curriculumService
      .getMyCurriculum()
      .then((data) => {
        if (cancelled) return
        const names = data.subjects.map((row) => row.name).filter(Boolean)
        const merged = Array.from(new Set([
          ...names,
          ...(profile?.study_subjects ?? []),
          profile?.favourite_subject ?? '',
        ].filter(Boolean)))
        const options = merged.length > 0 ? merged : SUBJECT_SUGGESTIONS
        setSubjectOptions(options)
        const preferred = profile?.favourite_subject || profile?.study_subjects?.[0] || ''
        setSubject((current) => {
          if (current && options.includes(current)) return current
          if (preferred && options.includes(preferred)) return preferred
          return options[0] ?? ''
        })
      })
      .catch(() => {
        if (cancelled) return
        const fallback = Array.from(new Set([
          ...(profile?.study_subjects ?? []),
          profile?.favourite_subject ?? '',
          ...SUBJECT_SUGGESTIONS,
        ].filter(Boolean)))
        const options = fallback.length > 0 ? fallback : SUBJECT_SUGGESTIONS
        setSubjectOptions(options)
        setSubject((current) => current || options[0] || '')
      })
      .finally(() => {
        if (!cancelled) setSubjectsLoading(false)
      })
    return () => { cancelled = true }
  }, [profile])

  const finishChallenge = useCallback(async (
    answers: Record<number, string>,
    activeChallenge: IDailyChallenge,
  ) => {
    const { correct, xp } = scoreAnswers(activeChallenge.questions, answers)
    const bonus = correct >= 3 ? activeChallenge.xp_bonus : 50
    setScore(correct)
    setTotalXP(xp + bonus)
    setFinished(true)
    setClaimingRewards(true)
    setStreakNote('')

    const elapsed = startedAtRef.current
      ? Math.max(0, Math.round((Date.now() - startedAtRef.current) / 1000))
      : TIME_LIMIT_SECONDS - timer

    try {
      const result = await quizService.completeDailyChallenge({
        answers: activeChallenge.questions.map((q) => ({
          question_id: q.id,
          user_answer: answers[q.id] || '',
        })),
        time_taken_seconds: elapsed,
      })
      if (result.stats) {
        onProfileStatsUpdate?.({
          xp_points: result.stats.xp_points,
          daily_streak: result.stats.daily_streak,
          longest_streak: result.stats.longest_streak,
          coins: result.stats.coins,
          total_questions_solved: result.stats.total_questions_solved,
        })
      }
      if (typeof result.xp_earned === 'number') {
        setTotalXP(result.xp_earned)
      }
      if (result.already_completed) {
        setStreakNote(result.message || 'Rewards were already counted for today.')
      } else {
        setStreakNote(`Streak: ${result.stats?.daily_streak ?? profile?.daily_streak ?? 0} days 🔥`)
      }
    } catch {
      setStreakNote('Could not sync XP to your profile. Try again from the dashboard.')
    } finally {
      setClaimingRewards(false)
    }
  }, [onProfileStatsUpdate, profile?.daily_streak, timer])

  useEffect(() => {
    if (!started || finished) return
    const interval = setInterval(() => {
      setTimer((prev) => {
        if (prev <= 1) {
          clearInterval(interval)
          const active = challengeRef.current
          if (active) {
            finishChallenge(answersRef.current, active)
          }
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(interval)
  }, [started, finished, finishChallenge])

  const handlePrepare = async () => {
    const trimmedSubject = subject.trim()
    if (!trimmedSubject) {
      setError('Choose a subject to study.')
      return
    }
    setLoading(true)
    setError('')
    try {
      const data = await quizService.generateDailyChallenge({
        subject: trimmedSubject,
        difficulty,
        use_ai: false,
      })
      if (!data.questions?.length) {
        throw new Error('No questions were returned. Try another subject.')
      }
      setChallenge({
        ...data,
        time_limit_seconds: data.time_limit_seconds || TIME_LIMIT_SECONDS,
        question_count: data.questions.length,
      })
      setTimer(data.time_limit_seconds || TIME_LIMIT_SECONDS)
      setStarted(true)
      startedAtRef.current = Date.now()
      setCurrentIndex(0)
      setSelectedAnswers({})
      setFinished(false)
      setScore(0)
      setTotalXP(0)
    } catch (err: unknown) {
      setError(err instanceof ApiError ? err.message : 'Could not generate your challenge. Try again.')
    } finally {
      setLoading(false)
    }
  }

  const saveAnswer = (questionId: number, value: string) => {
    const trimmed = value.trim()
    setSelectedAnswers((prev) => {
      if (!trimmed) {
        const next = { ...prev }
        delete next[questionId]
        return next
      }
      return { ...prev, [questionId]: trimmed }
    })
  }

  const handleSelectOption = (opt: string) => {
    if (!challenge) return
    saveAnswer(challenge.questions[currentIndex].id, opt)
  }

  const handlePrevious = () => {
    if (currentIndex > 0) setCurrentIndex((prev) => prev - 1)
  }

  const handleNext = () => {
    if (!challenge) return
    if (currentIndex + 1 >= challenge.questions.length) {
      finishChallenge(selectedAnswers, challenge)
      return
    }
    setCurrentIndex((prev) => prev + 1)
  }

  const handleSubmitExam = () => {
    if (!challenge) return
    finishChallenge(selectedAnswers, challenge)
  }

  const today = new Date().toISOString().split('T')[0]
  const currentQ = challenge?.questions[currentIndex]
  const difficultyLabel = DIFFICULTY_OPTIONS.find((item) => item.value === difficulty)?.label ?? 'Medium'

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
            Today&apos;s Challenge · {today}
          </div>
          <h1 style={{ fontSize: 'clamp(26px, 4vw, 38px)', fontWeight: 800, color: 'var(--foreground)', margin: '0 0 12px' }}>
            Build your daily challenge
          </h1>
          <p style={{ color: 'var(--muted-foreground)', fontSize: 16, maxWidth: 560, margin: '0 auto 28px', lineHeight: 1.6 }}>
            Pick a subject and examination level. We&apos;ll create 5 fresh questions for you with the local AI model.
          </p>

          <div style={{ maxWidth: 520, margin: '0 auto 28px', textAlign: 'left' }}>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--muted-foreground)', marginBottom: 6 }}>
              Subject you want to study
            </label>
            <select
              className="form-field"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              disabled={subjectsLoading || subjectOptions.length === 0}
              style={{
                width: '100%',
                padding: '12px 14px',
                borderRadius: 12,
                border: '1px solid rgba(79,70,229,0.2)',
                background: 'var(--card)',
                color: 'var(--foreground)',
                fontFamily: 'Poppins, sans-serif',
                fontSize: 14,
                outline: 'none',
                marginBottom: 8,
                cursor: 'pointer',
              }}
            >
              {subjectsLoading && <option value="">Loading your subjects…</option>}
              {!subjectsLoading && subjectOptions.length === 0 && (
                <option value="">No subjects found</option>
              )}
              {!subjectsLoading && subjectOptions.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
            <p style={{ fontSize: 12, color: 'var(--text-subtle)', margin: '0 0 18px' }}>
              {subjectOptions.length > 1
                ? `${subjectOptions.length} subjects from your Class ${profile?.class_number ?? ''} curriculum`
                : 'Subjects load from your curriculum and profile'}
            </p>

            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--muted-foreground)', marginBottom: 8 }}>
              Examination level
            </label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {DIFFICULTY_OPTIONS.map((option) => {
                const selected = difficulty === option.value
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setDifficulty(option.value)}
                    style={{
                      textAlign: 'left',
                      borderRadius: 12,
                      padding: '12px 14px',
                      cursor: 'pointer',
                      fontFamily: 'Poppins, sans-serif',
                      border: selected ? '1.5px solid var(--primary)' : '1px solid rgba(79,70,229,0.16)',
                      background: selected ? 'rgba(79,70,229,0.08)' : 'var(--background)',
                    }}
                  >
                    <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--foreground)' }}>{option.label}</div>
                    <div style={{ fontSize: 12, color: 'var(--muted-foreground)', marginTop: 2 }}>{option.hint}</div>
                  </button>
                )
              })}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', gap: 20, flexWrap: 'wrap', marginBottom: 28 }}>
            <div style={{ padding: '16px 24px', background: 'rgba(79,70,229,0.06)', borderRadius: 14, border: '1px solid rgba(79,70,229,0.1)' }}>
              <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--primary)' }}>{QUESTION_COUNT}</div>
              <div style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>AI Questions</div>
            </div>
            <div style={{ padding: '16px 24px', background: 'rgba(245,158,11,0.06)', borderRadius: 14, border: '1px solid rgba(245,158,11,0.1)' }}>
              <div style={{ fontSize: 22, fontWeight: 800, color: '#F59E0B' }}>+200 XP</div>
              <div style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>Streak Bonus</div>
            </div>
            <div style={{ padding: '16px 24px', background: 'rgba(34,197,94,0.06)', borderRadius: 14, border: '1px solid rgba(34,197,94,0.1)' }}>
              <div style={{ fontSize: 22, fontWeight: 800, color: '#22C55E' }}>15 Mins</div>
              <div style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>Time Limit</div>
            </div>
          </div>

          {error && (
            <div style={{
              maxWidth: 520,
              margin: '0 auto 16px',
              padding: '10px 14px',
              borderRadius: 12,
              background: 'rgba(239,68,68,0.08)',
              color: '#B91C1C',
              fontSize: 13,
              fontWeight: 600,
            }}>
              {error}
            </div>
          )}

          <button
            className="btn-primary"
            onClick={handlePrepare}
            disabled={loading || subjectsLoading || !subject}
            style={{ fontSize: 16, padding: '14px 44px', borderRadius: 14, opacity: loading ? 0.7 : 1 }}
          >
            {loading ? 'Preparing challenge…' : `Start ${difficultyLabel} Challenge →`}
          </button>
        </div>
      ) : finished && challenge ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="section-card" style={{ borderRadius: 26, padding: '48px 36px', textAlign: 'center', border: '1px solid rgba(79,70,229,0.15)' }}>
            <div style={{ fontSize: 64, marginBottom: 16 }}>{score >= 3 ? '🏆' : '💪'}</div>
            <h2 style={{ fontSize: 32, fontWeight: 800, color: 'var(--foreground)', margin: '0 0 8px' }}>
              {score >= 3 ? 'Challenge Conquered!' : 'Good Effort!'}
            </h2>
            <p style={{ color: 'var(--muted-foreground)', fontSize: 16, margin: '0 0 12px' }}>
              Score: {score} / {challenge.questions.length} · {challenge.subject || 'your chosen subject'} · {difficultyLabel}
            </p>
            <p style={{ color: 'var(--text-secondary)', fontSize: 14, margin: '0 0 28px' }}>
              {Math.round((score / challenge.questions.length) * 100)}% accuracy
            </p>

            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 12, padding: '14px 28px', background: 'rgba(79,70,229,0.1)', borderRadius: 16, marginBottom: 28 }}>
              <span style={{ fontSize: 24 }}>⚡</span>
              <div style={{ textAlign: 'left' }}>
                <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--primary)' }}>+{totalXP} XP Earned</div>
                <div style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>
                  {claimingRewards ? 'Saving to your profile…' : streakNote || 'Daily streak updated'}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', gap: 16, flexWrap: 'wrap' }}>
              <button className="btn-secondary" onClick={() => navigate('dashboard')}>
                Go to Dashboard
              </button>
              <button
                className="btn-primary"
                onClick={() => {
                  setStarted(false)
                  setFinished(false)
                  setChallenge(null)
                }}
              >
                Try another subject →
              </button>
            </div>
          </div>

          <div className="section-card" style={{ borderRadius: 22, padding: 28, border: '1px solid rgba(79,70,229,0.12)' }}>
            <h3 style={{ fontSize: 20, fontWeight: 800, color: 'var(--foreground)', margin: '0 0 18px' }}>
              Solutions
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {challenge.questions.map((question, index) => {
                const userAnswer = selectedAnswers[question.id] || 'Not answered'
                const correct = userAnswer !== 'Not answered' && answersMatch(userAnswer, question.correct_answer)
                return (
                  <div
                    key={question.id}
                    style={{
                      padding: '16px 18px',
                      borderRadius: 14,
                      border: `1px solid ${correct ? 'rgba(34,197,94,0.35)' : 'rgba(239,68,68,0.25)'}`,
                      background: correct ? 'rgba(34,197,94,0.06)' : 'rgba(239,68,68,0.05)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, marginBottom: 8, flexWrap: 'wrap' }}>
                      <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--primary)' }}>Question {index + 1}</span>
                      <span style={{ fontSize: 12, fontWeight: 700, color: correct ? '#16A34A' : '#DC2626' }}>
                        {correct ? 'Correct' : 'Incorrect'}
                      </span>
                    </div>
                    <p style={{ fontSize: 15, fontWeight: 600, color: 'var(--foreground)', margin: '0 0 10px', lineHeight: 1.6 }}>
                      {formatQuestionText(question.text)}
                    </p>
                    <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: '0 0 4px' }}>
                      Your answer: <strong>{userAnswer}</strong>
                    </p>
                    <p style={{ fontSize: 13, color: '#16A34A', margin: '0 0 8px' }}>
                      Correct answer: <strong>{question.correct_answer}</strong>
                    </p>
                    <p style={{ fontSize: 13, color: 'var(--muted-foreground)', margin: 0, lineHeight: 1.6 }}>
                      {question.explanation}
                    </p>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      ) : currentQ && challenge ? (
        <div className="section-card" style={{ borderRadius: 22, padding: 32, border: '1px solid rgba(79,70,229,0.12)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 12, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 12, fontWeight: 700, padding: '4px 10px', borderRadius: 8, background: 'rgba(79,70,229,0.1)', color: 'var(--primary)' }}>
              Question {currentIndex + 1} of {challenge.questions.length}
            </span>
            <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--muted-foreground)' }}>
              {challenge.subject} · {difficultyLabel}
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 14px', borderRadius: 10, background: 'rgba(239,68,68,0.08)', color: '#EF4444', fontWeight: 700, fontSize: 14 }}>
              <span>⏱</span> {formatTimer(timer)}
            </div>
          </div>

          <h3 style={{ fontSize: 18, fontWeight: 700, color: 'var(--foreground)', lineHeight: 1.6, marginBottom: 24, whiteSpace: 'pre-line' }}>
            {formatQuestionText(currentQ.text)}
          </h3>

          {currentQ.options && currentQ.options.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 24 }}>
              {currentQ.options.map((opt, idx) => {
                const isSelected = selectedAnswers[currentQ.id] === opt
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSelectOption(opt)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 14,
                      padding: '14px 18px',
                      borderRadius: 12,
                      border: isSelected ? '1.5px solid var(--primary)' : '1.5px solid rgba(79,70,229,0.12)',
                      background: isSelected ? 'rgba(79,70,229,0.1)' : 'var(--card)',
                      cursor: 'pointer',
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
                        background: isSelected ? 'var(--primary)' : 'rgba(79,70,229,0.06)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 700,
                        fontSize: 12,
                        flexShrink: 0,
                        color: isSelected ? 'white' : 'var(--foreground)',
                      }}
                    >
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span style={{ flex: 1 }}>{opt}</span>
                  </button>
                )
              })}
            </div>
          ) : (
            <div style={{ marginBottom: 24 }}>
              <input
                className="form-field"
                value={selectedAnswers[currentQ.id] || ''}
                onChange={(e) => saveAnswer(currentQ.id, e.target.value)}
                placeholder="Type your answer..."
                style={{
                  width: '100%',
                  padding: '14px 18px',
                  borderRadius: 12,
                  border: '1.5px solid rgba(79,70,229,0.2)',
                  background: 'var(--card)',
                  color: 'var(--foreground)',
                  fontFamily: 'Poppins, sans-serif',
                  fontSize: 15,
                  outline: 'none',
                }}
              />
            </div>
          )}

          <p style={{ fontSize: 12, color: 'var(--text-subtle)', margin: '0 0 16px' }}>
            Your answers are saved when you move to the next or previous question. Solutions appear after you submit.
          </p>

          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn-secondary"
              onClick={handlePrevious}
              disabled={currentIndex === 0}
              style={{ padding: '10px 22px', fontSize: 14, opacity: currentIndex === 0 ? 0.5 : 1 }}
            >
              ← Previous
            </button>
            {currentIndex + 1 < challenge.questions.length ? (
              <button type="button" className="btn-primary" onClick={handleNext} style={{ padding: '10px 28px', fontSize: 14 }}>
                Next Question →
              </button>
            ) : (
              <button type="button" className="btn-primary" onClick={handleSubmitExam} style={{ padding: '10px 28px', fontSize: 14 }}>
                Submit & View Score
              </button>
            )}
          </div>
        </div>
      ) : null}
    </div>
  )
}