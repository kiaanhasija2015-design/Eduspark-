import { useMemo, useState } from 'react'
import type { Subject } from '../api/services'
import { contentService } from '../api/services'

export type SubjectFilter = 'all' | 'done' | 'not_done'

interface Props {
  subjects: Subject[]
  onOpenSubject?: (subject: Subject) => void
  onSubjectsChange?: (subjects: Subject[]) => void
  showNavigateHint?: boolean
}

const FILTERS: { id: SubjectFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'not_done', label: 'Not done' },
  { id: 'done', label: 'Marked done' },
]

export default function SubjectCatalogGrid({
  subjects,
  onOpenSubject,
  onSubjectsChange,
  showNavigateHint,
}: Props) {
  const [filter, setFilter] = useState<SubjectFilter>('all')
  const [busyId, setBusyId] = useState<number | null>(null)

  const filtered = useMemo(() => {
    if (filter === 'done') return subjects.filter((s) => s.is_marked_done)
    if (filter === 'not_done') return subjects.filter((s) => !s.is_marked_done)
    return subjects
  }, [filter, subjects])

  const toggleDone = async (subject: Subject, event: React.MouseEvent) => {
    event.stopPropagation()
    event.preventDefault()
    const next = !subject.is_marked_done
    setBusyId(subject.id)
    try {
      const updated = await contentService.setSubjectMarkedDone(subject.id, next)
      const merged = subjects.map((s) =>
        s.id === subject.id
          ? {
              ...s,
              is_marked_done: updated.is_marked_done,
              progress_percentage: updated.progress_percentage,
              marked_at: updated.marked_at,
              chapters_completed: updated.chapters_completed,
            }
          : s,
      )
      onSubjectsChange?.(merged)
    } catch {
      // Keep UI unchanged on failure
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div>
      <div className="subject-filter-bar" role="tablist" aria-label="Filter subjects">
        {FILTERS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={filter === item.id}
            className={`subject-filter${filter === item.id ? ' is-active' : ''}`}
            onClick={() => setFilter(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="subject-catalog-grid">
        {filtered.map((s) => {
          const progress = s.progress_percentage ?? 0
          const done = Boolean(s.is_marked_done)
          const CardTag = onOpenSubject ? 'button' : 'article'
          return (
            <CardTag
              key={s.id}
              type={onOpenSubject ? 'button' : undefined}
              className={`card-hover class-subject-card subject-catalog-card${done ? ' is-done' : ''}`}
              onClick={onOpenSubject ? () => onOpenSubject(s) : undefined}
              style={{ borderColor: `${s.color}33` }}
            >
              <div className="class-subject-card__head" style={{ background: s.gradient }}>
                <span style={{ fontSize: 28 }}>{s.icon}</span>
                <span className="subject-chapter-badge">{s.total_chapters} ch</span>
              </div>
              <div className="class-subject-card__body">
                <div className="subject-catalog-card__title-row">
                  <strong>{s.name}</strong>
                  {done && <span className="subject-done-pill">Marked done</span>}
                </div>
                <span>{s.description}</span>
                <div className="subject-progress-row">
                  <div className="subject-progress-track">
                    <div
                      className="subject-progress-fill"
                      style={{ width: `${progress}%`, background: s.gradient }}
                    />
                  </div>
                  <span className="subject-progress-pct" style={{ color: s.color }}>
                    {progress}%
                  </span>
                </div>
                <button
                  type="button"
                  className={`subject-mark-done${done ? ' is-done' : ''}`}
                  disabled={busyId === s.id}
                  onClick={(e) => toggleDone(s, e)}
                >
                  {busyId === s.id ? 'Saving…' : done ? 'Undo mark as done' : 'Mark as done'}
                </button>
                {showNavigateHint && onOpenSubject && (
                  <span className="subject-open-hint">Open subject →</span>
                )}
              </div>
            </CardTag>
          )
        })}
      </div>

      {filtered.length === 0 && (
        <p style={{ textAlign: 'center', color: 'var(--muted-foreground)', marginTop: 24 }}>
          No subjects in this filter. Try &quot;All&quot; or mark some as done.
        </p>
      )}
    </div>
  )
}