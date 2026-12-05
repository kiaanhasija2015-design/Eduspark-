import { useEffect, useMemo, useState } from 'react'
import type { Page } from '../App'
import {
  rewardsService,
  type AuthProfile,
  type AuthUser,
  type DashboardPayload,
} from '../api/services'

interface Props {
  navigate: (p: Page) => void
  user: AuthUser
  profile: AuthProfile | null
  profileVersion?: string
}

const SUBJECT_COLORS = ['var(--primary)', '#7C3AED', '#2563EB', '#DC2626', '#F59E0B', '#06B6D4']
const SUBJECT_ICONS: Record<string, string> = {
  Mathematics: '📐',
  Physics: '🔬',
  Chemistry: '🔬',
  Biology: '🔬',
  Science: '🔬',
  English: '📚',
  History: '🏛️',
  Geography: '🌍',
  Economics: '📊',
  'Computer Science': '💻',
}

function greeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

function formatStudyTime(minutes: number) {
  if (minutes < 60) return `${minutes} min`
  const hours = Math.floor(minutes / 60)
  const remainder = minutes % 60
  if (remainder === 0) return `${hours}h`
  return `${hours}h ${remainder}m`
}

function rankBadge(rank: number) {
  if (rank === 1) return '🥇'
  if (rank === 2) return '🥈'
  if (rank === 3) return '🥉'
  return ''
}

function subjectIcon(name: string) {
  return SUBJECT_ICONS[name] || '📚'
}

function formatChallengeTime(seconds: number) {
  const minutes = Math.max(1, Math.round(seconds / 60))
  return `${minutes} minute${minutes === 1 ? '' : 's'}`
}

export default function Dashboard({ navigate, user, profile, profileVersion }: Props) {
  const [data, setData] = useState<DashboardPayload | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [activeTab, setActiveTab] = useState<'week' | 'month'>('week')

  useEffect(() => {
    setLoading(true)
    rewardsService
      .getDashboard()
      .then((payload) => {
        setData(payload)
        setError('')
      })
      .catch((err: Error) => setError(err.message || 'Could not load your dashboard.'))
      .finally(() => setLoading(false))
  }, [profileVersion])

  const performance = useMemo(() => {
    if (!data) return []
    return activeTab === 'week' ? data.performance.week : data.performance.month
  }, [activeTab, data])

  const maxXP = Math.max(1, ...performance.map((point) => point.xp))
  const todayHighlight = performance.length > 0 ? performance[performance.length - 1].label : ''

  const fallbackName = user.full_name.trim().split(' ', 1)[0] || 'Student'
  const firstName = data?.user.first_name || fallbackName
  const classLabel = data?.profile.class_label
    || (profile?.class_name ? profile.class_name : profile?.class_number ? `Class ${profile.class_number}` : 'Class not set')
  const boardLabel = data?.profile.board_label
    || (profile?.board_code === 'STATE' ? 'State Board' : profile?.board_name || profile?.board_code || 'Board not set')
  const streak = data?.stats.daily_streak ?? profile?.daily_streak ?? 0

  if (loading) {
    return (
      <div className="page-shell" style={{ fontFamily: 'Poppins, sans-serif' }}>
        <p style={{ color: 'var(--muted-foreground)' }}>Loading your dashboard…</p>
      </div>
    )
  }

  const stats = data?.stats
  const goal = data?.daily_goal
  const challenge = data?.daily_challenge

  return (
    <div className="page-shell" style={{ fontFamily: 'Poppins, sans-serif' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 32, flexWrap: 'wrap', gap: 16 }}>
        <div>
          <div style={{ fontSize: 14, color: 'var(--muted-foreground)', fontWeight: 500, marginBottom: 4 }}>
            {greeting()}, {firstName} 👋 · Welcome to EduSpark
          </div>
          <h1 style={{ fontSize: 28, fontWeight: 800, color: 'var(--foreground)', letterSpacing: '-0.5px', margin: 0 }}>
            Your Dashboard
          </h1>
          <p style={{ color: 'var(--muted-foreground)', fontSize: 14, marginTop: 4 }}>
            {classLabel} · {boardLabel} · {streak}-day streak {streak > 0 ? '🔥' : ''}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <button
            className="btn-secondary"
            style={{ fontSize: 14, padding: '10px 18px' }}
            onClick={() => navigate('quiz')}
          >
            📋 Take Quiz
          </button>
          <button
            className="btn-primary"
            style={{ fontSize: 14, padding: '10px 18px' }}
            onClick={() => navigate('ai-tutor')}
          >
            🤖 AI Tutor
          </button>
        </div>
      </div>

      {error && (
        <p style={{ color: '#dc2626', marginBottom: 16, fontWeight: 600 }}>{error}</p>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 28 }}>
        {[
          { label: 'XP Points', value: (stats?.xp_points ?? profile?.xp_points ?? 0).toLocaleString(), icon: '⚡', color: 'var(--primary)', bg: 'rgba(79,70,229,0.08)' },
          { label: 'Coins', value: (stats?.coins ?? profile?.coins ?? 0).toLocaleString(), icon: '🪙', color: '#F59E0B', bg: 'rgba(245,158,11,0.08)' },
          { label: 'Day Streak', value: String(streak), icon: '🔥', color: '#EF4444', bg: 'rgba(239,68,68,0.08)' },
          { label: 'Study Time', value: formatStudyTime(stats?.total_study_time_minutes ?? profile?.total_study_time_minutes ?? 0), icon: '⏱️', color: '#22C55E', bg: 'rgba(34,197,94,0.08)' },
        ].map((s) => (
          <div
            key={s.label}
            className="section-card card-hover"
            style={{ display: 'flex', alignItems: 'center', gap: 16 }}
          >
            <div style={{
              width: 50, height: 50, borderRadius: 14,
              background: s.bg,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 24, flexShrink: 0,
            }}>{s.icon}</div>
            <div>
              <div style={{ fontSize: 22, fontWeight: 800, color: s.color, letterSpacing: '-0.5px' }}>{s.value}</div>
              <div style={{ fontSize: 13, color: 'var(--muted-foreground)', fontWeight: 500 }}>{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="section-card" style={{ marginBottom: 28 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: 16, color: 'var(--foreground)' }}>Daily Goal</div>
            <div style={{ fontSize: 13, color: 'var(--muted-foreground)' }}>
              {goal?.earned_xp ?? 0} / {goal?.goal_xp ?? profile?.daily_xp_goal ?? 100} XP earned today
            </div>
          </div>
          <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--primary)' }}>{goal?.progress_percent ?? 0}%</div>
        </div>
        <div style={{ height: 10, background: 'var(--muted)', borderRadius: 100, overflow: 'hidden' }}>
          <div style={{
            height: '100%', width: `${goal?.progress_percent ?? 0}%`,
            background: 'linear-gradient(90deg, var(--primary), #8B5CF6)',
            borderRadius: 100,
            transition: 'width 1s ease',
          }} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8 }}>
          <span style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>
            {(goal?.remaining_xp ?? 0) > 0 ? '🌅 Keep going, you\'re doing great!' : '🎉 Daily goal reached!'}
          </span>
          <span style={{ fontSize: 12, color: 'var(--primary)', fontWeight: 600 }}>
            {(goal?.remaining_xp ?? 0) > 0 ? `${goal?.remaining_xp} XP to go` : 'Goal complete'}
          </span>
        </div>
      </div>

      <div className="dashboard-layout">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div className="section-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <div>
                <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--foreground)', margin: 0 }}>Performance</h3>
                <p style={{ fontSize: 13, color: 'var(--muted-foreground)', margin: '2px 0 0' }}>XP earned per day</p>
              </div>
              <div style={{ display: 'flex', gap: 4 }}>
                {(['week', 'month'] as const).map((t) => (
                  <button key={t} onClick={() => setActiveTab(t)} style={{
                    background: activeTab === t ? 'var(--primary)' : 'transparent',
                    color: activeTab === t ? 'white' : 'var(--muted-foreground)',
                    border: activeTab === t ? 'none' : '1px solid var(--border)',
                    borderRadius: 8, padding: '5px 14px',
                    fontFamily: 'Poppins, sans-serif', fontWeight: 600, fontSize: 13, cursor: 'pointer',
                    transition: 'all 0.2s',
                  }}>{t === 'week' ? 'This Week' : 'This Month'}</button>
                ))}
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 140 }}>
              {performance.map((point) => (
                <div key={`${point.date}-${point.label}`} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                  <div style={{ position: 'relative', width: '100%', height: 110, display: 'flex', alignItems: 'flex-end' }}>
                    <div
                      title={`${point.xp} XP`}
                      style={{
                        width: '100%',
                        height: `${Math.max(4, (point.xp / maxXP) * 100)}%`,
                        background: point.label === todayHighlight && activeTab === 'week'
                          ? 'linear-gradient(180deg, var(--primary), var(--secondary))'
                          : 'rgba(79,70,229,0.2)',
                        borderRadius: '6px 6px 0 0',
                        transition: 'all 0.3s',
                      }}
                    />
                  </div>
                  <span style={{ fontSize: 11, color: 'var(--text-subtle)', fontWeight: 500 }}>{point.label}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="section-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--foreground)', margin: 0 }}>Continue Learning</h3>
              <button onClick={() => navigate('subjects')} style={{
                background: 'none', border: 'none', color: 'var(--primary)', fontFamily: 'Poppins, sans-serif',
                fontWeight: 600, fontSize: 14, cursor: 'pointer',
              }}>View All →</button>
            </div>
            {(data?.continue_learning.length ?? 0) === 0 ? (
              <p style={{ color: 'var(--muted-foreground)', margin: 0, fontSize: 14 }}>
                Open Subjects and start a chapter to see progress here.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {data?.continue_learning.map((row, index) => {
                  const color = SUBJECT_COLORS[index % SUBJECT_COLORS.length]
                  return (
                    <div key={`${row.subject_name}-${row.chapter_title}`} className="card-hover learn-row" onClick={() => navigate('subjects')}>
                      <div style={{
                        width: 44, height: 44, borderRadius: 12,
                        background: `${color}15`, display: 'flex',
                        alignItems: 'center', justifyContent: 'center', fontSize: 22, flexShrink: 0,
                      }}>{subjectIcon(row.subject_name)}</div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div className="learn-row__title">{row.subject_name}</div>
                        <div className="learn-row__chapter">{row.chapter_title}</div>
                        <div style={{ height: 5, background: 'var(--muted)', borderRadius: 100, marginTop: 8, overflow: 'hidden' }}>
                          <div style={{ height: '100%', width: `${Math.max(4, row.progress_percentage)}%`, background: color, borderRadius: 100 }} />
                        </div>
                      </div>
                      <div style={{ fontSize: 13, fontWeight: 700, color, flexShrink: 0 }}>{row.progress_percentage}%</div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          <div className="section-card">
            <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--foreground)', marginBottom: 16 }}>Upcoming Exams</h3>
            {(data?.upcoming_tests.length ?? 0) === 0 ? (
              <p style={{ color: 'var(--muted-foreground)', margin: 0, fontSize: 14 }}>
                No mock tests for your class and board yet. Check Exams when new papers are added.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {data?.upcoming_tests.map((exam, index) => {
                  const color = SUBJECT_COLORS[index % SUBJECT_COLORS.length]
                  return (
                    <div key={exam.id} style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      padding: '12px 16px', borderRadius: 12, background: `${color}08`,
                      border: `1px solid ${color}20`,
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div style={{ width: 8, height: 8, borderRadius: '50%', background: color, flexShrink: 0 }} />
                        <div>
                          <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--foreground)' }}>{exam.subject}</div>
                          <div style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>{exam.title}</div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate('exam-prep')}
                        style={{
                          background: color, color: 'white', fontSize: 12, fontWeight: 700,
                          padding: '4px 10px', borderRadius: 8, border: 'none', cursor: 'pointer',
                          fontFamily: 'Poppins, sans-serif',
                        }}
                      >
                        {exam.duration_minutes} min
                      </button>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div style={{
            background: 'linear-gradient(135deg, var(--primary), #7C3AED)',
            borderRadius: 20, padding: '24px',
            position: 'relative', overflow: 'hidden',
          }}>
            <div style={{ position: 'absolute', right: -10, top: -10, fontSize: 80, opacity: 0.15 }}>🏆</div>
            <div style={{ position: 'relative', zIndex: 1 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'rgba(255,255,255,0.7)', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 8 }}>
                Today&apos;s Challenge
              </div>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: 'white', margin: '0 0 8px' }}>
                {challenge?.title || 'Daily Challenge'}
              </h3>
              <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.75)', margin: '0 0 16px', lineHeight: 1.5 }}>
                {challenge
                  ? `${challenge.description} · ${challenge.question_count} questions · ${formatChallengeTime(challenge.time_limit_seconds)} · +${challenge.xp_bonus} XP`
                  : 'Open Daily Challenge to generate a quiz for your subjects.'}
              </p>
              <button
                className="btn-primary"
                style={{ background: 'var(--card)', color: 'var(--primary)', boxShadow: 'none', fontSize: 13, padding: '9px 18px', width: '100%' }}
                onClick={() => navigate('daily-challenge')}
              >
                Start Challenge →
              </button>
            </div>
          </div>

          <div className="section-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--foreground)', margin: 0 }}>Leaderboard</h3>
              <button onClick={() => navigate('leaderboard')} style={{
                background: 'none', border: 'none', color: 'var(--primary)',
                fontFamily: 'Poppins, sans-serif', fontWeight: 600, fontSize: 13, cursor: 'pointer',
              }}>See All →</button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {(data?.leaderboard ?? []).map((student) => (
                <div key={student.user_id} style={{
                  display: 'flex', alignItems: 'center', gap: 12,
                  padding: '10px 12px', borderRadius: 12,
                  background: student.is_current_user ? 'rgba(79,70,229,0.08)' : 'transparent',
                  border: student.is_current_user ? '1px solid rgba(79,70,229,0.2)' : '1px solid transparent',
                }}>
                  <span style={{ fontSize: 18, width: 28, textAlign: 'center' }}>
                    {rankBadge(student.rank) || `#${student.rank}`}
                  </span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: student.is_current_user ? 700 : 500, color: student.is_current_user ? 'var(--primary)' : 'var(--foreground)' }}>
                      {student.is_current_user ? 'You' : student.full_name}
                    </div>
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--primary)' }}>
                    {student.xp_points.toLocaleString()} XP
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="section-card">
            <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--foreground)', marginBottom: 16 }}>Achievements</h3>
            {(data?.achievements.length ?? 0) === 0 ? (
              <p style={{ color: 'var(--muted-foreground)', margin: 0, fontSize: 14 }}>
                Earn badges by keeping your streak and completing quizzes.
              </p>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                {data?.achievements.map((badge) => (
                  <div key={badge.title} style={{
                    padding: '14px 12px', borderRadius: 14, textAlign: 'center',
                    background: `${badge.color}10`, border: `1px solid ${badge.color}25`,
                  }}>
                    <div style={{ fontSize: 26, marginBottom: 6 }}>{badge.icon}</div>
                    <div style={{ fontSize: 12, fontWeight: 600, color: badge.color }}>{badge.title}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}