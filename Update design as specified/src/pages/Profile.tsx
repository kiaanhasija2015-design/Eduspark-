import { useState } from 'react'
import type { Page, ThemeMode } from '../App'

interface Props {
  navigate: (p: Page) => void
  mode: ThemeMode
  onModeChange: (mode: ThemeMode) => void
}

const badges = [
  { icon: '🔥', name: '7-Day Streak', earned: true },
  { icon: '⚡', name: 'Speed Solver', earned: true },
  { icon: '🎯', name: 'Perfect Score', earned: true },
  { icon: '📚', name: 'Book Worm', earned: true },
  { icon: '🧠', name: 'Brain Master', earned: false },
  { icon: '🏆', name: 'Champion', earned: false },
  { icon: '🌟', name: 'Star Student', earned: false },
  { icon: '🔬', name: 'Science Ace', earned: false },
]

const certificates = [
  { title: 'Mathematics - Chapter 1-5', date: 'June 2025', score: '92%' },
  { title: 'Science - Unit 1', date: 'May 2025', score: '88%' },
  { title: 'English Grammar Master', date: 'April 2025', score: '95%' },
]

const studyHistory = [
  { subject: 'Mathematics', date: 'Today', duration: '45 min', topic: 'Quadratic Equations' },
  { subject: 'Science', date: 'Yesterday', duration: '60 min', topic: 'Gravitation' },
  { subject: 'English', date: 'Jul 14', duration: '30 min', topic: 'Tenses' },
  { subject: 'History', date: 'Jul 13', duration: '40 min', topic: 'Medieval India' },
]

export default function Profile({ navigate: _navigate, mode, onModeChange }: Props) {
  const [activeTab, setActiveTab] = useState('Overview')
  const tabs = ['Overview', 'Achievements', 'Study History', 'Certificates', 'Settings']

  return (
    <div style={{ fontFamily: 'Poppins, sans-serif', padding: '32px 24px', maxWidth: 1000, margin: '0 auto' }}>
      {/* Profile header card */}
      <div style={{
        background: 'linear-gradient(135deg, var(--primary), #7C3AED)',
        borderRadius: 24, padding: '36px 40px', marginBottom: 28,
        position: 'relative', overflow: 'hidden',
      }}>
        <div style={{ position: 'absolute', right: -20, bottom: -30, fontSize: 140, opacity: 0.08 }}>🎓</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 24, position: 'relative', zIndex: 1, flexWrap: 'wrap' }}>
          {/* Avatar */}
          <div style={{
            width: 90, height: 90, borderRadius: '50%',
            background: 'rgba(255,255,255,0.2)', border: '4px solid rgba(255,255,255,0.5)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontWeight: 800, fontSize: 32, color: 'white', flexShrink: 0,
          }}>A</div>
          <div style={{ flex: 1 }}>
            <h1 style={{ fontSize: 28, fontWeight: 800, color: 'white', margin: '0 0 4px', letterSpacing: '-0.5px' }}>
              Arjun Sharma
            </h1>
            <p style={{ color: 'rgba(255,255,255,0.75)', fontSize: 14, margin: '0 0 12px' }}>
              Class 8 · CBSE · Student ID: #STU2025084
            </p>
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
              {[
                { label: 'Level', value: '24' },
                { label: 'XP', value: '8,740' },
                { label: 'Streak', value: '7 days 🔥' },
                { label: 'Rank', value: '#8' },
              ].map((s, i) => (
                <div key={i} style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 18, fontWeight: 800, color: 'white' }}>{s.value}</div>
                  <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.65)', fontWeight: 500 }}>{s.label}</div>
                </div>
              ))}
            </div>
          </div>
          {/* Level progress */}
          <div style={{ width: 140 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: 'rgba(255,255,255,0.7)', marginBottom: 6 }}>
              Level 24 → 25
            </div>
            <div style={{ height: 8, background: 'rgba(255,255,255,0.2)', borderRadius: 100, overflow: 'hidden' }}>
              <div style={{ height: '100%', width: '65%', background: '#22C55E', borderRadius: 100 }} />
            </div>
            <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.7)', marginTop: 4 }}>650 / 1000 XP to next level</div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 28, background: 'var(--card)', padding: 5, borderRadius: 14, border: '1px solid rgba(79,70,229,0.1)', width: 'fit-content', flexWrap: 'wrap' }}>
        {tabs.map(t => (
          <button key={t} onClick={() => setActiveTab(t)} style={{
            background: activeTab === t ? 'var(--primary)' : 'transparent',
            color: activeTab === t ? 'white' : 'var(--muted-foreground)',
            border: 'none', borderRadius: 10, padding: '8px 16px',
            fontFamily: 'Poppins, sans-serif', fontWeight: 600, fontSize: 13,
            cursor: 'pointer', transition: 'all 0.2s',
          }}>{t}</button>
        ))}
      </div>

      {/* Content */}
      {activeTab === 'Overview' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
          <div className="section-card">
            <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--foreground)', marginBottom: 16 }}>📊 Weekly Stats</h3>
            {[
              { label: 'Questions Solved', value: '148', color: 'var(--primary)' },
              { label: 'Chapters Completed', value: '6', color: '#22C55E' },
              { label: 'Study Time', value: '8h 30m', color: '#F59E0B' },
              { label: 'Accuracy Rate', value: '84%', color: '#7C3AED' },
            ].map((s, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: i < 3 ? '1px solid var(--muted)' : 'none' }}>
                <span style={{ fontSize: 14, color: 'var(--text-secondary)', fontWeight: 500 }}>{s.label}</span>
                <span style={{ fontSize: 15, fontWeight: 700, color: s.color }}>{s.value}</span>
              </div>
            ))}
          </div>
          <div className="section-card">
            <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--foreground)', marginBottom: 16 }}>🎯 Subject Progress</h3>
            {[
              { name: 'Mathematics', pct: 72, color: 'var(--primary)' },
              { name: 'Science', pct: 58, color: '#7C3AED' },
              { name: 'English', pct: 85, color: '#2563EB' },
              { name: 'History', pct: 40, color: '#D97706' },
            ].map((s, i) => (
              <div key={i} style={{ marginBottom: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                  <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)' }}>{s.name}</span>
                  <span style={{ fontSize: 13, fontWeight: 700, color: s.color }}>{s.pct}%</span>
                </div>
                <div style={{ height: 6, background: 'var(--muted)', borderRadius: 100, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${s.pct}%`, background: s.color, borderRadius: 100 }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'Achievements' && (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 16 }}>
            {badges.map((b, i) => (
              <div key={i} className={b.earned ? 'card-hover' : ''} style={{
                background: b.earned ? 'white' : '#F9FAFB',
                border: `1px solid ${b.earned ? 'rgba(79,70,229,0.12)' : 'var(--border)'}`,
                borderRadius: 18, padding: '24px 16px', textAlign: 'center',
                opacity: b.earned ? 1 : 0.5,
                filter: b.earned ? 'none' : 'grayscale(1)',
              }}>
                <div style={{ fontSize: 40, marginBottom: 10 }}>{b.icon}</div>
                <div style={{ fontSize: 13, fontWeight: 700, color: b.earned ? 'var(--foreground)' : 'var(--text-subtle)' }}>{b.name}</div>
                <div style={{ fontSize: 11, color: b.earned ? '#22C55E' : 'var(--text-subtle)', fontWeight: 600, marginTop: 4 }}>
                  {b.earned ? '✓ Earned' : '🔒 Locked'}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'Study History' && (
        <div className="section-card" style={{ padding: 0, overflow: 'hidden' }}>
          {studyHistory.map((h, i) => (
            <div key={i} style={{
              display: 'flex', alignItems: 'center', gap: 16, padding: '18px 24px',
              borderBottom: i < studyHistory.length - 1 ? '1px solid var(--muted)' : 'none',
            }}>
              <div style={{
                width: 42, height: 42, borderRadius: 12, background: 'rgba(79,70,229,0.08)',
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, flexShrink: 0,
              }}>📖</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, fontSize: 15, color: 'var(--foreground)' }}>{h.subject}</div>
                <div style={{ fontSize: 13, color: 'var(--muted-foreground)' }}>{h.topic}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--primary)' }}>{h.duration}</div>
                <div style={{ fontSize: 12, color: 'var(--text-subtle)' }}>{h.date}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'Certificates' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {certificates.map((c, i) => (
            <div key={i} className="section-card" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{ fontSize: 36 }}>📜</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: 16, color: 'var(--foreground)' }}>{c.title}</div>
                <div style={{ fontSize: 13, color: 'var(--muted-foreground)', marginTop: 3 }}>Earned: {c.date} · Score: {c.score}</div>
              </div>
              <button className="btn-secondary" style={{ fontSize: 13, padding: '8px 16px' }}>Download</button>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'Settings' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {[
            { section: 'Account', items: [
              { label: 'Edit Profile' },
              { label: 'Change Password' },
              { label: 'Notifications' },
            ]},
            { section: 'Preferences', items: [
              { label: 'Language' },
              { label: 'Privacy Settings' },
              { label: 'Parent Dashboard' },
            ]},
          ].map((group) => (
            <div key={group.section} className="section-card">
              <h3 className="settings-heading">
                {group.section}
              </h3>
              {group.items.map((item, i) => (
                <div key={i} style={{
                  display: 'flex', alignItems: 'center', gap: 14, padding: '12px 0',
                  borderBottom: i < group.items.length - 1 ? '1px solid var(--muted)' : 'none',
                  cursor: 'pointer',
                }}>
                  <span style={{ flex: 1, fontWeight: 600, fontSize: 14, color: 'var(--foreground)' }}>{item.label}</span>
                </div>
              ))}
            </div>
          ))}

          <div className="section-card mode-settings" role="group" aria-labelledby="appearance-heading">
            <h3 id="appearance-heading" className="settings-heading">Appearance</h3>
            <p className="mode-description">Choose your preferred learning environment.</p>
            <div className="mode-options">
              {([
                { value: 'light', label: 'Light', description: 'Light and minimal' },
                { value: 'dark', label: 'Dark', description: 'Comfortable after hours' },
                { value: 'sea-blue', label: 'Sea Blue', description: 'Calm ocean tones' },
                { value: 'blood-red', label: 'Blood Red', description: 'Deep crimson focus' },
              ] as const).map(option => (
                <label key={option.value} className={`mode-option ${mode === option.value ? 'is-selected' : ''}`}>
                  <input type="radio" name="appearance" value={option.value}
                    checked={mode === option.value} onChange={() => onModeChange(option.value)} />
                  <span className={`mode-preview mode-preview--${option.value}`} aria-hidden="true"><span /><span /><span /></span>
                  <span className="mode-label">{option.label}</span>
                  <span className="mode-description">{option.description}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
