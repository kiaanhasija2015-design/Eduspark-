import { useState, useEffect } from 'react'
import type { Page } from '../App'
import { examService, MockTest, SamplePaper } from '../api/services'

interface Props {
  navigate: (p: Page) => void
  selectedClass?: number
  selectedBoard?: string
}

const mockTestsData: MockTest[] = [
  {
    id: 1,
    title: 'Class 10 CBSE Science Board Mock Test 2025',
    description: 'Full syllabus mock examination strictly following the latest CBSE pattern.',
    class_level_name: 'Class 10',
    board_name: 'CBSE',
    subject_name: 'Science',
    duration_minutes: 60,
    total_marks: 50,
    passing_marks: 17,
    question_count: 8,
    instructions: '1. All questions are compulsory.\n2. Time limit is 60 minutes.\n3. Do not refresh during the exam.',
    questions: [
      {
        id: 1,
        question_type: 'mcq',
        difficulty: 'medium',
        text: 'A concave mirror produces three times magnified real image of an object placed at 10 cm in front of it. Where is the image located?',
        options: ['-30 cm', '+30 cm', '-20 cm', '+20 cm'],
        correct_answer: '-30 cm',
        explanation: 'm = -v/u => -3 = -v/(-10) => v = -30 cm.',
        xp_reward: 20,
      },
      {
        id: 2,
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
        explanation: 'Because a concave mirror curves inward, its center of curvature is positioned in front of the reflective surface.',
        xp_reward: 25,
      },
      {
        id: 3,
        question_type: 'mcq',
        difficulty: 'easy',
        text: 'Which of the following is a thermal decomposition reaction?',
        options: ['2H2 + O2 -> 2H2O', 'CaCO3 -> CaO + CO2', 'Zn + H2SO4 -> ZnSO4 + H2', 'NaOH + HCl -> NaCl + H2O'],
        correct_answer: 'CaCO3 -> CaO + CO2',
        explanation: 'Heating limestone yields calcium oxide and CO2 gas.',
        xp_reward: 15,
      },
      {
        id: 4,
        question_type: 'mcq',
        difficulty: 'medium',
        text: 'When iron nails are immersed in copper sulphate solution, the blue color changes to:',
        options: ['Colorless', 'Light Green', 'Brown', 'Yellow'],
        correct_answer: 'Light Green',
        explanation: 'Iron displaces copper forming ferrous sulphate (FeSO4, light green).',
        xp_reward: 20,
      },
    ],
  },
  {
    id: 2,
    title: 'Class 10 CBSE Mathematics Standard Mock Test',
    description: 'Covers Real Numbers, Polynomials, Linear Equations, Triangles, and Trigonometry.',
    class_level_name: 'Class 10',
    board_name: 'CBSE',
    subject_name: 'Mathematics',
    duration_minutes: 90,
    total_marks: 80,
    passing_marks: 27,
    question_count: 20,
    instructions: '1. Standard blueprint question paper.\n2. Keep scrap paper handy.',
    questions: [],
  },
  {
    id: 3,
    title: 'Class 9 CBSE Science Term 1 Comprehensive Test',
    description: 'Motion, Force, Gravitation, Matter, and Fundamental Unit of Life.',
    class_level_name: 'Class 9',
    board_name: 'CBSE',
    subject_name: 'Science',
    duration_minutes: 60,
    total_marks: 50,
    passing_marks: 17,
    question_count: 15,
    instructions: '1. Attempt all sections.\n2. Negative marking does not apply.',
    questions: [],
  },
]

const samplePapersData: SamplePaper[] = [
  {
    id: 1,
    title: 'CBSE Class 10 Science Official Sample Paper 2024-25',
    class_level_name: 'Class 10',
    board_name: 'CBSE',
    subject_name: 'Science',
    year: 2025,
    paper_type: 'sample',
    pdf_url: 'https://cbseacademic.nic.in/sqp_classx_2024-25.html',
    solution_url: 'https://cbseacademic.nic.in/ms_classx_2024-25.html',
    file_size: '1.8 MB',
    description: 'Official CBSE board blueprint sample paper with complete marking scheme.',
  },
  {
    id: 2,
    title: 'CBSE Class 10 Science Previous Year Board Paper 2024',
    class_level_name: 'Class 10',
    board_name: 'CBSE',
    subject_name: 'Science',
    year: 2024,
    paper_type: 'pyq',
    pdf_url: 'https://cbse.gov.in/cbsenew/question-paper.html',
    solution_url: 'https://cbse.gov.in/cbsenew/marking-scheme.html',
    file_size: '2.1 MB',
    description: 'Actual CBSE 2024 board question paper with step-by-step model answers.',
  },
  {
    id: 3,
    title: 'CBSE Class 10 Mathematics Standard Official Sample Paper 2025',
    class_level_name: 'Class 10',
    board_name: 'CBSE',
    subject_name: 'Mathematics',
    year: 2025,
    paper_type: 'sample',
    pdf_url: 'https://cbseacademic.nic.in/sqp_classx_2024-25.html',
    solution_url: 'https://cbseacademic.nic.in/ms_classx_2024-25.html',
    file_size: '2.4 MB',
    description: 'Includes Section A to Section E standard CBSE difficulty test blueprint.',
  },
  {
    id: 4,
    title: 'ICSE Class 9 Science Specimen Question Paper 2024',
    class_level_name: 'Class 9',
    board_name: 'ICSE',
    subject_name: 'Science',
    year: 2024,
    paper_type: 'sample',
    pdf_url: 'https://cisce.org/specimen-question-papers-class-x/',
    file_size: '1.5 MB',
    description: 'Council specimen paper with Physics, Chemistry, and Biology sections.',
  },
]

export default function ExamPrep({ navigate }: Props) {
  const [activeTab, setActiveTab] = useState<'mock' | 'papers' | 'performance'>('mock')
  const [mockTests, setMockTests] = useState<MockTest[]>(mockTestsData)
  const [samplePapers, setSamplePapers] = useState<SamplePaper[]>(samplePapersData)
  const [activeTest, setActiveTest] = useState<MockTest | null>(null)
  const [examStarted, setExamStarted] = useState(false)
  const [currentQIndex, setCurrentQIndex] = useState(0)
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, string>>({})
  const [examSubmitted, setExamSubmitted] = useState(false)
  const [examResult, setExamResult] = useState<any>(null)
  const [timeRemaining, setTimeRemaining] = useState(3600)

  useEffect(() => {
    examService
      .getMockTests()
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) setMockTests(data)
      })
      .catch(() => {})

    examService
      .getSamplePapers()
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) setSamplePapers(data)
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (!examStarted || examSubmitted) return
    const timer = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timer)
          handleFinishExam()
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [examStarted, examSubmitted])

  const handleStartExam = async (test: MockTest) => {
    try {
      const detail = await examService.getMockTestDetail(test.id)
      if (detail && detail.questions && detail.questions.length > 0) {
        setActiveTest(detail)
      } else {
        setActiveTest(test)
      }
    } catch {
      setActiveTest(test)
    }
    setTimeRemaining((test.duration_minutes || 60) * 60)
    setCurrentQIndex(0)
    setSelectedAnswers({})
    setExamSubmitted(false)
    setExamResult(null)
    setExamStarted(true)
  }

  const handleSelectOption = (qId: number, val: string) => {
    setSelectedAnswers({ ...selectedAnswers, [qId]: val })
  }

  const handleFinishExam = async () => {
    if (!activeTest) return
    setExamSubmitted(true)

    const questions = activeTest.questions || []
    let correct = 0
    let totalScore = 0
    const marksPerQ = questions.length > 0 ? activeTest.total_marks / questions.length : 0

    const evals = questions.map((q) => {
      const userAns = selectedAnswers[q.id] || ''
      const isRight = userAns.trim().toLowerCase() === (q.correct_answer || '').trim().toLowerCase()
      if (isRight) {
        correct++
        totalScore += marksPerQ
      }
      return {
        question: q,
        userAnswer: userAns,
        isCorrect: isRight,
      }
    })

    const percentage = Math.round((totalScore / activeTest.total_marks) * 100)
    const passed = totalScore >= activeTest.passing_marks

    const resObj = {
      score: Math.round(totalScore),
      percentage,
      passed,
      correctCount: correct,
      totalCount: questions.length,
      evaluations: evals,
    }

    setExamResult(resObj)

    try {
      await examService.submitMockAttempt(activeTest.id, selectedAnswers, (activeTest.duration_minutes * 60) - timeRemaining)
    } catch {
      // offline fallback handled
    }
  }

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  // Active Exam View
  if (examStarted && activeTest) {
    const questions = activeTest.questions || []
    const currentQ = questions[currentQIndex]

    return (
      <div style={{ fontFamily: 'Poppins, sans-serif', padding: '32px 24px', maxWidth: 900, margin: '0 auto' }}>
        {/* Exam Header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 24,
            padding: '16px 24px',
            background: 'var(--card)',
            borderRadius: 16,
            border: '1px solid rgba(79,70,229,0.12)',
            boxShadow: '0 4px 20px rgba(0,0,0,0.05)',
          }}
        >
          <div>
            <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--primary)', letterSpacing: 1 }}>
              {activeTest.board_name} · {activeTest.class_level_name}
            </span>
            <h2 style={{ fontSize: 18, fontWeight: 800, color: 'var(--foreground)', margin: '2px 0 0' }}>
              {activeTest.title}
            </h2>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 14px',
                borderRadius: 10,
                background: timeRemaining < 300 ? 'rgba(239,68,68,0.1)' : 'rgba(79,70,229,0.08)',
                color: timeRemaining < 300 ? '#EF4444' : 'var(--primary)',
                fontWeight: 700,
                fontSize: 16,
                fontFamily: 'monospace',
              }}
            >
              <span>⏱</span> {formatTimer(timeRemaining)}
            </div>

            {!examSubmitted && (
              <button
                className="btn-primary"
                onClick={handleFinishExam}
                style={{ padding: '8px 18px', fontSize: 13, background: 'linear-gradient(135deg, #10B981, #059669)' }}
              >
                Submit Exam
              </button>
            )}
          </div>
        </div>

        {/* Results Screen */}
        {examSubmitted && examResult ? (
          <div className="section-card" style={{ padding: 36, textAlign: 'center', borderRadius: 24 }}>
            <div style={{ fontSize: 60, marginBottom: 12 }}>{examResult.passed ? '🎉' : '📚'}</div>
            <h2 style={{ fontSize: 28, fontWeight: 800, color: 'var(--foreground)', margin: '0 0 8px' }}>
              {examResult.passed ? 'Exam Passed!' : 'Needs Revision'}
            </h2>
            <p style={{ color: 'var(--muted-foreground)', fontSize: 15, marginBottom: 24 }}>
              You scored {examResult.score} / {activeTest.total_marks} marks ({examResult.percentage}%)
            </p>

            <div style={{ display: 'flex', justifyContent: 'center', gap: 24, marginBottom: 32 }}>
              <div style={{ padding: '16px 24px', background: 'rgba(34,197,94,0.1)', borderRadius: 14 }}>
                <div style={{ fontSize: 24, fontWeight: 800, color: '#22C55E' }}>{examResult.correctCount}</div>
                <div style={{ fontSize: 12, fontWeight: 600, color: '#16A34A' }}>Correct Answers</div>
              </div>
              <div style={{ padding: '16px 24px', background: 'rgba(239,68,68,0.1)', borderRadius: 14 }}>
                <div style={{ fontSize: 24, fontWeight: 800, color: '#EF4444' }}>
                  {examResult.totalCount - examResult.correctCount}
                </div>
                <div style={{ fontSize: 12, fontWeight: 600, color: '#DC2626' }}>Incorrect / Skipped</div>
              </div>
              <div style={{ padding: '16px 24px', background: 'rgba(79,70,229,0.1)', borderRadius: 14 }}>
                <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--primary)' }}>
                  +{examResult.passed ? 200 : 50} XP
                </div>
                <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--primary)' }}>XP Earned</div>
              </div>
            </div>

            <div style={{ textAlign: 'left', marginTop: 32 }}>
              <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 16 }}>Review Question Solutions</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {examResult.evaluations.map((ev: any, i: number) => (
                  <div
                    key={i}
                    style={{
                      padding: 20,
                      borderRadius: 14,
                      border: `1px solid ${ev.isCorrect ? 'rgba(34,197,94,0.3)' : 'rgba(239,68,68,0.3)'}`,
                      background: ev.isCorrect ? 'rgba(34,197,94,0.03)' : 'rgba(239,68,68,0.03)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                      <span style={{ fontWeight: 700, fontSize: 14 }}>Question {i + 1}</span>
                      <span
                        style={{
                          fontSize: 12,
                          fontWeight: 700,
                          color: ev.isCorrect ? '#22C55E' : '#EF4444',
                        }}
                      >
                        {ev.isCorrect ? '✓ Correct (+marks)' : '✗ Incorrect'}
                      </span>
                    </div>
                    <p style={{ fontSize: 14, fontWeight: 600, margin: '0 0 10px' }}>{ev.question.text}</p>
                    <div style={{ fontSize: 13, marginBottom: 4 }}>
                      <span style={{ color: 'var(--muted-foreground)' }}>Your Answer: </span>
                      <span style={{ fontWeight: 600, color: ev.isCorrect ? '#22C55E' : '#EF4444' }}>
                        {ev.userAnswer || '(Skipped)'}
                      </span>
                    </div>
                    <div style={{ fontSize: 13, marginBottom: 8 }}>
                      <span style={{ color: 'var(--muted-foreground)' }}>Correct Answer: </span>
                      <span style={{ fontWeight: 600, color: '#22C55E' }}>{ev.question.correct_answer}</span>
                    </div>
                    {ev.question.explanation && (
                      <p style={{ fontSize: 12, color: 'var(--text-secondary)', background: 'var(--card)', padding: '8px 12px', borderRadius: 8, margin: 0 }}>
                        💡 {ev.question.explanation}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <button
              className="btn-primary"
              onClick={() => {
                setExamStarted(false)
                setActiveTest(null)
              }}
              style={{ marginTop: 32, padding: '12px 32px', fontSize: 15 }}
            >
              Back to Exam Preparation
            </button>
          </div>
        ) : (
          /* Question View */
          currentQ && (
            <div className="section-card" style={{ padding: 32, borderRadius: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    padding: '4px 10px',
                    borderRadius: 8,
                    background: 'rgba(79,70,229,0.1)',
                    color: 'var(--primary)',
                  }}
                >
                  Question {currentQIndex + 1} of {questions.length}
                </span>
                <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--muted-foreground)', textTransform: 'uppercase' }}>
                  {currentQ.question_type.replace('_', ' ')}
                </span>
              </div>

              <h3 style={{ fontSize: 17, fontWeight: 700, color: 'var(--foreground)', lineHeight: 1.6, marginBottom: 24, whiteSpace: 'pre-line' }}>
                {currentQ.text}
              </h3>

              {/* Options */}
              {currentQ.options && currentQ.options.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 28 }}>
                  {currentQ.options.map((opt, idx) => {
                    const isSelected = selectedAnswers[currentQ.id] === opt
                    return (
                      <button
                        key={idx}
                        onClick={() => handleSelectOption(currentQ.id, opt)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 14,
                          padding: '14px 18px',
                          borderRadius: 12,
                          border: `1.5px solid ${isSelected ? 'var(--primary)' : 'rgba(79,70,229,0.12)'}`,
                          background: isSelected ? 'rgba(79,70,229,0.08)' : 'var(--card)',
                          cursor: 'pointer',
                          textAlign: 'left',
                          fontFamily: 'Poppins, sans-serif',
                          fontSize: 14,
                          fontWeight: isSelected ? 600 : 500,
                          color: isSelected ? 'var(--primary)' : 'var(--foreground)',
                          transition: 'all 0.2s',
                        }}
                      >
                        <span
                          style={{
                            width: 28,
                            height: 28,
                            borderRadius: '50%',
                            background: isSelected ? 'var(--primary)' : 'rgba(79,70,229,0.06)',
                            color: isSelected ? 'white' : 'var(--muted-foreground)',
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
                        <span>{opt}</span>
                      </button>
                    )
                  })}
                </div>
              ) : (
                <div style={{ marginBottom: 28 }}>
                  <input
                    value={selectedAnswers[currentQ.id] || ''}
                    onChange={(e) => handleSelectOption(currentQ.id, e.target.value)}
                    placeholder="Type numerical value or answer here..."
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

              {/* Navigation buttons */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <button
                  disabled={currentQIndex === 0}
                  onClick={() => setCurrentQIndex((prev) => Math.max(0, prev - 1))}
                  style={{
                    background: 'none',
                    border: '1px solid rgba(79,70,229,0.2)',
                    padding: '8px 18px',
                    borderRadius: 10,
                    fontWeight: 600,
                    fontSize: 13,
                    cursor: currentQIndex === 0 ? 'not-allowed' : 'pointer',
                    opacity: currentQIndex === 0 ? 0.4 : 1,
                  }}
                >
                  ← Previous
                </button>

                <div style={{ display: 'flex', gap: 6 }}>
                  {questions.map((q, i) => (
                    <button
                      key={i}
                      onClick={() => setCurrentQIndex(i)}
                      style={{
                        width: 30,
                        height: 30,
                        borderRadius: 8,
                        border: 'none',
                        cursor: 'pointer',
                        fontSize: 12,
                        fontWeight: 700,
                        background:
                          currentQIndex === i
                            ? 'var(--primary)'
                            : selectedAnswers[q.id]
                            ? 'rgba(34,197,94,0.2)'
                            : 'rgba(79,70,229,0.06)',
                        color:
                          currentQIndex === i
                            ? 'white'
                            : selectedAnswers[q.id]
                            ? '#16A34A'
                            : 'var(--muted-foreground)',
                      }}
                    >
                      {i + 1}
                    </button>
                  ))}
                </div>

                {currentQIndex + 1 < questions.length ? (
                  <button
                    className="btn-primary"
                    onClick={() => setCurrentQIndex((prev) => prev + 1)}
                    style={{ padding: '8px 20px', fontSize: 13 }}
                  >
                    Next →
                  </button>
                ) : (
                  <button
                    className="btn-primary"
                    onClick={handleFinishExam}
                    style={{ padding: '8px 20px', fontSize: 13, background: 'linear-gradient(135deg, #10B981, #059669)' }}
                  >
                    Finish Test
                  </button>
                )}
              </div>
            </div>
          )
        )}
      </div>
    )
  }

  return (
    <div style={{ fontFamily: 'Poppins, sans-serif', padding: '40px 24px', maxWidth: 1100, margin: '0 auto' }}>
      {/* Top Header */}
      <div style={{ marginBottom: 36 }}>
        <button
          onClick={() => navigate('landing')}
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted-foreground)', fontSize: 14, fontWeight: 500, marginBottom: 8, padding: 0 }}
        >
          ← Back to Home
        </button>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <h1 style={{ fontSize: 'clamp(28px, 4vw, 38px)', fontWeight: 800, color: 'var(--foreground)', margin: 0 }}>
              Exam <span className="gradient-text">Preparation Hub</span>
            </h1>
            <p style={{ color: 'var(--muted-foreground)', fontSize: 15, margin: '6px 0 0' }}>
              Timed mock examinations, official board sample papers, and performance analytics.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 6, background: 'var(--card)', padding: 6, borderRadius: 12, border: '1px solid rgba(79,70,229,0.1)' }}>
            {[
              { id: 'mock', label: '🎯 Mock Tests' },
              { id: 'papers', label: '📄 Sample Papers & PYQs' },
              { id: 'performance', label: '📊 Performance' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                style={{
                  background: activeTab === tab.id ? 'var(--primary)' : 'transparent',
                  color: activeTab === tab.id ? 'white' : 'var(--muted-foreground)',
                  border: 'none',
                  borderRadius: 8,
                  padding: '8px 16px',
                  fontWeight: 600,
                  fontSize: 13,
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Tab: Mock Tests */}
      {activeTab === 'mock' && (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 24 }}>
            {mockTests.map((test) => (
              <div
                key={test.id}
                className="section-card card-hover"
                style={{
                  borderRadius: 22,
                  padding: 26,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  border: '1px solid rgba(79,70,229,0.1)',
                  background: 'var(--card)',
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        padding: '3px 8px',
                        borderRadius: 6,
                        background: 'rgba(79,70,229,0.1)',
                        color: 'var(--primary)',
                      }}
                    >
                      {test.board_name} · {test.class_level_name}
                    </span>
                    <span style={{ fontSize: 12, color: 'var(--text-subtle)' }}>⏱ {test.duration_minutes} Mins</span>
                  </div>

                  <h3 style={{ fontSize: 18, fontWeight: 700, color: 'var(--foreground)', margin: '0 0 8px', lineHeight: 1.4 }}>
                    {test.title}
                  </h3>
                  <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6, margin: '0 0 16px' }}>
                    {test.description}
                  </p>

                  <div style={{ display: 'flex', gap: 16, marginBottom: 20 }}>
                    <div>
                      <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--primary)' }}>{test.total_marks}</div>
                      <div style={{ fontSize: 11, color: 'var(--muted-foreground)' }}>Total Marks</div>
                    </div>
                    <div>
                      <div style={{ fontSize: 16, fontWeight: 800, color: '#10B981' }}>{test.passing_marks}</div>
                      <div style={{ fontSize: 11, color: 'var(--muted-foreground)' }}>Pass Marks</div>
                    </div>
                    <div>
                      <div style={{ fontSize: 16, fontWeight: 800, color: '#F59E0B' }}>{test.question_count || 10}</div>
                      <div style={{ fontSize: 11, color: 'var(--muted-foreground)' }}>Questions</div>
                    </div>
                  </div>
                </div>

                <button
                  className="btn-primary"
                  onClick={() => handleStartExam(test)}
                  style={{ width: '100%', padding: '12px', fontSize: 14, fontWeight: 600 }}
                >
                  Start Mock Examination →
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab: Sample Papers & PYQs */}
      {activeTab === 'papers' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {samplePapers.map((paper) => (
            <div
              key={paper.id}
              className="section-card card-hover"
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '20px 24px',
                borderRadius: 18,
                flexWrap: 'wrap',
                gap: 16,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
                <div
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 14,
                    background: paper.paper_type === 'pyq' ? 'rgba(239,68,68,0.1)' : 'rgba(79,70,229,0.1)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 22,
                  }}
                >
                  {paper.paper_type === 'pyq' ? '📜' : '📑'}
                </div>
                <div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 4 }}>
                    <span
                      style={{
                        fontSize: 10,
                        fontWeight: 700,
                        padding: '2px 6px',
                        borderRadius: 4,
                        background: paper.paper_type === 'pyq' ? 'rgba(239,68,68,0.12)' : 'rgba(79,70,229,0.12)',
                        color: paper.paper_type === 'pyq' ? '#EF4444' : 'var(--primary)',
                      }}
                    >
                      {paper.paper_type.toUpperCase()} · {paper.year}
                    </span>
                    <span style={{ fontSize: 11, color: 'var(--muted-foreground)' }}>{paper.board_name}</span>
                  </div>
                  <h4 style={{ fontSize: 16, fontWeight: 700, color: 'var(--foreground)', margin: 0 }}>
                    {paper.title}
                  </h4>
                  <p style={{ fontSize: 12, color: 'var(--text-subtle)', margin: '4px 0 0' }}>
                    {paper.description} ({paper.file_size})
                  </p>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 10 }}>
                {paper.solution_url && (
                  <a
                    href={paper.solution_url}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      padding: '8px 16px',
                      borderRadius: 10,
                      border: '1px solid rgba(79,70,229,0.2)',
                      background: 'rgba(79,70,229,0.04)',
                      color: 'var(--primary)',
                      textDecoration: 'none',
                      fontSize: 13,
                      fontWeight: 600,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    <span>💡</span> Solutions
                  </a>
                )}
                <a
                  href={paper.pdf_url}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-primary"
                  style={{
                    padding: '8px 18px',
                    fontSize: 13,
                    textDecoration: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <span>⬇️</span> Download Paper
                </a>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab: Performance */}
      {activeTab === 'performance' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 18 }}>
            <div className="section-card" style={{ padding: 24 }}>
              <div style={{ fontSize: 13, color: 'var(--muted-foreground)', fontWeight: 600 }}>Tests Attempted</div>
              <div style={{ fontSize: 32, fontWeight: 800, color: 'var(--primary)', marginTop: 8 }}>3</div>
              <div style={{ fontSize: 12, color: '#10B981', marginTop: 4 }}>+1 this week</div>
            </div>
            <div className="section-card" style={{ padding: 24 }}>
              <div style={{ fontSize: 13, color: 'var(--muted-foreground)', fontWeight: 600 }}>Average Score</div>
              <div style={{ fontSize: 32, fontWeight: 800, color: '#F59E0B', marginTop: 8 }}>84.5%</div>
              <div style={{ fontSize: 12, color: 'var(--muted-foreground)', marginTop: 4 }}>Across all subjects</div>
            </div>
            <div className="section-card" style={{ padding: 24 }}>
              <div style={{ fontSize: 13, color: 'var(--muted-foreground)', fontWeight: 600 }}>Pass Rate</div>
              <div style={{ fontSize: 32, fontWeight: 800, color: '#10B981', marginTop: 8 }}>100%</div>
              <div style={{ fontSize: 12, color: '#10B981', marginTop: 4 }}>Passing criteria met</div>
            </div>
            <div className="section-card" style={{ padding: 24 }}>
              <div style={{ fontSize: 13, color: 'var(--muted-foreground)', fontWeight: 600 }}>Highest Score</div>
              <div style={{ fontSize: 32, fontWeight: 800, color: '#8B5CF6', marginTop: 8 }}>92%</div>
              <div style={{ fontSize: 12, color: 'var(--muted-foreground)', marginTop: 4 }}>Science Board Mock</div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
