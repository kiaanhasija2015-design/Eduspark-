import { useState } from 'react'
import type { Page, ThemeMode } from '../App'
import type { AuthProfile, AuthUser } from '../api/services'

interface Props {
  navigate: (p: Page) => void
  mode: ThemeMode
  onModeChange: (mode: ThemeMode) => void
  user: AuthUser
  profile: AuthProfile | null
  onSignOut: () => void
}

export default function Profile({ navigate, mode, onModeChange, user, profile, onSignOut }: Props) {
  const [activeTab, setActiveTab] = useState('Overview')
  const tabs = ['Overview', 'Academics', 'Settings']
  const initial = user.full_name.trim().charAt(0).toUpperCase() || 'E'
  const classLabel = profile?.class_name || (profile?.class_roman ? `Class ${profile.class_roman}` : 'Class not set')
  const boardLabel = profile?.board_name || profile?.board_code || 'Board not set'
  const xp = profile?.xp_points ?? 0
  const intoLevel = xp % 1000

  return (
    <div className="page-shell page-shell--profile" style={{ fontFamily: 'Poppins, sans-serif' }}>
      <div className="profile-topbar">
        <button type="button" className="profile-back" onClick={() => navigate('dashboard')}>
          ← Back to dashboard
        </button>
        <button type="button" className="profile-logout" onClick={onSignOut}>
          Log out
        </button>
      </div>

      <section className="profile-hero" style={{
        background: 'linear-gradient(145deg, #172033, #24344a)',
        borderRadius: 28,
        padding: '32px',
        color: '#f6f1e7',
        marginBottom: 22,
      }}>
        <div style={{
          width: 88, height: 88, borderRadius: 28,
          background: '#e38b2c', color: '#172033',
          display: 'grid', placeItems: 'center',
          fontFamily: 'Fraunces, Georgia, serif', fontSize: 40, fontWeight: 560,
        }}>{initial}</div>
        <div>
          <h1 style={{ margin: '0 0 6px', fontSize: 32, letterSpacing: '-0.03em' }}>{user.full_name}</h1>
          <p style={{ margin: 0, color: 'rgba(246,241,231,0.72)' }}>
            {classLabel} · {boardLabel}{profile?.stream ? ` · ${profile.stream}` : ''}
          </p>
          <p style={{ margin: '8px 0 0', color: 'rgba(246,241,231,0.72)' }}>{user.email}</p>
        </div>
        <div style={{ minWidth: 160 }}>
          <div style={{ fontSize: 13, opacity: 0.7, marginBottom: 6 }}>Level {profile?.level ?? 1}</div>
          <div style={{ height: 8, background: 'rgba(246,241,231,0.15)', borderRadius: 99 }}>
            <div style={{ width: `${Math.min(100, intoLevel / 10)}%`, height: '100%', background: '#e38b2c', borderRadius: 99 }} />
          </div>
          <div style={{ fontSize: 12, marginTop: 6, opacity: 0.7 }}>{intoLevel} / 1000 XP</div>
        </div>
      </section>

      <div className="profile-tabs" role="tablist">
        {tabs.map((tab) => (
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
        <div className="profile-split">
          <article className="section-card">
            <h2 style={{ marginTop: 0 }}>About</h2>
            <p style={{ lineHeight: 1.6, color: 'var(--text-secondary)' }}>
              {profile?.bio || 'Add a short bio so teachers and the tutor know how you like to study.'}
            </p>
            <div className="profile-facts">
              <Stat label="Favourite subject" value={profile?.favourite_subject || 'Not set'} />
              <Stat label="Study goal" value={profile?.study_goal || 'Not set'} />
              <Stat label="Daily streak" value={`${profile?.daily_streak ?? 0} days`} />
              <Stat label="Coins" value={String(profile?.coins ?? 0)} />
            </div>
          </article>
          <article className="section-card">
            <h2 style={{ marginTop: 0 }}>Study record</h2>
            <Stat label="Questions solved" value={String(profile?.total_questions_solved ?? 0)} />
            <Stat label="Chapters completed" value={String(profile?.total_chapters_completed ?? 0)} />
            <Stat label="Study time" value={`${profile?.total_study_time_minutes ?? 0} min`} />
            <Stat label="Longest streak" value={`${profile?.longest_streak ?? 0} days`} />
          </article>
        </div>
      )}

      {activeTab === 'Academics' && (
        <article className="section-card" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14 }}>
          <Stat label="Class" value={classLabel} />
          <Stat label="Roman numeral" value={profile?.class_roman || '—'} />
          <Stat label="Board" value={boardLabel} />
          <Stat label="Stream" value={profile?.stream || 'Not needed for this class'} />
          <Stat label="Favourite subject" value={profile?.favourite_subject || '—'} />
          <Stat label="Goal" value={profile?.study_goal || '—'} />
        </article>
      )}

      {activeTab === 'Settings' && (
        <div style={{ display: 'grid', gap: 18 }}>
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
          <article className="section-card">
            <h2 style={{ marginTop: 0 }}>Session</h2>
            <p style={{ color: 'var(--text-secondary)' }}>
              Signing out revokes this token in the database. A saved token that is no longer stored cannot open the app.
            </p>
            <button className="btn-primary" type="button" onClick={onSignOut}>Sign out</button>
          </article>
        </div>
      )}
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ padding: '12px 0', borderTop: '1px solid var(--muted)' }}>
      <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--muted-foreground)' }}>{label}</div>
      <div style={{ fontSize: 16, fontWeight: 700, marginTop: 4 }}>{value}</div>
    </div>
  )
}
