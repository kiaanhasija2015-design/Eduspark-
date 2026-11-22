import { useState } from 'react'
import type { Page } from '../App'

interface Props {
  navigate: (p: Page) => void
}

const weekData = [
  { day: 'Mon', xp: 80, study: 45 },
  { day: 'Tue', xp: 120, study: 70 },
  { day: 'Wed', xp: 60, study: 35 },
  { day: 'Thu', xp: 160, study: 90 },
  { day: 'Fri', xp: 140, study: 80 },
  { day: 'Sat', xp: 200, study: 110 },
  { day: 'Sun', xp: 90, study: 55 },
]

const recentSubjects = [
  { name: 'Mathematics', chapter: 'Quadratic Equations', progress: 72, color: 'var(--primary)', icon: '📐' },
  { name: 'Science', chapter: 'Motion & Force', progress: 58, color: '#7C3AED', icon: '🔬' },
  { name: 'English', chapter: 'Grammar: Tenses', progress: 85, color: '#2563EB', icon: '📚' },
  { name: 'History', chapter: 'Medieval India', progress: 40, color: '#DC2626', icon: '🏛️' },
]

const leaderboardTop = [
  { rank: 1, name: 'Aryan Sharma', xp: 12450, badge: '🥇' },
  { rank: 2, name: 'Priya Mehta', xp: 11820, badge: '🥈' },
  { rank: 3, name: 'Rahul Gupta', xp: 10990, badge: '🥉' },
  { rank: 4, name: 'You', xp: 8740, badge: '👤', isUser: true },
  { rank: 5, name: 'Sneha Nair', xp: 8120, badge: '' },
]

const achievements = [
  { icon: '🔥', title: '7-Day Streak', color: '#F59E0B' },
  { icon: '⚡', title: 'Speed Solver', color: 'var(--primary)' },
  { icon: '🎯', title: 'Perfect Score', color: '#22C55E' },
  { icon: '📚', title: 'Book Worm', color: '#7C3AED' },
]

const upcomingExams = [
  { subject: 'Mathematics', date: 'Jul 20', type: 'Unit Test', color: 'var(--primary)' },
  { subject: 'Science', date: 'Jul 24', type: 'Chapter Quiz', color: '#7C3AED' },
  { subject: 'English', date: 'Aug 1', type: 'Mid-Term', color: '#2563EB' },
]

const maxXP = Math.max(...weekData.map(d => d.xp))

export default function Dashboard({ navigate }: Props) {
  const [activeTab, setActiveTab] = useState<'week' | 'month'>('week')

  return (
    <div style={{ fontFamily: 'Poppins, sans-serif', padding: '32px 24px', maxWidth: 1280, margin: '0 auto' }}>
      {/* Welcome header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 32, flexWrap: 'wrap', gap: 16 }}>
        <div>
          <div style={{ fontSize: 14, color: 'var(--muted-foreground)', fontWeight: 500, marginBottom: 4 }}>
            Good morning, Arjun 👋 · Welcome to EduSpark
          </div>
          <h1 style={{ fontSize: 28, fontWeight: 800, color: 'var(--foreground)', letterSpacing: '-0.5px', margin: 0 }}>
            Your Dashboard
          </h1>
          <p style={{ color: 'var(--muted-foreground)', fontSize: 14, marginTop: 4 }}>
            Class 8 · CBSE · 7-day streak 🔥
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

      {/* Stats row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 28 }}>
        {[
          { label: 'XP Points', value: '8,740', icon: '⚡', color: 'var(--primary)', bg: 'rgba(79,70,229,0.08)' },
          { label: 'Coins', value: '1,240', icon: '🪙', color: '#F59E0B', bg: 'rgba(245,158,11,0.08)' },
          { label: 'Day Streak', value: '7', icon: '🔥', color: '#EF4444', bg: 'rgba(239,68,68,0.08)' },
          { label: 'Study Time', value: '42h', icon: '⏱️', color: '#22C55E', bg: 'rgba(34,197,94,0.08)' },
        ].map((s, i) => (
          <div
            key={i}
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

      {/* Daily Goal */}
      <div className="section-card" style={{ marginBottom: 28 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: 16, color: 'var(--foreground)' }}>Daily Goal</div>
            <div style={{ fontSize: 13, color: 'var(--muted-foreground)' }}>68 / 100 XP earned today</div>
          </div>
          <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--primary)' }}>68%</div>
        </div>
        <div style={{ height: 10, background: 'var(--muted)', borderRadius: 100, overflow: 'hidden' }}>
          <div style={{
            height: '100%', width: '68%',
            background: 'linear-gradient(90deg, var(--primary), #8B5CF6)',
            borderRadius: 100,
            transition: 'width 1s ease',
          }} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8 }}>
          <span style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>🌅 Keep going, you&apos;re doing great!</span>
          <span style={{ fontSize: 12, color: 'var(--primary)', fontWeight: 600 }}>32 XP to go</span>
        </div>
      </div>

      {/* Main grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 24 }}>
        {/* Left column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          {/* Performance Graph */}
          <div className="section-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <div>
                <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--foreground)', margin: 0 }}>Performance</h3>
                <p style={{ fontSize: 13, color: 'var(--muted-foreground)', margin: '2px 0 0' }}>XP earned per day</p>
              </div>
              <div style={{ display: 'flex', gap: 4 }}>
                {(['week', 'month'] as const).map(t => (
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
              {weekData.map((d, i) => (
                <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                  <div style={{ position: 'relative', width: '100%', height: 110, display: 'flex', alignItems: 'flex-end' }}>
                    <div
                      style={{
                        width: '100%',
                        height: `${(d.xp / maxXP) * 100}%`,
                        background: d.day === 'Sat' ? 'linear-gradient(180deg, var(--primary), var(--secondary))' : 'rgba(79,70,229,0.2)',
                        borderRadius: '6px 6px 0 0',
                        transition: 'all 0.3s',
                        cursor: 'pointer',
                      }}
                      onMouseEnter={e => (e.currentTarget.style.background = 'linear-gradient(180deg, var(--primary), var(--secondary))')}
                      onMouseLeave={e => {
                        if (d.day !== 'Sat') e.currentTarget.style.background = 'rgba(79,70,229,0.2)'
                      }}
                    />
                  </div>
                  <span style={{ fontSize: 11, color: 'var(--text-subtle)', fontWeight: 500 }}>{d.day}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Continue Learning */}
          <div className="section-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--foreground)', margin: 0 }}>Continue Learning</h3>
              <button onClick={() => navigate('subjects')} style={{
                background: 'none', border: 'none', color: 'var(--primary)', fontFamily: 'Poppins, sans-serif',
                fontWeight: 600, fontSize: 14, cursor: 'pointer',
              }}>View All →</button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {recentSubjects.map((s, i) => (
                <div key={i} className="card-hover" style={{
                  display: 'flex', alignItems: 'center', gap: 16,
                  padding: '14px 16px', borderRadius: 14,
                  border: '1px solid rgba(79,70,229,0.08)',
                  background: 'rgba(248,250,252,0.8)',
                  cursor: 'pointer',
                }} onClick={() => navigate('subjects')}>
                  <div style={{
                    width: 44, height: 44, borderRadius: 12,
                    background: `${s.color}15`, display: 'flex',
                    alignItems: 'center', justifyContent: 'center', fontSize: 22, flexShrink: 0,
                  }}>{s.icon}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--foreground)' }}>{s.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--muted-foreground)', marginTop: 2 }}>{s.chapter}</div>
                    <div style={{ height: 5, background: 'var(--muted)', borderRadius: 100, marginTop: 8, overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${s.progress}%`, background: s.color, borderRadius: 100 }} />
                    </div>
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: s.color, flexShrink: 0 }}>{s.progress}%</div>
                </div>
              ))}
            </div>
          </div>

          {/* Upcoming Exams */}
          <div className="section-card">
            <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--foreground)', marginBottom: 16 }}>Upcoming Exams</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {upcomingExams.map((e, i) => (
                <div key={i} style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '12px 16px', borderRadius: 12, background: `${e.color}08`,
                  border: `1px solid ${e.color}20`,
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: e.color, flexShrink: 0 }} />
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--foreground)' }}>{e.subject}</div>
                      <div style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>{e.type}</div>
                    </div>
                  </div>
                  <div style={{
                    background: e.color, color: 'white', fontSize: 12, fontWeight: 700,
                    padding: '4px 10px', borderRadius: 8,
                  }}>{e.date}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          {/* Daily Challenge Banner */}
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
                10-Question Speed Test
              </h3>
              <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.75)', margin: '0 0 16px', lineHeight: 1.5 }}>
                Complete in 5 minutes to earn 200 XP bonus!
              </p>
              <button
                className="btn-primary"
                style={{ background: 'var(--card)', color: 'var(--primary)', boxShadow: 'none', fontSize: 13, padding: '9px 18px', width: '100%' }}
                onClick={() => navigate('quiz')}
              >
                Start Challenge →
              </button>
            </div>
          </div>

          {/* Leaderboard Widget */}
          <div className="section-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--foreground)', margin: 0 }}>Leaderboard</h3>
              <button onClick={() => navigate('leaderboard')} style={{
                background: 'none', border: 'none', color: 'var(--primary)',
                fontFamily: 'Poppins, sans-serif', fontWeight: 600, fontSize: 13, cursor: 'pointer',
              }}>See All →</button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {leaderboardTop.map((student, i) => (
                <div key={i} style={{
                  display: 'flex', alignItems: 'center', gap: 12,
                  padding: '10px 12px', borderRadius: 12,
                  background: student.isUser ? 'rgba(79,70,229,0.08)' : 'transparent',
                  border: student.isUser ? '1px solid rgba(79,70,229,0.2)' : '1px solid transparent',
                }}>
                  <span style={{ fontSize: 18, width: 28, textAlign: 'center' }}>{student.badge || `#${student.rank}`}</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: student.isUser ? 700 : 500, color: student.isUser ? 'var(--primary)' : 'var(--foreground)' }}>
                      {student.name}
                    </div>
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--primary)' }}>
                    {student.xp.toLocaleString()} XP
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Achievements */}
          <div className="section-card">
            <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--foreground)', marginBottom: 16 }}>Achievements</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              {achievements.map((a, i) => (
                <div key={i} style={{
                  padding: '14px 12px', borderRadius: 14, textAlign: 'center',
                  background: `${a.color}10`, border: `1px solid ${a.color}25`,
                }}>
                  <div style={{ fontSize: 26, marginBottom: 6 }}>{a.icon}</div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: a.color }}>{a.title}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Recommended */}
          <div className="section-card">
            <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--foreground)', marginBottom: 14 }}>Recommended</h3>
            {[
              { icon: '🔬', title: 'Laws of Motion', sub: 'Physics · Chapter 5' },
              { icon: '📐', title: 'Trigonometry Basics', sub: 'Maths · Chapter 8' },
            ].map((r, i) => (
              <div key={i} style={{
                display: 'flex', gap: 12, padding: '10px 0',
                borderBottom: i === 0 ? '1px solid var(--muted)' : 'none',
                cursor: 'pointer',
              }} onClick={() => navigate('subjects')}>
                <div style={{
                  width: 40, height: 40, borderRadius: 10,
                  background: 'rgba(79,70,229,0.08)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 20, flexShrink: 0,
                }}>{r.icon}</div>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--foreground)' }}>{r.title}</div>
                  <div style={{ fontSize: 12, color: 'var(--muted-foreground)', marginTop: 2 }}>{r.sub}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
