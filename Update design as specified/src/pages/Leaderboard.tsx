import { useEffect, useState } from 'react'
import type { Page } from '../App'
import { rewardsService, type LeaderboardEntry } from '../api/services'

interface Props {
  navigate: (p: Page) => void
}

const avatarColors = ['var(--primary)', '#7C3AED', '#2563EB', '#059669', '#DC2626', '#D97706', '#DB2777', '#0891B2']

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .map((part) => part.charAt(0))
    .join('')
    .slice(0, 2)
    .toUpperCase() || '?'
}

function rankBadge(rank: number) {
  if (rank === 1) return '🥇'
  if (rank === 2) return '🥈'
  if (rank === 3) return '🥉'
  return ''
}

function metricValue(entry: LeaderboardEntry, tab: 'xp' | 'coins' | 'streak') {
  if (tab === 'coins') return `${entry.coins.toLocaleString()} 🪙`
  if (tab === 'streak') return `${entry.daily_streak} days 🔥`
  return `${entry.xp_points.toLocaleString()} XP`
}

export default function Leaderboard({ navigate }: Props) {
  const [tab, setTab] = useState<'xp' | 'coins' | 'streak'>('xp')
  const [rows, setRows] = useState<LeaderboardEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    setLoading(true)
    rewardsService
      .getLeaderboard(tab, 5)
      .then((data) => {
        setRows(data)
        setError('')
      })
      .catch((err: Error) => setError(err.message || 'Could not load leaderboard.'))
      .finally(() => setLoading(false))
  }, [tab])

  const top3 = rows.slice(0, 3)
  const rest = rows.slice(3)

  const podiumOrder = [top3[1], top3[0], top3[2]]

  return (
    <div className="page-shell page-shell--narrow" style={{ fontFamily: 'Poppins, sans-serif' }}>
      <div style={{ textAlign: 'center', marginBottom: 40 }}>
        <h1 style={{ fontSize: 'clamp(28px, 4vw, 42px)', fontWeight: 800, color: 'var(--foreground)', letterSpacing: '-0.5px', marginBottom: 10 }}>
          🏆 <span className="gradient-text">Leaderboard</span>
        </h1>
        <p style={{ color: 'var(--muted-foreground)', fontSize: 16 }}>
          Live rankings from student profiles — top 5 by {tab === 'xp' ? 'XP' : tab === 'coins' ? 'coins' : 'streak'}.
        </p>
      </div>

      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 32 }}>
        <div style={{ display: 'flex', gap: 4, background: 'var(--card)', padding: 5, borderRadius: 12, border: '1px solid rgba(79,70,229,0.1)' }}>
          {([['xp', '⚡ XP'], ['coins', '🪙 Coins'], ['streak', '🔥 Streak']] as const).map(([t, label]) => (
            <button key={t} onClick={() => setTab(t)} style={{
              background: tab === t ? 'var(--primary)' : 'transparent',
              color: tab === t ? 'white' : 'var(--muted-foreground)',
              border: 'none', borderRadius: 9, padding: '7px 16px',
              fontFamily: 'Poppins, sans-serif', fontWeight: 600, fontSize: 13, cursor: 'pointer', transition: 'all 0.2s',
            }}>{label}</button>
          ))}
        </div>
      </div>

      {loading && (
        <p style={{ textAlign: 'center', color: 'var(--muted-foreground)' }}>Loading rankings…</p>
      )}
      {error && (
        <p style={{ textAlign: 'center', color: '#dc2626', fontWeight: 600 }}>{error}</p>
      )}

      {!loading && !error && rows.length === 0 && (
        <div className="section-card" style={{ textAlign: 'center', padding: 32 }}>
          <p style={{ color: 'var(--muted-foreground)', margin: 0 }}>
            No student profiles on the board yet. Complete sign-up and earn XP to appear here.
          </p>
        </div>
      )}

      {rows.length > 0 && (
        <>
          {top3.length > 0 && (
            <div className="leaderboard-podium">
              {podiumOrder.map((student, index) => {
                if (!student) {
                  return (
                    <div key={`empty-${index}`} className="section-card" style={{ textAlign: 'center', padding: '24px 16px', opacity: 0.35 }} />
                  )
                }
                const isFirst = student.rank === 1
                const card = isFirst ? (
                  <div style={{
                    background: 'linear-gradient(135deg, var(--primary), #7C3AED)', borderRadius: 22,
                    padding: '32px 16px', textAlign: 'center',
                    boxShadow: '0 12px 40px rgba(79,70,229,0.35)',
                  }} className="card-hover">
                    <div style={{ fontSize: 36, marginBottom: 4 }}>{student.rank === 1 ? '👑' : rankBadge(student.rank)}</div>
                    <div style={{
                      width: 60, height: 60, borderRadius: '50%', margin: '0 auto 12px',
                      background: 'rgba(255,255,255,0.2)', border: '3px solid rgba(255,255,255,0.5)',
                      color: 'white', fontWeight: 800, fontSize: 18,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>{initials(student.full_name)}</div>
                    <div style={{ fontWeight: 800, fontSize: 15, color: 'white', marginBottom: 2 }}>
                      {student.is_current_user ? 'You' : student.full_name}
                    </div>
                    <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.7)', marginBottom: 10 }}>{student.class_name || 'Student'}</div>
                    <div style={{ fontSize: 18, fontWeight: 800, color: 'white' }}>{metricValue(student, tab)}</div>
                  </div>
                ) : (
                  <div className="section-card card-hover" style={{ textAlign: 'center', padding: '24px 16px' }}>
                    <div style={{ fontSize: 32, marginBottom: 4 }}>{rankBadge(student.rank) || `#${student.rank}`}</div>
                    <div style={{
                      width: 52, height: 52, borderRadius: '50%', margin: '0 auto 12px',
                      background: avatarColors[(student.rank - 1) % avatarColors.length], color: 'white', fontWeight: 800, fontSize: 16,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>{initials(student.full_name)}</div>
                    <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--foreground)', marginBottom: 2 }}>
                      {student.is_current_user ? 'You' : student.full_name}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-subtle)', marginBottom: 8 }}>{student.class_name || 'Student'}</div>
                    <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--primary)' }}>{metricValue(student, tab)}</div>
                  </div>
                )
                return <div key={student.user_id}>{card}</div>
              })}
            </div>
          )}

          {rest.length > 0 && (
            <div className="section-card" style={{ padding: 0, overflow: 'hidden' }}>
              {rest.map((student, i) => (
                <div key={student.user_id} style={{
                  display: 'flex', alignItems: 'center', gap: 16, padding: '16px 24px',
                  borderBottom: i < rest.length - 1 ? '1px solid rgba(79,70,229,0.07)' : 'none',
                  background: student.is_current_user ? 'rgba(79,70,229,0.04)' : 'transparent',
                }}>
                  <div style={{ width: 28, textAlign: 'center', fontWeight: 700, fontSize: 15, color: 'var(--text-subtle)', flexShrink: 0 }}>
                    {rankBadge(student.rank) || `#${student.rank}`}
                  </div>
                  <div style={{
                    width: 40, height: 40, borderRadius: '50%', flexShrink: 0,
                    background: student.is_current_user ? 'linear-gradient(135deg, var(--primary), var(--secondary))' : avatarColors[i % avatarColors.length],
                    color: 'white', fontWeight: 700, fontSize: 13,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>{initials(student.full_name)}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: student.is_current_user ? 700 : 600, fontSize: 15, color: student.is_current_user ? 'var(--primary)' : 'var(--foreground)' }}>
                      {student.is_current_user ? 'You' : student.full_name}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-subtle)' }}>
                      {student.class_name || 'Student'} · {student.daily_streak} day streak
                    </div>
                  </div>
                  <div style={{ fontSize: 16, fontWeight: 800, color: student.is_current_user ? 'var(--primary)' : 'var(--text-secondary)' }}>
                    {metricValue(student, tab)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      <div style={{ textAlign: 'center', marginTop: 28 }}>
        <button className="btn-primary" onClick={() => navigate('daily-challenge')}>
          🚀 Earn more XP
        </button>
      </div>
    </div>
  )
}