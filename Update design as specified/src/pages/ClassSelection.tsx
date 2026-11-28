import { useCallback, useEffect, useState } from 'react'
import type { Page } from '../App'
import type { AuthProfile } from '../api/services'
import { curriculumService, type Subject } from '../api/services'
import SubjectCatalogGrid from '../components/SubjectCatalogGrid'

interface Props {
  navigate: (p: Page) => void
  profile: AuthProfile | null
}

export default function ClassSelection({ navigate, profile }: Props) {
  const [subjects, setSubjects] = useState<Subject[]>([])
  const [classLabel, setClassLabel] = useState('')
  const [boardLabel, setBoardLabel] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const classNumber = profile?.class_number
  const classRoman = profile?.class_roman
  const stream = profile?.stream

  const load = useCallback(() => {
    setLoading(true)
    return curriculumService
      .getMyCurriculum()
      .then((data) => {
        setSubjects(data.subjects)
        setClassLabel(data.class_level.name)
        setBoardLabel(data.board.name === 'STATE' ? 'State Board' : data.board.name)
        setError(null)
      })
      .catch((err: Error) => {
        setError(err.message || 'Could not load your subjects.')
      })
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    let cancelled = false
    load().then(() => {
      if (cancelled) return
    })
    return () => { cancelled = true }
  }, [classNumber, profile?.board_code, stream, load])

  const displayClass = classRoman ? `Class ${classRoman}` : classLabel || (classNumber ? `Class ${classNumber}` : 'Your class')

  return (
    <div className="page-shell" style={{ fontFamily: 'Poppins, sans-serif', maxWidth: 1100 }}>
      <div style={{ textAlign: 'center', marginBottom: 40 }}>
        <button
          type="button"
          onClick={() => navigate('dashboard')}
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted-foreground)', fontSize: 14, fontFamily: 'Poppins, sans-serif', fontWeight: 500, marginBottom: 20 }}
        >
          ← Back to dashboard
        </button>
        <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--primary)', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 12 }}>
          Locked to your profile
        </div>
        <h1 style={{ fontSize: 'clamp(28px, 4vw, 44px)', fontWeight: 800, color: 'var(--foreground)', letterSpacing: '-1px', marginBottom: 10 }}>
          Your <span className="gradient-text">Class</span> subjects
        </h1>
        <p style={{ color: 'var(--muted-foreground)', fontSize: 16, maxWidth: 520, margin: '0 auto' }}>
          EduSpark shows only curriculum for <strong>{displayClass}</strong>
          {boardLabel ? ` · ${boardLabel}` : ''}
          {stream ? ` · ${stream}` : ''}. Track progress and mark subjects when you finish them.
        </p>
      </div>

      {loading && (
        <p style={{ textAlign: 'center', color: 'var(--muted-foreground)' }}>Loading subjects from your school profile…</p>
      )}
      {error && (
        <div className="form-alert" role="alert" style={{ maxWidth: 560, margin: '0 auto 24px' }}>{error}</div>
      )}

      {!loading && !error && subjects.length > 0 && (
        <SubjectCatalogGrid
          subjects={subjects}
          onSubjectsChange={setSubjects}
          onOpenSubject={() => navigate('subjects')}
          showNavigateHint
        />
      )}

      {!loading && !error && subjects.length === 0 && (
        <p style={{ textAlign: 'center', color: 'var(--muted-foreground)' }}>
          No subjects found. Run <code>seed_curriculum</code> on the backend or check your board in Profile.
        </p>
      )}
    </div>
  )
}