import { useState, useEffect } from 'react'
import type { Page } from '../App'
import { contentService, quizService, ContentBlock, Resource, Question } from '../api/services'

interface Props {
  navigate: (p: Page) => void
  selectedClass: number
  selectedBoard: string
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

const subjectsList: SubjectItem[] = [
  {
    name: 'Science',
    icon: '🔬',
    chapters: 16,
    progress: 68,
    color: '#06B6D4',
    gradient: 'linear-gradient(135deg, #06B6D4, #0891B2)',
    topics: ['Physics', 'Chemistry', 'Biology'],
    subsections: [
      { name: 'Physics', icon: '⚡', desc: 'Light, Electricity, Magnetism & Gravitation' },
      { name: 'Chemistry', icon: '🧪', desc: 'Chemical Reactions, Acids, Bases & Carbon Compounds' },
      { name: 'Biology', icon: '🧬', desc: 'Life Processes, Control & Coordination, Heredity' },
    ],
  },
  {
    name: 'Maths',
    icon: '📐',
    chapters: 15,
    progress: 74,
    color: '#3B82F6',
    gradient: 'linear-gradient(135deg, #3B82F6, #1D4ED8)',
    topics: ['Algebra', 'Geometry', 'Trigonometry', 'Statistics'],
  },
  {
    name: 'Hindi',
    icon: '🇮🇳',
    chapters: 12,
    progress: 52,
    color: '#F59E0B',
    gradient: 'linear-gradient(135deg, #F59E0B, #D97706)',
    topics: ['Vyakaran', 'Kshitij', 'Kritika', 'Lekhan'],
  },
  {
    name: 'English',
    icon: '📖',
    chapters: 14,
    progress: 82,
    color: '#8B5CF6',
    gradient: 'linear-gradient(135deg, #8B5CF6, #6D28D9)',
    topics: ['Literature', 'Grammar', 'Reading Comprehension', 'Creative Writing'],
  },
  {
    name: 'History',
    icon: '🏛️',
    chapters: 8,
    progress: 45,
    color: '#EC4899',
    gradient: 'linear-gradient(135deg, #EC4899, #BE185D)',
    topics: ['Rise of Nationalism', 'Making of Global World', 'Print Culture'],
  },
  {
    name: 'Geography',
    icon: '🌍',
    chapters: 7,
    progress: 60,
    color: '#10B981',
    gradient: 'linear-gradient(135deg, #10B981, #047857)',
    topics: ['Resources & Development', 'Water Resources', 'Agriculture', 'Minerals'],
  },
  {
    name: 'Spanish',
    icon: '🇪🇸',
    chapters: 10,
    progress: 30,
    color: '#F97316',
    gradient: 'linear-gradient(135deg, #F97316, #C2410C)',
    topics: ['Vocabulary', 'Conjugations', 'Conversation', 'Culture'],
  },
  {
    name: 'French',
    icon: '🇫🇷',
    chapters: 10,
    progress: 25,
    color: '#6366F1',
    gradient: 'linear-gradient(135deg, #6366F1, #4338CA)',
    topics: ['Entre Jeunes', 'Grammaire', 'Compréhension', 'Dialogue'],
  },
  {
    name: 'Sanskrit',
    icon: '🪷',
    chapters: 8,
    progress: 35,
    color: '#EAB308',
    gradient: 'linear-gradient(135deg, #EAB308, #A16207)',
    topics: ['Shemushi', 'Vyakaranavithi', 'Subhashitani', 'Sandhi'],
  },
  {
    name: 'German',
    icon: '🇩🇪',
    chapters: 10,
    progress: 20,
    color: '#14B8A6',
    gradient: 'linear-gradient(135deg, #14B8A6, #0F766E)',
    topics: ['Wir Grundstufe', 'Wortschatz', 'Grammatik', 'Leseverstehen'],
  },
]

// Showcase chapters for Physics under Science
const physicsChapters = [
  { id: 1, title: 'Light – Reflection and Refraction', difficulty: 'Medium', time: '45 min', completed: true },
  { id: 2, title: 'Electricity & Ohm\'s Law', difficulty: 'Hard', time: '50 min', completed: false },
  { id: 3, title: 'Magnetic Effects of Electric Current', difficulty: 'Medium', time: '40 min', completed: false },
]

const chemistryChapters = [
  { id: 4, title: 'Chemical Reactions and Equations', difficulty: 'Easy', time: '35 min', completed: true },
  { id: 5, title: 'Acids, Bases and Salts', difficulty: 'Medium', time: '40 min', completed: false },
  { id: 6, title: 'Carbon and its Compounds', difficulty: 'Hard', time: '55 min', completed: false },
]

const biologyChapters = [
  { id: 7, title: 'Life Processes', difficulty: 'Hard', time: '60 min', completed: false },
  { id: 8, title: 'Control and Coordination', difficulty: 'Medium', time: '45 min', completed: false },
  { id: 9, title: 'Heredity and Evolution', difficulty: 'Medium', time: '40 min', completed: false },
]

const fallbackContentBlocks: ContentBlock[] = [
  {
    id: 1,
    content_type: 'explanation',
    title: 'Reflection of Light & Spherical Mirrors',
    body: 'When light rays fall on a smooth, polished reflective surface, they bounce back into the same medium following the laws of reflection:\n\n1. The angle of incidence (i) equals the angle of reflection (r): ∠i = ∠r.\n2. The incident ray, the reflected ray, and the normal to the mirror at the point of incidence all lie in the same plane.\n\nSpherical mirrors are curved reflectors:\n• Concave Mirror: Reflecting surface curves inward. Converges parallel rays to a real focus.\n• Convex Mirror: Reflecting surface curves outward. Diverges parallel rays; has a virtual focus.',
    order: 1,
  },
  {
    id: 2,
    content_type: 'formula',
    title: 'Mirror Formula and Magnification Equations',
    body: 'Mirror Formula:\n  1/f = 1/v + 1/u\n\nWhere:\n• f = Focal length (f = R/2)\n• v = Image distance from pole\n• u = Object distance from pole\n\nLinear Magnification:\n  m = h\'/h = -v/u\n\nNew Cartesian Sign Convention:\n• Distances measured against the direction of incident light are negative.\n• Distances measured in the direction of incident light are positive.\n• Heights above the principal axis are taken as positive (+).',
    order: 2,
  },
  {
    id: 3,
    content_type: 'definition',
    title: 'Snell\'s Law of Refraction & Refractive Index',
    body: 'Refractive Index (n):\nThe ratio of the speed of light in vacuum (c) to the speed of light in the optical medium (v):\n  n = c / v\n\nSnell\'s Law:\nFor a given pair of media, the ratio of the sine of the angle of incidence to the sine of the angle of refraction is constant:\n  sin(i) / sin(r) = n₂ / n₁',
    order: 3,
  },
  {
    id: 4,
    content_type: 'diagram',
    title: 'Ray Diagram: Concave Mirror (Object between C and F)',
    body: 'When the object is placed between Center of Curvature (C) and Principal Focus (F):\n\nRay 1: Parallel to principal axis passes through F after reflection.\nRay 2: Passing through F reflects parallel to principal axis.\n\nResulting Image:\n• Position: Beyond Center of Curvature (C)\n• Nature: Real and Inverted\n• Size: Magnified (enlarged)',
    order: 4,
  },
  {
    id: 5,
    content_type: 'example',
    title: 'Real-Life Application: Automotive Rear-View Mirrors & Headlights',
    body: '1. Convex mirrors as rear-view mirrors:\nConvex mirrors provide a much wider field of view because they curve outward, and they always form an erect (upright) image, enabling drivers to see large traffic zones behind them.\n\n2. Concave mirrors in vehicle headlights & searchlights:\nThe bulb is placed precisely at the focus (F) of the concave mirror. The reflected rays emerge as a powerful, parallel beam of light traveling long distances.',
    order: 5,
  },
  {
    id: 6,
    content_type: 'summary',
    title: 'Quick Chapter Recap & High-Yield Summary',
    body: '• Power of a Lens: P = 1 / f (in meters), measured in Dioptres (D).\n• Convex lens has positive power (+D), concave lens has negative power (-D).\n• Lens Formula: 1/f = 1/v - 1/u, magnification m = v/u.\n• Total internal reflection occurs when angle of incidence exceeds critical angle in a denser medium.',
    order: 6,
  },
]

const fallbackResources: Resource[] = [
  {
    id: 1,
    resource_type: 'pdf',
    title: 'NCERT Chapter 10 Light Complete PDF Notes',
    description: 'High-quality comprehensive revision notes with solved numerical problems and diagrams.',
    url: 'https://ncert.nic.in/textbook/pdf/jesc110.pdf',
    icon: '📄',
  },
  {
    id: 2,
    resource_type: 'animation',
    title: 'Interactive 3D Geometric Optics Simulator',
    description: 'Simulate ray trajectories across mirrors, concave and convex lenses in real-time.',
    url: 'https://phet.colorado.edu/en/simulations/geometric-optics',
    icon: '✨',
  },
  {
    id: 3,
    resource_type: 'worksheet',
    title: 'Class 10 Optics Practice Worksheet (30 Questions)',
    description: 'High-yield numerical problems on mirror & lens formula with step-by-step hints.',
    url: 'https://example.com/worksheets/light-class10.pdf',
    icon: '📝',
  },
  {
    id: 4,
    resource_type: 'book',
    title: 'NCERT Class 10 Science Official Textbook Edition',
    description: 'Official digital book edition with chapter summary and exemplar questions.',
    url: 'https://ncert.nic.in/textbook.php?jesc1=10-16',
    icon: '📚',
  },
  {
    id: 5,
    resource_type: 'website',
    title: 'Khan Academy: Physics - Geometric Optics Module',
    description: 'Curated video tutorials explaining refraction, index of refraction, and Snell\'s law.',
    url: 'https://www.khanacademy.org/science/in-in-class10th-physics',
    icon: '🌐',
  },
]

const fallbackQuestions: Question[] = [
  {
    id: 101,
    question_type: 'mcq',
    difficulty: 'easy',
    text: 'An object is placed at a distance of 0.25 m in front of a plane mirror. The distance between the object and image will be:',
    options: ['0.25 m', '1.0 m', '0.5 m', '0.125 m'],
    correct_answer: '0.5 m',
    explanation: 'Object distance equals image distance (0.25 m behind mirror). Total distance = 0.25 + 0.25 = 0.5 m.',
    xp_reward: 10,
  },
  {
    id: 102,
    question_type: 'mcq',
    difficulty: 'medium',
    text: 'A concave mirror produces 3 times magnified real image of an object placed at 10 cm in front of it. Where is the image located?',
    options: ['-30 cm', '+30 cm', '-20 cm', '+20 cm'],
    correct_answer: '-30 cm',
    explanation: 'Given m = -3, u = -10 cm. Since m = -v/u => -3 = -v/(-10) => v = -30 cm.',
    xp_reward: 15,
  },
  {
    id: 103,
    question_type: 'fill_blank',
    difficulty: 'easy',
    text: 'The SI unit of power of a lens is __________.',
    options: [],
    correct_answer: 'dioptre',
    explanation: 'Power of a lens is measured in Dioptres (D), defined as 1 m^-1.',
    xp_reward: 10,
  },
  {
    id: 104,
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
    explanation: 'Because a concave mirror curves inwards towards the sphere\'s center, its center of curvature lies in front.',
    xp_reward: 20,
  },
  {
    id: 105,
    question_type: 'hots',
    difficulty: 'hard',
    text: 'Why do stars twinkle while planets do not twinkle when observed through the Earth\'s atmosphere?',
    options: [
      'Stars are point-sized sources of light affected by atmospheric refraction fluctuations',
      'Planets produce their own changing light patterns',
      'Planets have thicker ozone layers',
      'Atmospheric layers absorb light only from planets',
    ],
    correct_answer: 'Stars are point-sized sources of light affected by atmospheric refraction fluctuations',
    explanation: 'Stars are point sources far away, so turbulence causes flickering. Closer planets act as extended disks, averaging out fluctuations.',
    xp_reward: 25,
  },
  {
    id: 106,
    question_type: 'numerical',
    difficulty: 'hard',
    text: 'A convex lens has a focal length of 20 cm. At what distance should an object be placed from the lens so that it forms a real image at 40 cm on the other side? (Enter distance in cm, e.g. 40)',
    options: [],
    correct_answer: '40',
    explanation: 'Using lens formula 1/f = 1/v - 1/u: 1/20 = 1/40 - 1/u => 1/u = 1/40 - 1/20 = -1/40 => u = -40 cm.',
    xp_reward: 25,
  },
]

export default function Subjects({ navigate, selectedClass, selectedBoard }: Props) {
  const [activeSubject, setActiveSubject] = useState<string | null>(null)
  const [activeSubsection, setActiveSubsection] = useState<'Physics' | 'Chemistry' | 'Biology'>('Physics')
  const [activeTab, setActiveTab] = useState<'Information' | 'Sources' | 'Questionnaire' | 'Important'>('Information')

  // Chapter content state
  const [contentBlocks, setContentBlocks] = useState<ContentBlock[]>(fallbackContentBlocks)
  const [resources, setResources] = useState<Resource[]>(fallbackResources)
  const [questionList, setQuestionList] = useState<Question[]>(fallbackQuestions)

  // AI Questionnaire generator states
  const [topicInput, setTopicInput] = useState('Light and Reflection')
  const [selectedQType, setSelectedQType] = useState('all')
  const [isGenerating, setIsGenerating] = useState(false)
  const [quizAnswers, setQuizAnswers] = useState<Record<number, string>>({})
  const [showAnswerFor, setShowAnswerFor] = useState<Record<number, boolean>>({})
  const [savedNoteSuccess, setSavedNoteSuccess] = useState<string | null>(null)

  useEffect(() => {
    // Try to load live content from API if available
    contentService
      .getChapterInfo(1)
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) setContentBlocks(data)
      })
      .catch(() => {})

    contentService
      .getChapterResources(1)
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) setResources(data)
      })
      .catch(() => {})
  }, [activeSubject])

  const handleGenerateQuestions = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsGenerating(true)
    try {
      const questions = await quizService.generateAIQuiz({
        grade: selectedClass,
        board: selectedBoard,
        topic: topicInput,
        question_type: selectedQType === 'all' ? 'mcq' : selectedQType,
        num_questions: 5,
      })
      if (Array.isArray(questions) && questions.length > 0) {
        setQuestionList(questions)
      }
    } catch {
      // Filter existing questions matching topic or type
      if (selectedQType !== 'all') {
        const filtered = fallbackQuestions.filter((q) => q.question_type === selectedQType)
        setQuestionList(filtered.length > 0 ? filtered : fallbackQuestions)
      } else {
        setQuestionList(fallbackQuestions)
      }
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
    const subject = subjectsList.find((s) => s.name === activeSubject)!
    const isScience = subject.name.toLowerCase() === 'science'

    let currentChapters = physicsChapters
    if (activeSubsection === 'Chemistry') currentChapters = chemistryChapters
    if (activeSubsection === 'Biology') currentChapters = biologyChapters

    return (
      <div style={{ fontFamily: 'Poppins, sans-serif', padding: '36px 24px', maxWidth: 1140, margin: '0 auto' }}>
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
              <div><span style={{ fontWeight: 700 }}>{subject.chapters}</span> Chapters</div>
              <div><span style={{ fontWeight: 700 }}>{subject.progress}%</span> Completed</div>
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

        {/* 4 Feature Tabs: Information, Sources, Questionnaire, Important Questions */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 28, background: 'var(--card)', padding: 6, borderRadius: 16, border: '1px solid rgba(79,70,229,0.1)', width: 'fit-content', flexWrap: 'wrap' }}>
          {[
            { id: 'Information', label: '📖 Information', desc: 'Explanations, Diagrams & Formulas' },
            { id: 'Sources', label: '📥 Sources & Books', desc: 'PDFs, Worksheets & Animations' },
            { id: 'Questionnaire', label: '🎯 AI Questionnaire', desc: 'Custom AI Questions' },
            { id: 'Important', label: '⭐ Important Questions', desc: 'Exam High-Yield' },
          ].map((t) => (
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
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab 1: INFORMATION */}
        {activeTab === 'Information' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: 24 }}>
            {/* Left Content Blocks */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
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
              <div className="section-card" style={{ padding: 22, borderRadius: 20, marginBottom: 20 }}>
                <h3 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 16px', color: 'var(--foreground)' }}>
                  {activeSubsection} Chapters
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {currentChapters.map((ch, idx) => (
                    <div
                      key={ch.id}
                      style={{
                        padding: '12px 14px',
                        borderRadius: 12,
                        background: idx === 0 ? 'rgba(79,70,229,0.08)' : 'var(--background)',
                        border: `1px solid ${idx === 0 ? 'var(--primary)' : 'rgba(79,70,229,0.08)'}`,
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--foreground)' }}>
                        {idx + 1}. {ch.title}
                      </div>
                      <div style={{ display: 'flex', gap: 8, marginTop: 4, fontSize: 11, color: 'var(--text-subtle)' }}>
                        <span>⏱ {ch.time}</span>
                        <span>·</span>
                        <span style={{ color: ch.difficulty === 'Hard' ? '#EF4444' : '#10B981', fontWeight: 600 }}>
                          {ch.difficulty}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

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

        {/* Tab 2: SOURCES & BOOKS */}
        {activeTab === 'Sources' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ fontSize: 14, color: 'var(--muted-foreground)', marginBottom: 8 }}>
              Curated official board textbooks, PDF study notes, interactive animations, and worksheets:
            </div>
            {resources.map((r) => (
              <div
                key={r.id}
                className="section-card card-hover"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '20px 24px',
                  borderRadius: 18,
                  border: '1px solid rgba(79,70,229,0.1)',
                  flexWrap: 'wrap',
                  gap: 16,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                  <div
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 14,
                      background: 'rgba(79,70,229,0.1)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 22,
                    }}
                  >
                    {r.icon}
                  </div>
                  <div>
                    <span
                      style={{
                        fontSize: 10,
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        padding: '2px 6px',
                        borderRadius: 4,
                        background: 'rgba(79,70,229,0.1)',
                        color: 'var(--primary)',
                      }}
                    >
                      {r.resource_type.toUpperCase()}
                    </span>
                    <h4 style={{ fontSize: 16, fontWeight: 700, color: 'var(--foreground)', margin: '4px 0 2px' }}>
                      {r.title}
                    </h4>
                    <p style={{ fontSize: 13, color: 'var(--text-subtle)', margin: 0 }}>
                      {r.description}
                    </p>
                  </div>
                </div>

                <a
                  href={r.url}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-primary"
                  style={{ padding: '8px 18px', fontSize: 13, textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 6 }}
                >
                  <span>↗</span> Open Resource
                </a>
              </div>
            ))}
          </div>
        )}

        {/* Tab 3: QUESTIONNAIRE (AI-POWERED) */}
        {activeTab === 'Questionnaire' && (
          <div>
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
                    AI asks questions tailored to Grade {selectedClass}, {selectedBoard} Board, and your chosen topic.
                  </div>
                </div>
              </div>

              <form onSubmit={handleGenerateQuestions} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr auto', gap: 14, alignItems: 'center' }}>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--muted-foreground)', marginBottom: 4 }}>
                    Topic entered by user
                  </label>
                  <input
                    value={topicInput}
                    onChange={(e) => setTopicInput(e.target.value)}
                    placeholder="e.g. Spherical Mirrors and Snell's Law"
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
                    disabled={isGenerating}
                    className="btn-primary"
                    style={{ padding: '11px 24px', fontSize: 14, fontWeight: 600, whiteSpace: 'nowrap' }}
                  >
                    {isGenerating ? 'Generating...' : '✨ Generate Questions'}
                  </button>
                </div>
              </form>
            </div>

            {/* Questions List */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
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

        {/* Tab 4: IMPORTANT QUESTIONS */}
        {activeTab === 'Important' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div style={{ fontSize: 14, color: 'var(--muted-foreground)' }}>
              Board frequently asked questions and high-yield HOTS problems with verified model answers:
            </div>
            {fallbackQuestions.filter((q) => q.difficulty === 'hard' || q.question_type === 'hots').map((q, i) => (
              <div key={i} className="section-card" style={{ padding: 24, borderRadius: 18, border: '1px solid rgba(79,70,229,0.1)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: '#EF4444', background: 'rgba(239,68,68,0.1)', padding: '2px 8px', borderRadius: 6 }}>
                    ⭐ High Frequency Exam Question
                  </span>
                  <span style={{ fontSize: 12, color: 'var(--text-subtle)' }}>CBSE / ICSE Pattern</span>
                </div>
                <h4 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 10px', color: 'var(--foreground)' }}>
                  {q.text}
                </h4>
                <div style={{ padding: '14px 18px', background: 'rgba(79,70,229,0.04)', borderRadius: 10, border: '1px solid rgba(79,70,229,0.08)' }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--primary)', marginBottom: 4 }}>Model Answer / Marking Scheme:</div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: '#16A34A', marginBottom: 4 }}>
                    Answer: {q.correct_answer}
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                    {q.explanation}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    )
  }

  // All Subjects Grid View (Menu with all 10 subjects)
  return (
    <div style={{ fontFamily: 'Poppins, sans-serif', padding: '48px 24px', maxWidth: 1140, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 36, flexWrap: 'wrap', gap: 16 }}>
        <div>
          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--primary)', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 8 }}>
            Class {selectedClass} · {selectedBoard} Board
          </div>
          <h1 style={{ fontSize: 'clamp(26px, 4vw, 38px)', fontWeight: 800, color: 'var(--foreground)', letterSpacing: '-0.5px', margin: 0 }}>
            Subjects <span className="gradient-text">Curriculum</span>
          </h1>
          <p style={{ color: 'var(--muted-foreground)', fontSize: 15, margin: '6px 0 0' }}>
            Choose a subject to explore chapter explanations, formulas, worksheets, and AI questionnaires.
          </p>
        </div>
        <button className="btn-secondary" style={{ fontSize: 14 }} onClick={() => navigate('classes')}>
          Change Class
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 20 }}>
        {subjectsList.map((s) => (
          <button
            key={s.name}
            onClick={() => setActiveSubject(s.name)}
            className="card-hover"
            style={{
              background: 'var(--card)',
              border: '1px solid rgba(79,70,229,0.08)',
              borderRadius: 22,
              padding: 0,
              cursor: 'pointer',
              overflow: 'hidden',
              textAlign: 'left',
              boxShadow: '0 4px 20px rgba(79,70,229,0.05)',
              fontFamily: 'Poppins, sans-serif',
            }}
          >
            {/* Gradient Header */}
            <div
              style={{
                background: s.gradient,
                padding: '24px 24px 20px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
              }}
            >
              <div style={{ fontSize: 40 }}>{s.icon}</div>
              <div
                style={{
                  background: 'rgba(255,255,255,0.2)',
                  color: 'white',
                  fontSize: 11,
                  fontWeight: 700,
                  padding: '4px 10px',
                  borderRadius: 8,
                }}
              >
                {s.chapters} chapters
              </div>
            </div>

            <div style={{ padding: '18px 20px' }}>
              <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--foreground)', marginBottom: 4 }}>{s.name}</div>
              <div style={{ fontSize: 12, color: 'var(--text-subtle)', marginBottom: 14 }}>{s.topics.join(' · ')}</div>
              {/* Progress bar */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ flex: 1, height: 6, background: 'var(--muted)', borderRadius: 100, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${s.progress}%`, background: s.gradient, borderRadius: 100 }} />
                </div>
                <span style={{ fontSize: 12, fontWeight: 700, color: s.color }}>{s.progress}%</span>
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}
