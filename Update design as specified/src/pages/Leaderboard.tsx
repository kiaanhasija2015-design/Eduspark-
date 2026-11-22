import { useState } from 'react'
import type { Page } from '../App'

interface Props {
  navigate: (p: Page) => void
}

const students = [
  { rank: 1, name: 'Aryan Sharma', class: 'Class 9', xp: 12450, coins: 3200, streak: 18, badge: '🥇', avatar: 'AS' },
  { rank: 2, name: 'Priya Mehta', class: 'Class 10', xp: 11820, coins: 2980, streak: 14, badge: '🥈', avatar: 'PM' },
  { rank: 3, name: 'Rahul Gupta', class: 'Class 8', xp: 10990, coins: 2750, streak: 21, badge: '🥉', avatar: 'RG' },
  { rank: 4, name: 'Sneha Nair', class: 'Class 9', xp: 10240, coins: 2400, streak: 12, badge: '', avatar: 'SN' },
  { rank: 5, name: 'Aditya Kumar', class: 'Class 10', xp: 9870, coins: 2100, streak: 9, badge: '', avatar: 'AK' },
  { rank: 6, name: 'Anjali Singh', class: 'Class 7', xp: 9340, coins: 1980, streak: 7, badge: '', avatar: 'AS' },
  { rank: 7, name: 'Rohan Verma', class: 'Class 8', xp: 8920, coins: 1840, streak: 11, badge: '', avatar: 'RV' },
  { rank: 8, name: 'You (Arjun)', class: 'Class 8', xp: 8740, coins: 1660, streak: 7, badge: '', avatar: 'YO', isUser: true },
  { rank: 9, name: 'Deepika Rao', class: 'Class 9', xp: 8120, coins: 1520, streak: 5, badge: '', avatar: 'DR' },
  { rank: 10, name: 'Vikram Joshi', class: 'Class 10', xp: 7840, coins: 1400, streak: 4, badge: '', avatar: 'VJ' },
]

const avatarColors = ['var(--primary)', '#7C3AED', '#2563EB', '#059669', '#DC2626', '#D97706', '#DB2777', '#0891B2']

export default function Leaderboard({ navigate }: Props) {
  const [tab, setTab] = useState<'xp' | 'coins' | 'streak'>('xp')
  const [period, setPeriod] = useState<'week' | 'month' | 'all'>('week')

  const sorted = [...students].sort((a, b) =>
    tab === 'xp' ? b.xp - a.xp : tab === 'coins' ? b.coins - a.coins : b.streak - a.streak
  )

  const getVal = (s: typeof students[0]) =>
    tab === 'xp' ? `${s.xp.toLocaleString()} XP`
      : tab === 'coins' ? `${s.coins.toLocaleString()} 🪙`
      : `${s.streak} days 🔥`

  const top3 = sorted.slice(0, 3)
  const rest = sorted.slice(3)

  return (
    <div style={{ fontFamily: 'Poppins, sans-serif', padding: '40px 24px', maxWidth: 900, margin: '0 auto' }}>
      <div style={{ textAlign: 'center', marginBottom: 40 }}>
        <h1 style={{ fontSize: 'clamp(28px, 4vw, 42px)', fontWeight: 800, color: 'var(--foreground)', letterSpacing: '-0.5px', marginBottom: 10 }}>
          🏆 <span className="gradient-text">Leaderboard</span>
        </h1>
        <p style={{ color: 'var(--muted-foreground)', fontSize: 16 }}>Top learners competing for glory. Where do you rank?</p>
      </div>

      {/* Period + Tab filters */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32, flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', gap: 4, background: 'var(--card)', padding: 5, borderRadius: 12, border: '1px solid rgba(79,70,229,0.1)' }}>
          {(['week', 'month', 'all'] as const).map(p => (
            <button key={p} onClick={() => setPeriod(p)} style={{
              background: period === p ? 'var(--primary)' : 'transparent',
              color: period === p ? 'white' : 'var(--muted-foreground)',
              border: 'none', borderRadius: 9, padding: '7px 16px',
              fontFamily: 'Poppins, sans-serif', fontWeight: 600, fontSize: 13, cursor: 'pointer', transition: 'all 0.2s',
            }}>{p === 'all' ? 'All Time' : p.charAt(0).toUpperCase() + p.slice(1)}</button>
          ))}
        </div>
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

      {/* Top 3 podium */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16, marginBottom: 28, alignItems: 'end' }}>
        {/* 2nd place */}
        <div className="section-card card-hover" style={{ textAlign: 'center', padding: '24px 16px', order: 0 }}>
          <div style={{ fontSize: 32, marginBottom: 4 }}>🥈</div>
          <div style={{
            width: 52, height: 52, borderRadius: '50%', margin: '0 auto 12px',
            background: avatarColors[1], color: 'white', fontWeight: 800, fontSize: 16,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>{top3[1]?.avatar}</div>
          <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--foreground)', marginBottom: 2 }}>{top3[1]?.name}</div>
          <div style={{ fontSize: 12, color: 'var(--text-subtle)', marginBottom: 8 }}>{top3[1]?.class}</div>
          <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--primary)' }}>{top3[1] && getVal(top3[1])}</div>
        </div>

        {/* 1st place - elevated */}
        <div style={{
          background: 'linear-gradient(135deg, var(--primary), #7C3AED)', borderRadius: 22,
          padding: '32px 16px', textAlign: 'center',
          boxShadow: '0 12px 40px rgba(79,70,229,0.35)', order: 1,
        }} className="card-hover">
          <div style={{ fontSize: 36, marginBottom: 4 }}>👑</div>
          <div style={{
            width: 60, height: 60, borderRadius: '50%', margin: '0 auto 12px',
            background: 'rgba(255,255,255,0.2)', border: '3px solid rgba(255,255,255,0.5)',
            color: 'white', fontWeight: 800, fontSize: 18,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>{top3[0]?.avatar}</div>
          <div style={{ fontWeight: 800, fontSize: 15, color: 'white', marginBottom: 2 }}>{top3[0]?.name}</div>
          <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.7)', marginBottom: 10 }}>{top3[0]?.class}</div>
          <div style={{ fontSize: 18, fontWeight: 800, color: 'white' }}>{top3[0] && getVal(top3[0])}</div>
        </div>

        {/* 3rd place */}
        <div className="section-card card-hover" style={{ textAlign: 'center', padding: '24px 16px', order: 2 }}>
          <div style={{ fontSize: 32, marginBottom: 4 }}>🥉</div>
          <div style={{
            width: 52, height: 52, borderRadius: '50%', margin: '0 auto 12px',
            background: avatarColors[2], color: 'white', fontWeight: 800, fontSize: 16,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>{top3[2]?.avatar}</div>
          <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--foreground)', marginBottom: 2 }}>{top3[2]?.name}</div>
          <div style={{ fontSize: 12, color: 'var(--text-subtle)', marginBottom: 8 }}>{top3[2]?.class}</div>
          <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--primary)' }}>{top3[2] && getVal(top3[2])}</div>
        </div>
      </div>

      {/* Rankings list */}
      <div className="section-card" style={{ padding: 0, overflow: 'hidden' }}>
        {rest.map((student, i) => (
          <div key={student.rank} style={{
            display: 'flex', alignItems: 'center', gap: 16, padding: '16px 24px',
            borderBottom: i < rest.length - 1 ? '1px solid rgba(79,70,229,0.07)' : 'none',
            background: student.isUser ? 'rgba(79,70,229,0.04)' : 'transparent',
            transition: 'background 0.2s',
          }}
            onMouseEnter={e => { if (!student.isUser) (e.currentTarget as HTMLDivElement).style.background = 'rgba(79,70,229,0.02)' }}
            onMouseLeave={e => { if (!student.isUser) (e.currentTarget as HTMLDivElement).style.background = 'transparent' }}
          >
            <div style={{ width: 28, textAlign: 'center', fontWeight: 700, fontSize: 15, color: 'var(--text-subtle)', flexShrink: 0 }}>
              #{student.rank}
            </div>
            <div style={{
              width: 40, height: 40, borderRadius: '50%', flexShrink: 0,
              background: student.isUser ? 'linear-gradient(135deg, var(--primary), var(--secondary))' : avatarColors[i % avatarColors.length],
              color: 'white', fontWeight: 700, fontSize: 13,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              border: student.isUser ? '2px solid var(--primary)' : 'none',
            }}>{student.avatar}</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: student.isUser ? 700 : 600, fontSize: 15, color: student.isUser ? 'var(--primary)' : 'var(--foreground)' }}>
                {student.name} {student.isUser && '(You)'}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-subtle)' }}>{student.class} · {student.streak} day streak</div>
            </div>
            <div style={{ fontSize: 16, fontWeight: 800, color: student.isUser ? 'var(--primary)' : 'var(--text-secondary)' }}>
              {getVal(student)}
            </div>
          </div>
        ))}
      </div>

      <div style={{ textAlign: 'center', marginTop: 28 }}>
        <button className="btn-primary" onClick={() => navigate('quiz')}>
          🚀 Improve Your Rank
        </button>
      </div>
    </div>
  )
}
