import { useState, useEffect, useCallback, useMemo } from 'react'
import type { Page } from '../App'
import {
  examService,
  MockTest,
  SamplePaper,
  ExamPerformanceSummary,
  ExamSetup,
  type AuthSession,
} from '../api/services'

interface Props {
  navigate: (p: Page) => void
  selectedClass?: number
  selectedBoard?: string
  profile?: AuthSession['profile']
}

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

export default function ExamPrep({ navigate, selectedClass = 10, selectedBoard = 'CBSE', profile }: Props) {
  const [activeTab, setActiveTab] = useState<'mock' | 'papers' | 'performance'>('mock')
  const [mockTests, setMockTests] = useState<MockTest[]>([])
  const [samplePapers, setSamplePapers] = useState<SamplePaper[]>(samplePapersData)
  const [activeTest, setActiveTest] = useState<MockTest | null>(null)
  const [examStarted, setExamStarted] = useState(false)
  const [currentQIndex, setCurrentQIndex] = useState(0)
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, string>>({})
  const [examSubmitted, setExamSubmitted] = useState(false)
  const [examResult, setExamResult] = useState<any>(null)
  const [timeRemaining, setTimeRemaining] = useState(3600)
  const [performance, setPerformance] = useState<ExamPerformanceSummary | null>(null)
  const [performanceLoading, setPerformanceLoading] = useState(false)
  const [examSetup, setExamSetup] = useState<ExamSetup | null>(null)
  const [selectedSubjectId, setSelectedSubjectId] = useState<number | null>(null)
  const [personalizedMock, setPersonalizedMock] = useState<MockTest | null>(null)
  const [referencePapers, setReferencePapers] = useState<SamplePaper[]>([])
  const [generatingMock, setGeneratingMock] = useState(false)
  const [generateError, setGenerateError] = useState<string | null>(null)

  const loadPerformance = useCallback(() => {
    setPerformanceLoading(true)
    examService
      .getPerformance()
      .then(setPerformance)
      .catch(() => setPerformance(null))
      .finally(() => setPerformanceLoading(false))
  }, [])

  const boardParam = selectedBoard === 'State Board' ? 'STATE' : selectedBoard

  const loadExamSetup = useCallback(() => {
    examService
      .getSetup({
        class_level: profile?.class_number ?? selectedClass,
        board: profile?.board_code ?? boardParam,
        stream: profile?.stream,
      })
      .then((data) => {
        setExamSetup(data)
        const preferred =
          profile?.favourite_subject ||
          profile?.study_subjects?.find(Boolean) ||
          ''
        const match =
          data.subjects.find((s) => s.name === preferred) ||
          data.subjects.find((s) => s.can_generate) ||
          data.subjects[0]
        if (match) setSelectedSubjectId((prev) => prev ?? match.id)
      })
      .catch(() => setExamSetup(null))
  }, [boardParam, profile?.board_code, profile?.class_number, profile?.favourite_subject, profile?.stream, profile?.study_subjects, selectedClass])

  const loadMockTestsForSubject = useCallback((subjectId: number | null) => {
    const params: { class_level?: number; subject?: number } = {
      class_level: profile?.class_number ?? selectedClass,
    }
    if (subjectId) params.subject = subjectId
    examService
      .getMockTests(params)
      .then((data) => {
        if (Array.isArray(data)) setMockTests(data)
      })
      .catch(() => setMockTests([]))
  }, [profile?.class_number, selectedClass])

  useEffect(() => {
    loadExamSetup()

    examService
      .getSamplePapers({
        class_level: profile?.class_number ?? selectedClass,
        board: profile?.board_code ?? boardParam,
      } as any)
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) setSamplePapers(data)
      })
      .catch(() => {})
  }, [boardParam, loadExamSetup, profile?.board_code, profile?.class_number, selectedClass])

  useEffect(() => {
    if (selectedSubjectId) loadMockTestsForSubject(selectedSubjectId)
    else loadMockTestsForSubject(null)
  }, [selectedSubjectId, loadMockTestsForSubject])

  const selectedSubjectMeta = useMemo(
    () => examSetup?.subjects.find((s) => s.id === selectedSubjectId) ?? null,
    [examSetup, selectedSubjectId],
  )

  const testsToShow = useMemo(() => {
    if (personalizedMock) return [personalizedMock]
    if (!selectedSubjectId) return []
    return mockTests.filter((t) => t.subject === selectedSubjectId)
  }, [mockTests, personalizedMock, selectedSubjectId])

  const samplePapersForSubject = useMemo(() => {
    if (!selectedSubjectMeta) return samplePapers
    return samplePapers.filter((p) => p.subject_name === selectedSubjectMeta.name)
  }, [samplePapers, selectedSubjectMeta])

  const handleGenerateMock = async () => {
    if (!selectedSubjectId) return
    setGenerateError(null)
    setGeneratingMock(true)
    setPersonalizedMock(null)
    try {
      const res = await examService.generateMockTest(selectedSubjectId)
      setPersonalizedMock(res.mock_test)
      setReferencePapers(res.sample_papers || [])
      setMockTests((prev) => {
        const rest = prev.filter((t) => t.id !== res.mock_test.id)
        return [res.mock_test, ...rest]
      })
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Could not build mock exam.'
      setGenerateError(message)
    } finally {
      setGeneratingMock(false)
    }
  }

  useEffect(() => {
    if (activeTab === 'performance') loadPerformance()
  }, [activeTab, loadPerformance])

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
      if (!detail?.questions?.length) {
        window.alert('This mock has no questions yet. Generate a new exam from sample papers.')
        return
      }
      setActiveTest(detail)
    } catch {
      window.alert('Could not load this mock test. Try generating it again.')
      return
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
    if (!activeTest || examSubmitted) return
    setExamSubmitted(true)

    const questions = activeTest.questions || []
    const evals = questions.map((q) => ({
      question: q,
      userAnswer: selectedAnswers[q.id] || '',
      isCorrect: false,
    }))

    setExamResult({
      pending: true,
      score: 0,
      percentage: 0,
      passed: false,
      correctCount: 0,
      totalCount: questions.length,
      evaluations: evals,
    })

    const answersPayload = Object.fromEntries(
      Object.entries(selectedAnswers).map(([k, v]) => [String(k), v ?? ''])
    )
    const timeTaken = (activeTest.duration_minutes || 60) * 60 - timeRemaining

    try {
      const apiRes = await examService.submitMockAttempt(activeTest.id, answersPayload, timeTaken)
      const attempt = apiRes?.attempt
      if (attempt) {
        const evalsFromApi =
          apiRes.evaluations?.map((ev: { question_text?: string; user_answer: string; is_correct: boolean; correct_answer?: string; explanation?: string }) => ({
            question: { text: ev.question_text, explanation: ev.explanation },
            userAnswer: ev.user_answer,
            isCorrect: ev.is_correct,
            correctAnswer: ev.correct_answer,
          })) ?? evals
        setExamResult({
          pending: false,
          score: Math.round(attempt.marks_obtained),
          percentage: Math.round(attempt.score_percentage),
          passed: attempt.is_passed,
          correctCount: attempt.correct_answers,
          totalCount: attempt.total_questions,
          evaluations: evalsFromApi,
        })
      }
      loadPerformance()
    } catch {
      setExamResult((prev: typeof examResult) =>
        prev
          ? {
              ...prev,
              pending: false,
              submitError: 'Sign in and use a generated mock test to save results.',
            }
          : prev,
      )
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
      <div className="page-shell page-shell--narrow" style={{ fontFamily: 'Poppins, sans-serif', maxWidth: 900 }}>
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
            {examResult.pending ? (
              <>
                <div style={{ fontSize: 48, marginBottom: 12 }}>⏳</div>
                <h2 style={{ fontSize: 22, fontWeight: 800, color: 'var(--foreground)', margin: '0 0 8px' }}>
                  Submitting your answers…
                </h2>
                <p style={{ color: 'var(--muted-foreground)', fontSize: 15 }}>Grading your mock attempt.</p>
              </>
            ) : (
              <>
                <div style={{ fontSize: 60, marginBottom: 12 }}>{examResult.passed ? '🎉' : '📚'}</div>
                <h2 style={{ fontSize: 28, fontWeight: 800, color: 'var(--foreground)', margin: '0 0 8px' }}>
                  {examResult.passed ? 'Exam Passed!' : 'Needs Revision'}
                </h2>
                <p style={{ color: 'var(--muted-foreground)', fontSize: 15, marginBottom: 24 }}>
                  You scored {examResult.score} / {activeTest.total_marks} marks ({examResult.percentage}%)
                </p>
                {examResult.submitError ? (
                  <p style={{ color: '#F59E0B', fontSize: 13, marginBottom: 16 }}>{examResult.submitError}</p>
                ) : null}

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
                        {!ev.isCorrect && ev.correctAnswer ? (
                          <div style={{ fontSize: 13, marginBottom: 8 }}>
                            <span style={{ color: 'var(--muted-foreground)' }}>Correct Answer: </span>
                            <span style={{ fontWeight: 600, color: '#22C55E' }}>{ev.correctAnswer}</span>
                          </div>
                        ) : null}
                        {ev.question.explanation && (
                          <p
                            style={{
                              fontSize: 12,
                              color: 'var(--text-secondary)',
                              background: 'var(--card)',
                              padding: '8px 12px',
                              borderRadius: 8,
                              margin: 0,
                            }}
                          >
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
              </>
            )}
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
    <div className="page-shell" style={{ fontFamily: 'Poppins, sans-serif', maxWidth: 1100 }}>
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
          <div
            className="section-card"
            style={{ padding: 22, marginBottom: 24, borderRadius: 18, border: '1px solid rgba(79,70,229,0.12)' }}
          >
            <h3 style={{ margin: '0 0 6px', fontSize: 17, fontWeight: 700 }}>Choose your subject</h3>
            <p style={{ margin: '0 0 16px', fontSize: 13, color: 'var(--muted-foreground)' }}>
              We build a timed mock from official sample papers and PYQs for{' '}
              {examSetup?.class_name ?? `Class ${selectedClass}`} · {examSetup?.board_name ?? selectedBoard}.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
              {(examSetup?.subjects ?? []).map((subj) => (
                <button
                  key={subj.id}
                  type="button"
                  onClick={() => {
                    setSelectedSubjectId(subj.id)
                    setPersonalizedMock(null)
                    setGenerateError(null)
                  }}
                  style={{
                    border: selectedSubjectId === subj.id ? '2px solid var(--primary)' : '1px solid rgba(79,70,229,0.15)',
                    background: selectedSubjectId === subj.id ? 'rgba(79,70,229,0.1)' : 'var(--card)',
                    borderRadius: 999,
                    padding: '8px 14px',
                    fontWeight: 600,
                    fontSize: 13,
                    cursor: 'pointer',
                    color: 'var(--foreground)',
                  }}
                >
                  {subj.name}
                  <span style={{ marginLeft: 8, fontSize: 11, color: 'var(--muted-foreground)' }}>
                    {subj.sample_paper_count} papers · {subj.question_bank_count} Qs
                  </span>
                </button>
              ))}
            </div>
            {selectedSubjectMeta ? (
              <p style={{ fontSize: 12, color: 'var(--muted-foreground)', margin: '0 0 14px' }}>
                {selectedSubjectMeta.official_sample_count} sample paper(s), {selectedSubjectMeta.pyq_count} PYQ(s)
                {selectedSubjectMeta.latest_paper_year ? ` · latest ${selectedSubjectMeta.latest_paper_year}` : ''}.
              </p>
            ) : null}
            {generateError ? (
              <p style={{ color: '#EF4444', fontSize: 13, marginBottom: 12 }}>{generateError}</p>
            ) : null}
            <button
              type="button"
              className="btn-primary"
              disabled={!selectedSubjectId || !selectedSubjectMeta?.can_generate || generatingMock}
              onClick={handleGenerateMock}
              style={{ padding: '10px 20px', fontSize: 14, opacity: generatingMock ? 0.7 : 1 }}
            >
              {generatingMock ? 'Building mock exam…' : 'Create mock exam from sample papers →'}
            </button>
            {selectedSubjectMeta && !selectedSubjectMeta.can_generate ? (
              <p style={{ fontSize: 12, color: '#F59E0B', marginTop: 10, marginBottom: 0 }}>
                Complete chapter questionnaires to add more questions (need at least 5).
              </p>
            ) : null}
            {(referencePapers.length > 0 || samplePapersForSubject.length > 0) && selectedSubjectMeta ? (
              <div style={{ marginTop: 16, fontSize: 12, color: 'var(--muted-foreground)' }}>
                <strong style={{ color: 'var(--foreground)' }}>Pattern references: </strong>
                {(referencePapers.length ? referencePapers : samplePapersForSubject.slice(0, 3))
                  .map((p) => p.title)
                  .join(' · ')}
              </div>
            ) : null}
          </div>

          {testsToShow.length === 0 ? (
            <p style={{ color: 'var(--muted-foreground)', fontSize: 14, textAlign: 'center', padding: 24 }}>
              Pick a subject and tap &quot;Create mock exam&quot; to generate your timed test.
            </p>
          ) : null}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 24 }}>
            {testsToShow.map((test) => (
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
          {selectedSubjectMeta ? (
            <p style={{ fontSize: 13, color: 'var(--muted-foreground)', margin: 0 }}>
              Showing sample papers & PYQs for <strong>{selectedSubjectMeta.name}</strong> (change subject on Mock Tests tab).
            </p>
          ) : null}
          {samplePapersForSubject.map((paper) => (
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
          {performanceLoading && !performance ? (
            <p style={{ color: 'var(--muted-foreground)', fontSize: 14 }}>Loading your exam stats…</p>
          ) : null}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 18 }}>
            <div className="section-card" style={{ padding: 24 }}>
              <div style={{ fontSize: 13, color: 'var(--muted-foreground)', fontWeight: 600 }}>Tests Attempted</div>
              <div style={{ fontSize: 32, fontWeight: 800, color: 'var(--primary)', marginTop: 8 }}>
                {performance?.total_attempts ?? 0}
              </div>
              <div
                style={{
                  fontSize: 12,
                  color: (performance?.attempts_this_week ?? 0) > 0 ? '#10B981' : 'var(--muted-foreground)',
                  marginTop: 4,
                }}
              >
                {(performance?.attempts_this_week ?? 0) > 0
                  ? `+${performance!.attempts_this_week} this week`
                  : 'Complete a mock test to track progress'}
              </div>
            </div>
            <div className="section-card" style={{ padding: 24 }}>
              <div style={{ fontSize: 13, color: 'var(--muted-foreground)', fontWeight: 600 }}>Average Score</div>
              <div style={{ fontSize: 32, fontWeight: 800, color: '#F59E0B', marginTop: 8 }}>
                {(performance?.total_attempts ?? 0) > 0 ? `${performance!.average_percentage}%` : '—'}
              </div>
              <div style={{ fontSize: 12, color: 'var(--muted-foreground)', marginTop: 4 }}>Across all subjects</div>
            </div>
            <div className="section-card" style={{ padding: 24 }}>
              <div style={{ fontSize: 13, color: 'var(--muted-foreground)', fontWeight: 600 }}>Pass Rate</div>
              <div style={{ fontSize: 32, fontWeight: 800, color: '#10B981', marginTop: 8 }}>
                {(performance?.total_attempts ?? 0) > 0 ? `${performance!.pass_rate}%` : '—'}
              </div>
              <div
                style={{
                  fontSize: 12,
                  color: (performance?.pass_rate ?? 0) >= 50 ? '#10B981' : '#F59E0B',
                  marginTop: 4,
                }}
              >
                {(performance?.total_attempts ?? 0) === 0
                  ? 'Based on your submitted mocks'
                  : (performance!.pass_rate ?? 0) >= 50
                    ? 'Passing criteria met'
                    : 'Keep practicing'}
              </div>
            </div>
            <div className="section-card" style={{ padding: 24 }}>
              <div style={{ fontSize: 13, color: 'var(--muted-foreground)', fontWeight: 600 }}>Highest Score</div>
              <div style={{ fontSize: 32, fontWeight: 800, color: '#8B5CF6', marginTop: 8 }}>
                {(performance?.total_attempts ?? 0) > 0 ? `${performance!.highest_percentage}%` : '—'}
              </div>
              <div style={{ fontSize: 12, color: 'var(--muted-foreground)', marginTop: 4 }}>
                {performance?.highest_test_title || 'Your best mock attempt'}
              </div>
            </div>
          </div>

          {(performance?.recent_attempts?.length ?? 0) > 0 && (
            <div className="section-card" style={{ padding: 24 }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 16px' }}>Recent mock attempts</h3>
              <div>
                {performance!.recent_attempts.map((row) => {
                  const mutedStyle = { fontSize: 12, color: 'var(--muted-foreground)' as const }
                  const passStyle = { fontWeight: 800, color: row.is_passed ? '#10B981' : '#F59E0B' }
                  return (
                    <div
                      key={row.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '12px 0',
                        borderBottom: '1px solid rgba(0,0,0,0.06)',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 14 }}>{row.mock_test_title}</div>
                        <div style={mutedStyle}>
                          {row.correct_answers}/{row.total_questions} correct
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={passStyle}>{Math.round(row.score_percentage)}%</div>
                        <div style={{ fontSize: 11, ...mutedStyle }}>
                          {row.is_passed ? 'Passed' : 'Not passed'}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
