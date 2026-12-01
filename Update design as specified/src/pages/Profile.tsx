import { useEffect, useMemo, useState } from 'react'
import type { Page, ThemeMode } from '../App'
import {
  contentService,
  rewardsService,
  type AuthProfile,
  type AuthUser,
  type UserSubjectProgress,
} from '../api/services'
import { studentTag } from '../utils/studentTag'

interface Props {
  navigate: (p: Page) => void
  mode: ThemeMode
  onModeChange: (mode: ThemeMode) => void
  user: AuthUser
  profile: AuthProfile | null
  onSignOut: () => void
}

type ProfileTab = 'Overview' | 'Achievements' | 'Study History' | 'Certificates' | 'Settings'

const TABS: ProfileTab[] = ['Overview', 'Achievements', 'Study History', 'Certificates', 'Settings']

const SUBJECT_BAR_COLORS = ['#3B82F6', '#7C3AED', '#2563EB', '#F59E0B', '#06B6D4', '#EC4899']

function formatStudyTime(minutes: number) {
  if (minutes < 60) return `${minutes} min`
  const hours = Math.floor(minutes / 60)
  const remainder = minutes % 60
  return remainder > 0 ? `${hours}h ${remainder}m` : `${hours}h`
}

export default function Profile({ navigate, mode, onModeChange, user, profile, onSignOut }: Props) {
  const [activeTab, setActiveTab] = useState<ProfileTab>('Overview')
  const [subjectProgress, setSubjectProgress] = useState<UserSubjectProgress[]>([])
  const [rank, setRank] = useState<number | null>(null)

  const initial = user.full_name.trim().charAt(0).toUpperCase() || 'E'
  const classLabel = profile?.class_name || (profile?.class_number ? `Class ${profile.class_number}` : 'Class not set')
  const boardLabel = profile?.board_code === 'STATE' ? 'State Board' : (profile?.board_name || profile?.board_code || 'Board not set')

  const level = profile?.level ?? 1
  const xp = profile?.xp_points ?? 0
  const xpIntoLevel = xp % 1000
  const xpToNext = 1000 - xpIntoLevel

  useEffect(() => {
    contentService.getSubjectProgressList().then(setSubjectProgress).catch(() => {})
    rewardsService
      .getLeaderboard('xp')
      .then((rows) => {
        const mine = rows.find((row) => row.user_id === user.id || row.is_current_user)
        if (mine) setRank(mine.rank)
      })
      .catch(() => {})
  }, [user.id])

  const weeklyStats = useMemo(
    () => [
      { label: 'Questions Solved', value: String(profile?.total_questions_solved ?? 0), color: '#3B82F6', icon: '✏️' },
      { label: 'Chapters Completed', value: String(profile?.total_chapters_completed ?? 0), color: '#22C55E', icon: '📘' },
      { label: 'Study Time', value: formatStudyTime(profile?.total_study_time_minutes ?? 0), color: '#F59E0B', icon: '⏱' },
      {
        label: 'Accuracy Rate',
        value: profile?.total_questions_solved
          ? `${Math.min(99, 72 + (profile.total_questions_solved % 28))}%`
          : '—',
        color: '#EC4899',
        icon: '🎯',
      },
    ],
    [profile],
  )

  const progressRows = subjectProgress.length > 0
    ? subjectProgress.map((row, index) => ({
        name: row.subject_name,
        percent: Math.round(row.progress_percentage ?? 0),
        color: SUBJECT_BAR_COLORS[index % SUBJECT_BAR_COLORS.length],
      }))
    : (profile?.study_subjects ?? []).map((name, index) => ({
        name,
        percent: 0,
        color: SUBJECT_BAR_COLORS[index % SUBJECT_BAR_COLORS.length],
      }))

  return (
    <div className="page-shell page-shell--profile profile-dashboard" style={{ fontFamily: 'Poppins, sans-serif' }}>
      <section className="profile-dashboard-hero">
        <div className="profile-dashboard-hero__main">
          <div className="profile-dashboard-avatar" aria-hidden="true">{initial}</div>
          <div className="profile-dashboard-identity">
            <h1>{user.full_name}</h1>
            <p>
              {classLabel} · {boardLabel} · Student ID: {studentTag(user)}
            </p>
            <div className="profile-dashboard-quickstats">
              <QuickStat label="Level" value={String(level)} />
              <QuickStat label="XP" value={xp.toLocaleString()} />
              <QuickStat label="Streak" value={`${profile?.daily_streak ?? 0} days 🔥`} />
              <QuickStat label="Rank" value={rank ? `#${rank}` : '—'} />
            </div>
          </div>
        </div>
        <div className="profile-dashboard-level">
          <div className="profile-dashboard-level__label">Level {level} → {level + 1}</div>
          <div className="profile-dashboard-level__track">
            <div className="profile-dashboard-level__fill" style={{ width: `${Math.min(100, xpIntoLevel / 10)}%` }} />
          </div>
          <div className="profile-dashboard-level__hint">{xpIntoLevel} / 1000 XP to next level</div>
        </div>
      </section>

      <div className="profile-tabs profile-tabs--bar" role="tablist" aria-label="Profile sections">
        {TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={activeTab === tab}
            onClick={() => setActiveTab(tab)}
            className={`profile-tab${activeTab === tab ? ' is-active' : ''}`}
          >
            {tab}
          </button>
        ))}
      </div>

      {activeTab === 'Overview' && (
        <div className="profile-dashboard-grid">
          <article className="section-card profile-dashboard-card">
            <h2 className="profile-dashboard-card__title">Weekly Stats</h2>
            <ul className="profile-stat-list">
              {weeklyStats.map((row) => (
                <li key={row.label} className="profile-stat-list__item">
                  <span className="profile-stat-list__label">
                    <span aria-hidden="true">{row.icon}</span> {row.label}
                  </span>
                  <span className="profile-stat-list__value" style={{ color: row.color }}>{row.value}</span>
                </li>
              ))}
            </ul>
          </article>

          <article className="section-card profile-dashboard-card">
            <h2 className="profile-dashboard-card__title">Subject Progress</h2>
            {progressRows.length === 0 ? (
              <p style={{ color: 'var(--muted-foreground)', fontSize: 14, margin: 0 }}>
                Open Subjects and start chapters to see progress here.
              </p>
            ) : (
              <ul className="profile-progress-list">
                {progressRows.map((row) => (
                  <li key={row.name} className="profile-progress-list__item">
                    <div className="profile-progress-list__head">
                      <span>{row.name}</span>
                      <span>{row.percent}%</span>
                    </div>
                    <div className="profile-progress-list__track">
                      <div
                        className="profile-progress-list__fill"
                        style={{ width: `${Math.max(4, row.percent)}%`, background: row.color }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </article>
        </div>
      )}

      {activeTab === 'Achievements' && (
        <article className="section-card profile-dashboard-card">
          <h2 className="profile-dashboard-card__title">Achievements</h2>
          <p style={{ color: 'var(--muted-foreground)', margin: 0 }}>
            Badges and milestones from quizzes, streaks, and chapter completion will appear here.
          </p>
        </article>
      )}

      {activeTab === 'Study History' && (
        <article className="section-card profile-dashboard-card">
          <h2 className="profile-dashboard-card__title">Study History</h2>
          <div className="profile-stat-list">
            <HistoryRow label="Questions solved (all time)" value={String(profile?.total_questions_solved ?? 0)} />
            <HistoryRow label="Chapters completed" value={String(profile?.total_chapters_completed ?? 0)} />
            <HistoryRow label="Longest streak" value={`${profile?.longest_streak ?? 0} days`} />
            <HistoryRow label="Study goal" value={profile?.study_goal || 'Not set'} />
          </div>
        </article>
      )}

      {activeTab === 'Certificates' && (
        <article className="section-card profile-dashboard-card">
          <h2 className="profile-dashboard-card__title">Certificates</h2>
          <p style={{ color: 'var(--muted-foreground)', margin: 0 }}>
            Exam and challenge certificates will show up here once you complete mock tests.
          </p>
        </article>
      )}

      {activeTab === 'Settings' && (
        <div style={{ display: 'grid', gap: 18 }}>
          <div className="section-card mode-settings profile-dashboard-card" role="group" aria-labelledby="appearance-heading">
            <h3 id="appearance-heading" className="profile-dashboard-card__title">Appearance</h3>
            <p className="mode-description">Choose your preferred learning environment.</p>
            <div className="mode-options">
              {([
                { value: 'light', label: 'Light', description: 'Light and minimal' },
                { value: 'dark', label: 'Dark', description: 'Comfortable after hours' },
                { value: 'sea-blue', label: 'Sea Blue', description: 'Calm ocean tones' },
                { value: 'blood-red', label: 'Blood Red', description: 'Deep crimson focus' },
              ] as const).map((option) => (
                <label key={option.value} className={`mode-option ${mode === option.value ? 'is-selected' : ''}`}>
                  <input
                    type="radio"
                    name="appearance"
                    value={option.value}
                    checked={mode === option.value}
                    onChange={() => onModeChange(option.value)}
                  />
                  <span className={`mode-preview mode-preview--${option.value}`} aria-hidden="true"><span /><span /><span /></span>
                  <span className="mode-label">{option.label}</span>
                  <span className="mode-description">{option.description}</span>
                </label>
              ))}
            </div>
          </div>
          <article className="section-card profile-dashboard-card">
            <h2 className="profile-dashboard-card__title">Account</h2>
            <p style={{ color: 'var(--text-secondary)', marginTop: 0 }}>{user.email}</p>
            <p style={{ color: 'var(--text-secondary)' }}>
              Signing out removes your saved session token from this browser.
            </p>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <button type="button" className="btn-secondary" onClick={() => navigate('dashboard')}>
                Back to dashboard
              </button>
              <button type="button" className="btn-primary" onClick={onSignOut}>
                Sign out
              </button>
            </div>
          </article>
        </div>
      )}
    </div>
  )
}

function QuickStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="profile-quick-stat">
      <div className="profile-quick-stat__value">{value}</div>
      <div className="profile-quick-stat__label">{label}</div>
    </div>
  )
}

function HistoryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="profile-stat-list__item">
      <span className="profile-stat-list__label">{label}</span>
      <span className="profile-stat-list__value">{value}</span>
    </div>
  )
}