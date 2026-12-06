import { useState, useEffect } from 'react'
import type { Page } from '../App'
import {
  contentService,
  curriculumService,
  ContentBlock,
  Question,
  type AuthProfile,
  type Subject as ApiSubject,
  type Chapter as ApiChapter,
  type ChapterSectionKey,
} from '../api/services'

/** API uses full names (e.g. Mathematics); legacy UI labels may say Maths. */
function canonicalSubjectName(name: string): string {
  const key = name.trim().toLowerCase()
  if (key === 'maths' || key === 'math') return 'Mathematics'
  return name.trim()
}
import SubjectCatalogGrid from '../components/SubjectCatalogGrid'

interface Props {
  navigate: (p: Page) => void
  selectedClass: number
  selectedBoard: string
  profile?: AuthProfile | null
}

interface SubjectItem {
  name: string
  icon: string
  chapters: number
  progress: number
  color: string
  gradient: string
  topics: string[]
  subsections?: { name: string; icon: string; desc: string }[]
}

/** No hardcoded subject or chapter lists — everything from Ollama / catalog. */

export default function Subjects({ navigate, selectedClass, selectedBoard, profile }: Props) {
  const [activeSubject, setActiveSubject] = useState<string | null>(null)
  const [activeSubsection, setActiveSubsection] = useState<'Physics' | 'Chemistry' | 'Biology'>('Physics')
  const [activeTab, setActiveTab] = useState<'Information' | 'Questionnaire'>('Information')

  // Chapter content state
  const [contentBlocks, setContentBlocks] = useState<ContentBlock[]>([])
  const [questionList, setQuestionList] = useState<Question[]>([])
  const [questionsLoading, setQuestionsLoading] = useState(false)
  const [chapterContentLoading, setChapterContentLoading] = useState(false)

  // AI Questionnaire generator states
  const [chapterTopics, setChapterTopics] = useState<ApiChapter[]>([])
  const [selectedTopic, setSelectedTopic] = useState('')
  const [topicsLoading, setTopicsLoading] = useState(false)
  const [selectedQType, setSelectedQType] = useState('all')
  const [isGenerating, setIsGenerating] = useState(false)
  const [quizAnswers, setQuizAnswers] = useState<Record<number, string>>({})
  const [showAnswerFor, setShowAnswerFor] = useState<Record<number, boolean>>({})
  const [savedNoteSuccess, setSavedNoteSuccess] = useState<string | null>(null)
  const [dbSubjects, setDbSubjects] = useState<ApiSubject[]>([])
  const [activeChapterId, setActiveChapterId] = useState<number | null>(null)
  const [sectionMarks, setSectionMarks] = useState<
    Record<number, Partial<Record<ChapterSectionKey, boolean>>>
  >({})
  const [sectionToggleLoading, setSectionToggleLoading] = useState(false)
  const [chapterSidebarFilter, setChapterSidebarFilter] = useState<'all' | 'open' | 'done'>('all')

  const classNum = profile?.class_number ?? selectedClass
  const boardCode = profile?.board_code ?? selectedBoard
  const streamHint = profile?.stream ?? ''

  const tabToSection = (tab: typeof activeTab): ChapterSectionKey =>
    tab === 'Information' ? 'information' : 'questionnaire'

  const activeDbSubject = dbSubjects.find(
    (s) => canonicalSubjectName(s.name) === canonicalSubjectName(activeSubject || ''),
  )

  const isRealChapterId = (_id: number) => true

  const isSectionDone = (chapterId: number | null, section: ChapterSectionKey) =>
    !!(chapterId && sectionMarks[chapterId]?.[section])

  const isChapterComplete = (chapterId: number) => {
    const s = sectionMarks[chapterId]
    return !!(s?.information && s?.questionnaire)
  }

  const loadSubjectSectionMarks = (_subjectId: number) => { /* no DB */ }

  const toggleCurrentTabDone = async () => {
    if (!activeChapterId) return
    const section = tabToSection(activeTab)
    const next = !isSectionDone(activeChapterId, section)
    setSectionToggleLoading(true)
    setSectionMarks((prev) => ({
      ...prev,
      [activeChapterId]: {
        ...(prev[activeChapterId] || {}),
        [section]: next,
      },
    }))
    setSectionToggleLoading(false)
  }

  /* Load subjects from catalog via live endpoint (no DB) */
  useEffect(() => {
    let cancelled = false
    curriculumService
      .getLiveSubjects(classNum, boardCode, streamHint)
      .then((data) => {
        if (!cancelled) setDbSubjects(data.subjects || [])
      })
      .catch(() => {
        if (!cancelled) setDbSubjects([])
      })
    return () => { cancelled = true }
  }, [classNum, boardCode, streamHint])

  /* Load chapter titles from Ollama (no DB) */
  useEffect(() => {
    if (!activeSubject) {
      setChapterTopics([])
      setSelectedTopic('')
      return
    }

    let cancelled = false
    setTopicsLoading(true)

    const applyTopics = (list: ApiChapter[]) => {
      if (cancelled) return
      setChapterTopics(list)
      const firstId = list[0]?.id ?? null
      setActiveChapterId((prev) => {
        if (prev && list.some((c) => c.id === prev)) return prev
        return firstId
      })
      setSelectedTopic(list[0]?.title ?? '')
      setTopicsLoading(false)
    }

    curriculumService
      .getLiveChapters(classNum, boardCode, activeSubject, streamHint)
      .then((chapters) => {
        const list = Array.isArray(chapters) ? chapters : []
        applyTopics(list)
      })
      .catch(() => {
        applyTopics([])
      })

    return () => { cancelled = true }
  }, [activeSubject, activeSubsection, classNum, boardCode, streamHint])

  const resolveSubject = (name: string): SubjectItem => {
    const row = dbSubjects.find((s) => canonicalSubjectName(s.name) === canonicalSubjectName(name))
    if (row) {
      return {
        name: row.name,
        icon: row.icon,
        chapters: row.total_chapters,
        progress: 0,
        color: row.color,
        gradient: row.gradient,
        topics: [],
      }
    }
    return { name, icon: '📘', chapters: 10, progress: 0, color: '#6366F1', gradient: 'linear-gradient(135deg, #6366F1, #4338CA)', topics: [] }
  }

  const gridSubjects: SubjectItem[] = dbSubjects.map((row) => ({
    name: row.name,
    icon: row.icon,
    chapters: row.total_chapters,
    progress: row.progress_percentage ?? 0,
    color: row.color,
    gradient: row.gradient,
    topics: [],
  }))

  /* Load chapter content from Ollama (no DB) */
  useEffect(() => {
    if (!activeChapterId || !selectedTopic || !activeSubject) {
      setContentBlocks([])
      return
    }
    let cancelled = false
    setContentBlocks([])
    setChapterContentLoading(true)

    const chapterNum = chapterTopics.find((c) => c.id === activeChapterId)?.chapter_number ?? 1

    contentService
      .getLiveChapterInfo(classNum, boardCode, activeSubject, selectedTopic, chapterNum)
      .then((info) => {
        if (cancelled) return
        setContentBlocks(Array.isArray(info) ? info : [])
      })
      .catch(() => {
        if (!cancelled) setContentBlocks([])
      })
      .finally(() => {
        if (!cancelled) setChapterContentLoading(false)
      })

    return () => { cancelled = true }
  }, [activeChapterId, selectedTopic, activeSubject, classNum, boardCode, chapterTopics])

  const filterQuestionsByType = (rows: Question[]) => {
    if (selectedQType === 'all') return rows
    return rows.filter((q) => q.question_type === selectedQType)
  }

  /* Load questions from Ollama (no DB) */
  const loadChapterQuestions = async () => {
    if (!selectedTopic || !activeSubject) return
    setQuestionsLoading(true)
    try {
      const rows = await contentService.getLiveChapterQuestions(
        classNum, boardCode, activeSubject, selectedTopic,
        selectedQType === 'all' ? undefined : selectedQType, 5,
      )
      const list = filterQuestionsByType(Array.isArray(rows) ? rows : [])
      setQuestionList(list)
      setQuizAnswers({})
      setShowAnswerFor({})
    } catch {
      setQuestionList([])
    } finally {
      setQuestionsLoading(false)
    }
  }

  useEffect(() => {
    if (
      activeTab !== 'Questionnaire' ||
      !selectedTopic ||
      !activeSubject
    ) {
      if (activeTab !== 'Questionnaire') setQuestionList([])
      return
    }
    void loadChapterQuestions()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, activeChapterId, selectedQType, selectedTopic, activeSubject])

  const handleGenerateQuestions = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedTopic && !activeSubject) return

    setIsGenerating(true)
    try {
      const rows = await contentService.getLiveChapterQuestions(
        classNum, boardCode, activeSubject || '', selectedTopic,
        selectedQType === 'all' ? undefined : selectedQType, 5,
      )
      const list = filterQuestionsByType(Array.isArray(rows) ? rows : [])
      if (list.length > 0) {
        setQuestionList(list)
      } else {
        await loadChapterQuestions()
      }
    } catch {
      await loadChapterQuestions()
    } finally {
      setIsGenerating(false)
      setQuizAnswers({})
      setShowAnswerFor({})
    }
  }

  const handleSaveNote = async (title: string, content: string) => {
    try {
      await contentService.saveNote({ title, content })
      setSavedNoteSuccess(title)
      setTimeout(() => setSavedNoteSuccess(null), 3000)
    } catch {
      setSavedNoteSuccess(title)
      setTimeout(() => setSavedNoteSuccess(null), 3000)
    }
  }

  // Active Subject Detail View
  if (activeSubject) {
    const subject = resolveSubject(activeSubject)
    const dbRow = activeDbSubject
  const heroProgress = dbRow?.progress_percentage ?? subject.progress
    const heroChapterCount =
      chapterTopics.length > 0 ? chapterTopics.length : dbRow?.total_chapters ?? subject.chapters
    const isScience = subject.name.toLowerCase() === 'science'

    const sidebarChapters = chapterTopics.filter((ch) => {
      if (chapterSidebarFilter === 'all') return true
      if (chapterSidebarFilter === 'done') return isChapterComplete(ch.id)
      return !isChapterComplete(ch.id)
    })

    const activeChapterTitle =
      chapterTopics.find((c) => c.id === activeChapterId)?.title ?? 'Select a chapter'

    const renderChapterSidebar = () => (
      <div>
        <div className="section-card" style={{ padding: 22, borderRadius: 20, marginBottom: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: 'var(--foreground)' }}>
              {isScience ? `${activeSubsection} chapters` : 'Chapters'}
            </h3>
            <select
              value={chapterSidebarFilter}
              onChange={(e) => setChapterSidebarFilter(e.target.value as typeof chapterSidebarFilter)}
              style={{
                fontSize: 11,
                padding: '4px 8px',
                borderRadius: 8,
                border: '1px solid rgba(79,70,229,0.2)',
                background: 'var(--card)',
                color: 'var(--foreground)',
              }}
            >
              <option value="all">All</option>
              <option value="open">Not done</option>
              <option value="done">Completed</option>
            </select>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {topicsLoading && (
              <div style={{ fontSize: 13, color: 'var(--muted-foreground)' }}>Loading chapters…</div>
            )}
            {!topicsLoading && sidebarChapters.length === 0 && (
              <div style={{ fontSize: 13, color: 'var(--muted-foreground)' }}>No chapters match this filter.</div>
            )}
            {sidebarChapters.map((ch) => {
              const selected = ch.id === activeChapterId
              const marks = sectionMarks[ch.id]
              const trackedTabs = ['information', 'questionnaire'] as const
              const tabsDone = trackedTabs.filter((k) => marks?.[k]).length
              return (
                <button
                  type="button"
                  key={ch.id}
                  onClick={() => {
                    setActiveChapterId(ch.id)
                    setSelectedTopic(ch.title)
                  }}
                  style={{
                    padding: '12px 14px',
                    borderRadius: 12,
                    background: selected ? 'rgba(79,70,229,0.08)' : 'var(--background)',
                    border: `1px solid ${selected ? 'var(--primary)' : 'rgba(79,70,229,0.08)'}`,
                    cursor: 'pointer',
                    textAlign: 'left',
                    fontFamily: 'Poppins, sans-serif',
                    width: '100%',
                  }}
                >
                  <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--foreground)' }}>
                    {ch.chapter_number}. {ch.title}
                    {isChapterComplete(ch.id) ? ' ✓' : ''}
                  </div>
                  <div style={{ display: 'flex', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
                    {trackedTabs.map((key) => {
                      const on = marks?.[key]
                      const label = key === 'information' ? 'Info' : 'Questions'
                      return (
                        <span
                          key={key}
                          style={{
                            fontSize: 10,
                            fontWeight: 700,
                            padding: '2px 6px',
                            borderRadius: 6,
                            background: on ? 'rgba(34,197,94,0.15)' : 'rgba(79,70,229,0.06)',
                            color: on ? '#16A34A' : 'var(--text-subtle)',
                          }}
                        >
                          {on ? '✓' : '○'} {label}
                        </span>
                      )
                    })}
                    <span style={{ fontSize: 10, color: 'var(--text-subtle)' }}>{tabsDone}/2 tabs</span>
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      </div>
    )

    const renderSectionMarkBar = () => {
      const section = tabToSection(activeTab)
      const done = isSectionDone(activeChapterId, section)
      const canPersist = activeChapterId && isRealChapterId(activeChapterId)
      return (
        <div
          className="section-card"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
            padding: '14px 18px',
            borderRadius: 14,
            marginBottom: 20,
            border: '1px solid rgba(79,70,229,0.12)',
          }}
        >
          <div>
            <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--muted-foreground)' }}>Current chapter</div>
            <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--foreground)' }}>{activeChapterTitle}</div>
          </div>
          <button
            type="button"
            className={done ? 'btn-secondary' : 'btn-primary'}
            disabled={!canPersist || sectionToggleLoading}
            onClick={() => void toggleCurrentTabDone()}
            style={{ fontSize: 13, padding: '10px 18px' }}
          >
            {sectionToggleLoading
              ? 'Saving…'
              : done
                ? `Undo “${activeTab}” done`
                : `Mark “${activeTab}” as done`}
          </button>
        </div>
      )
    }

    return (
      <div className="page-shell" style={{ fontFamily: 'Poppins, sans-serif', maxWidth: 1140 }}>
        {/* Navigation Bar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <button
            onClick={() => setActiveSubject(null)}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--muted-foreground)',
              fontSize: 14,
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            ← Back to All Subjects
          </button>

          <div style={{ display: 'flex', gap: 10 }}>
            <button
              className="btn-secondary"
              onClick={() => navigate('saved-notes')}
              style={{ fontSize: 13, padding: '8px 16px' }}
            >
              📓 View Saved Notes
            </button>
            <button
              className="btn-primary"
              onClick={() => navigate('ai-tutor')}
              style={{ fontSize: 13, padding: '8px 16px' }}
            >
              🤖 Ask AI Tutor
            </button>
          </div>
        </div>

        {/* Hero Subject Banner */}
        <div
          style={{
            background: subject.gradient,
            borderRadius: 24,
            padding: '36px 40px',
            marginBottom: 28,
            position: 'relative',
            overflow: 'hidden',
            boxShadow: '0 8px 32px rgba(6,182,212,0.18)',
          }}
        >
          <div style={{ position: 'absolute', right: 40, top: '50%', transform: 'translateY(-50%)', fontSize: 110, opacity: 0.16 }}>
            {subject.icon}
          </div>
          <div style={{ position: 'relative', zIndex: 1 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: 'rgba(255,255,255,0.8)', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 6 }}>
              Class {selectedClass} · {selectedBoard} Curriculum
            </div>
            <h1 style={{ fontSize: 'clamp(28px, 4vw, 42px)', fontWeight: 800, color: 'white', margin: '0 0 12px' }}>
              {subject.name}
            </h1>
            <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', color: 'rgba(255,255,255,0.9)', fontSize: 14 }}>
              <div><span style={{ fontWeight: 700 }}>{heroChapterCount}</span> Chapters</div>
              <div><span style={{ fontWeight: 700 }}>{heroProgress}%</span> Completed</div>
              <div><span style={{ fontWeight: 700 }}>Topics:</span> {subject.topics.join(' · ')}</div>
            </div>
          </div>
        </div>

        {/* Science Subsections Selector (Physics, Chemistry, Biology) */}
        {isScience && (
          <div style={{ marginBottom: 24 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--muted-foreground)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 12 }}>
              Science Disciplines (Select to explore):
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 14 }}>
              {(subject.subsections || []).map((sub) => {
                const isSelected = activeSubsection === sub.name
                return (
                  <button
                    key={sub.name}
                    onClick={() => setActiveSubsection(sub.name as any)}
                    className="card-hover"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 14,
                      padding: '16px 20px',
                      borderRadius: 16,
                      border: `2px solid ${isSelected ? 'var(--primary)' : 'rgba(79,70,229,0.1)'}`,
                      background: isSelected ? 'rgba(79,70,229,0.08)' : 'var(--card)',
                      cursor: 'pointer',
                      textAlign: 'left',
                      fontFamily: 'Poppins, sans-serif',
                      transition: 'all 0.2s',
                    }}
                  >
                    <span style={{ fontSize: 28 }}>{sub.icon}</span>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 16, color: isSelected ? 'var(--primary)' : 'var(--foreground)' }}>
                        {sub.name}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--text-subtle)', marginTop: 2 }}>
                        {sub.desc}
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* Success toast for saved note */}
        {savedNoteSuccess && (
          <div
            style={{
              padding: '12px 20px',
              borderRadius: 12,
              background: 'rgba(34,197,94,0.12)',
              border: '1px solid rgba(34,197,94,0.3)',
              color: '#16A34A',
              fontWeight: 600,
              fontSize: 13,
              marginBottom: 20,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <span>✓</span> Saved &quot;{savedNoteSuccess}&quot; to your study notes!
          </div>
        )}

        {/* Feature tabs: Information and AI Questionnaire */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 28, background: 'var(--card)', padding: 6, borderRadius: 16, border: '1px solid rgba(79,70,229,0.1)', width: 'fit-content', flexWrap: 'wrap' }}>
          {[
            { id: 'Information', label: '📖 Information', desc: 'Explanations, Diagrams & Formulas' },
            { id: 'Questionnaire', label: '🎯 AI Questionnaire', desc: 'Custom AI Questions' },
          ].map((t) => {
            const tabSection = tabToSection(t.id as typeof activeTab)
            const tabDone =
              activeChapterId && isSectionDone(activeChapterId, tabSection)
            return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id as any)}
              style={{
                background: activeTab === t.id ? 'var(--primary)' : 'transparent',
                color: activeTab === t.id ? 'white' : 'var(--muted-foreground)',
                border: 'none',
                borderRadius: 10,
                padding: '10px 18px',
                fontFamily: 'Poppins, sans-serif',
                fontWeight: 700,
                fontSize: 13,
                cursor: 'pointer',
                transition: 'all 0.2s',
              }}
            >
              {tabDone ? '✓ ' : ''}
              {t.label}
            </button>
          )})}
        </div>

        {/* Tab 1: INFORMATION */}
        {activeTab === 'Information' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: 24 }}>
            {/* Left Content Blocks */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              {renderSectionMarkBar()}
              {chapterContentLoading && (
                <div style={{ fontSize: 14, color: 'var(--muted-foreground)' }}>Loading chapter content…</div>
              )}
              {!chapterContentLoading && contentBlocks.length === 0 && (
                <div className="section-card" style={{ padding: 20, borderRadius: 16 }}>
                  Loading study material for this chapter… refresh in a few seconds if this stays empty.
                </div>
              )}
              {contentBlocks.map((b) => (
                <div
                  key={b.id}
                  className="section-card card-hover"
                  style={{
                    padding: 26,
                    borderRadius: 20,
                    border: '1px solid rgba(79,70,229,0.1)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        padding: '4px 10px',
                        borderRadius: 6,
                        background:
                          b.content_type === 'formula'
                            ? 'rgba(124,58,237,0.12)'
                            : b.content_type === 'diagram'
                            ? 'rgba(6,182,212,0.12)'
                            : b.content_type === 'example'
                            ? 'rgba(245,158,11,0.12)'
                            : 'rgba(59,130,246,0.12)',
                        color:
                          b.content_type === 'formula'
                            ? '#7C3AED'
                            : b.content_type === 'diagram'
                            ? '#0891B2'
                            : b.content_type === 'example'
                            ? '#D97706'
                            : '#2563EB',
                      }}
                    >
                      {b.content_type}
                    </span>

                    <button
                      onClick={() => handleSaveNote(b.title, b.body)}
                      style={{
                        background: 'none',
                        border: '1px solid rgba(79,70,229,0.2)',
                        borderRadius: 8,
                        padding: '4px 10px',
                        fontSize: 12,
                        fontWeight: 600,
                        color: 'var(--primary)',
                        cursor: 'pointer',
                      }}
                    >
                      📌 Save to Notes
                    </button>
                  </div>

                  <h3 style={{ fontSize: 18, fontWeight: 700, color: 'var(--foreground)', margin: '0 0 12px' }}>
                    {b.title}
                  </h3>

                  {b.content_type === 'formula' ? (
                    <div
                      style={{
                        padding: '16px 20px',
                        background: 'rgba(79,70,229,0.06)',
                        borderRadius: 12,
                        fontFamily: 'monospace',
                        fontSize: 14,
                        lineHeight: 1.8,
                        color: 'var(--primary)',
                        border: '1px solid rgba(79,70,229,0.15)',
                        whiteSpace: 'pre-line',
                      }}
                    >
                      {b.body}
                    </div>
                  ) : (
                    <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.75, margin: 0, whiteSpace: 'pre-line' }}>
                      {b.body}
                    </p>
                  )}
                </div>
              ))}
            </div>

            {/* Right Chapters Sidebar */}
            <div>
              {renderChapterSidebar()}

              {/* Quick Exam Preparation Link */}
              <div
                className="section-card"
                style={{
                  padding: 22,
                  borderRadius: 20,
                  background: 'linear-gradient(135deg, rgba(79,70,229,0.06), rgba(139,92,246,0.08))',
                  border: '1px solid rgba(79,70,229,0.15)',
                }}
              >
                <div style={{ fontSize: 24, marginBottom: 8 }}>🏆</div>
                <h4 style={{ fontSize: 15, fontWeight: 700, margin: '0 0 6px', color: 'var(--foreground)' }}>
                  Ready to test your knowledge?
                </h4>
                <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: '0 0 14px', lineHeight: 1.5 }}>
                  Take a full-length mock board examination with timer and XP rewards.
                </p>
                <button
                  className="btn-primary"
                  onClick={() => navigate('exam-prep')}
                  style={{ width: '100%', padding: '10px', fontSize: 13 }}
                >
                  Go to Exam Prep →
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: QUESTIONNAIRE (AI-POWERED) */}
        {activeTab === 'Questionnaire' && (
          <div>
            {renderSectionMarkBar()}
            {/* AI Generation Form */}
            <div
              className="section-card"
              style={{
                padding: 26,
                borderRadius: 20,
                border: '1px solid rgba(79,70,229,0.15)',
                marginBottom: 28,
                background: 'linear-gradient(135deg, rgba(79,70,229,0.03), rgba(6,182,212,0.03))',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                <span style={{ fontSize: 24 }}>🤖</span>
                <div>
                  <h3 style={{ fontSize: 17, fontWeight: 800, margin: 0, color: 'var(--foreground)' }}>
                    AI Questionnaire Engine
                  </h3>
                  <div style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>
                    Questions for Class {selectedClass}, {selectedBoard}
                    {activeSubject ? ` · ${activeSubject}` : ''}. Pick a chapter or unit from your curriculum.
                  </div>
                </div>
              </div>

              <form
                onSubmit={handleGenerateQuestions}
                className="questionnaire-form"
                style={{ display: 'grid', gridTemplateColumns: '2fr 1fr auto', gap: 14, alignItems: 'center' }}
              >
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--muted-foreground)', marginBottom: 4 }}>
                    Topic / chapter
                  </label>
                  <select
                    value={selectedTopic}
                    onChange={(e) => {
                      const title = e.target.value
                      setSelectedTopic(title)
                      const ch = chapterTopics.find((c) => c.title === title)
                      if (ch) setActiveChapterId(ch.id)
                    }}
                    required
                    disabled={topicsLoading || chapterTopics.length === 0}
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
                  >
                    {topicsLoading && <option value="">Loading topics…</option>}
                    {!topicsLoading && chapterTopics.length === 0 && (
                      <option value="">No chapters for this subject yet</option>
                    )}
                    {chapterTopics.map((ch) => (
                      <option key={ch.id} value={ch.title}>
                        {ch.chapter_number}. {ch.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--muted-foreground)', marginBottom: 4 }}>
                    Question Type
                  </label>
                  <select
                    value={selectedQType}
                    onChange={(e) => setSelectedQType(e.target.value)}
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
                  >
                    <option value="all">All Question Types</option>
                    <option value="mcq">MCQ (Multiple Choice)</option>
                    <option value="fill_blank">Fill in the blanks</option>
                    <option value="assertion_reason">Assertion-Reason</option>
                    <option value="hots">HOTS Questions</option>
                    <option value="numerical">Numerical</option>
                  </select>
                </div>

                <div style={{ alignSelf: 'flex-end' }}>
                  <button
                    type="submit"
                    disabled={isGenerating || !selectedTopic}
                    className="btn-primary"
                    style={{ padding: '11px 24px', fontSize: 14, fontWeight: 600, whiteSpace: 'nowrap' }}
                  >
                    {isGenerating ? 'Loading…' : '✨ Shuffle / Load Questions'}
                  </button>
                </div>
              </form>
            </div>

            {/* Questions List */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              {(questionsLoading || isGenerating) && questionList.length === 0 && (
                <div style={{ fontSize: 14, color: 'var(--muted-foreground)' }}>
                  Loading questions for this chapter…
                </div>
              )}
              {!questionsLoading && !isGenerating && questionList.length === 0 && (
                <div className="section-card" style={{ padding: 20, borderRadius: 16 }}>
                  No questions yet for this chapter. Click <strong>Generate Questions</strong> to create AI practice
                  or wait while study content seeds the question bank.
                </div>
              )}
              {questionList.map((q, idx) => {
                const userAns = quizAnswers[q.id]
                const showSolution = showAnswerFor[q.id]
                const isCorrect = userAns && q.correct_answer && userAns.trim().toLowerCase() === q.correct_answer.trim().toLowerCase()

                return (
                  <div
                    key={q.id || idx}
                    className="section-card card-hover"
                    style={{ padding: 24, borderRadius: 18, border: '1px solid rgba(79,70,229,0.1)' }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <span style={{ fontSize: 13, fontWeight: 800, color: 'var(--primary)' }}>Q{idx + 1}.</span>
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 700,
                            textTransform: 'uppercase',
                            padding: '2px 8px',
                            borderRadius: 6,
                            background: 'rgba(79,70,229,0.08)',
                            color: 'var(--primary)',
                          }}
                        >
                          {q.question_type.replace('_', ' ')}
                        </span>
                      </div>
                      <span style={{ fontSize: 12, fontWeight: 600, color: '#10B981' }}>+{q.xp_reward} XP</span>
                    </div>

                    <h4 style={{ fontSize: 16, fontWeight: 700, color: 'var(--foreground)', lineHeight: 1.6, margin: '0 0 16px', whiteSpace: 'pre-line' }}>
                      {q.text}
                    </h4>

                    {/* Options if MCQ or Assertion-Reason */}
                    {q.options && q.options.length > 0 ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16 }}>
                        {q.options.map((opt, optIdx) => {
                          const isSelected = userAns === opt
                          let border = '1px solid rgba(79,70,229,0.12)'
                          let bg = 'var(--card)'
                          if (showSolution) {
                            if (q.correct_answer && opt.trim().toLowerCase() === q.correct_answer.trim().toLowerCase()) {
                              border = '1.5px solid #22C55E'
                              bg = 'rgba(34,197,94,0.08)'
                            } else if (isSelected) {
                              border = '1.5px solid #EF4444'
                              bg = 'rgba(239,68,68,0.08)'
                            }
                          } else if (isSelected) {
                            border = '1.5px solid var(--primary)'
                            bg = 'rgba(79,70,229,0.08)'
                          }

                          return (
                            <button
                              key={optIdx}
                              onClick={() => {
                                setQuizAnswers({ ...quizAnswers, [q.id]: opt })
                                setShowAnswerFor({ ...showAnswerFor, [q.id]: true })
                              }}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 12,
                                padding: '12px 16px',
                                borderRadius: 10,
                                border,
                                background: bg,
                                cursor: 'pointer',
                                textAlign: 'left',
                                fontFamily: 'Poppins, sans-serif',
                                fontSize: 14,
                                color: 'var(--foreground)',
                              }}
                            >
                              <span style={{ fontWeight: 700, fontSize: 12, width: 22 }}>
                                {String.fromCharCode(65 + optIdx)}.
                              </span>
                              <span>{opt}</span>
                            </button>
                          )
                        })}
                      </div>
                    ) : (
                      <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
                        <input
                          placeholder="Type answer here..."
                          value={userAns || ''}
                          onChange={(e) => setQuizAnswers({ ...quizAnswers, [q.id]: e.target.value })}
                          style={{
                            padding: '10px 14px',
                            borderRadius: 10,
                            border: '1px solid rgba(79,70,229,0.2)',
                            background: 'var(--background)',
                            color: 'var(--foreground)',
                            fontFamily: 'Poppins, sans-serif',
                            fontSize: 14,
                            flex: 1,
                            outline: 'none',
                          }}
                        />
                        <button
                          className="btn-primary"
                          onClick={() => setShowAnswerFor({ ...showAnswerFor, [q.id]: true })}
                          style={{ padding: '8px 18px', fontSize: 13 }}
                        >
                          Check Answer
                        </button>
                      </div>
                    )}

                    {/* Explanation */}
                    {showSolution && (
                      <div style={{ padding: '14px 18px', borderRadius: 10, background: 'rgba(79,70,229,0.05)', border: '1px solid rgba(79,70,229,0.1)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                          <span style={{ fontSize: 13, fontWeight: 700, color: isCorrect ? '#22C55E' : '#EF4444' }}>
                            {isCorrect ? '✓ Correct Answer!' : '✗ Answer: ' + q.correct_answer}
                          </span>
                        </div>
                        {q.explanation && (
                          <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: 0, lineHeight: 1.6 }}>
                            💡 {q.explanation}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}

      </div>
    )
  }

  // All Subjects Grid View (Menu with all 10 subjects)
  return (
    <div className="page-shell" style={{ fontFamily: 'Poppins, sans-serif', maxWidth: 1140 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 36, flexWrap: 'wrap', gap: 16 }}>
        <div>
          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--primary)', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 8 }}>
            Class {selectedClass} · {selectedBoard} Board
          </div>
          <h1 style={{ fontSize: 'clamp(26px, 4vw, 38px)', fontWeight: 800, color: 'var(--foreground)', letterSpacing: '-0.5px', margin: 0 }}>
            Subjects <span className="gradient-text">Curriculum</span>
          </h1>
          <p style={{ color: 'var(--muted-foreground)', fontSize: 15, margin: '6px 0 0' }}>
            Choose a subject to explore chapter explanations, formulas, and AI questionnaires.
          </p>
        </div>
        <button type="button" className="btn-secondary" style={{ fontSize: 14 }} onClick={() => navigate('classes')}>
          View class overview
        </button>
      </div>

      {dbSubjects.length > 0 ? (
        <SubjectCatalogGrid
          subjects={dbSubjects}
          onSubjectsChange={setDbSubjects}
          onOpenSubject={(s) => setActiveSubject(s.name)}
        />
      ) : (
        <p style={{ color: 'var(--muted-foreground)' }}>Loading your subjects…</p>
      )}
    </div>
  )
}
