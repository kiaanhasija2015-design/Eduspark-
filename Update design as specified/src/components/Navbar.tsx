import { useState } from 'react'
import type { Page, ThemeMode } from '../App'
import logoImg from '../imports/image.png'
import ThemeToggle from './ThemeToggle'

interface Props {
  page: Page
  navigate: (p: Page) => void
  initial?: string
  mode: ThemeMode
  onModeChange: (mode: ThemeMode) => void
  onSignOut: () => void | Promise<void>
}

const navLinks: { label: string; page: Page }[] = [
  { label: 'Home', page: 'dashboard' },
  { label: 'Classes', page: 'classes' },
  { label: 'Subjects', page: 'subjects' },
  { label: '⚡ Daily Challenge', page: 'daily-challenge' },
  { label: '🤖 AI Tutor', page: 'ai-tutor' },
  { label: '📓 Notes', page: 'saved-notes' },
  { label: '🏆 Exams', page: 'exam-prep' },
]

export default function Navbar({ page, navigate, initial = 'E', mode, onModeChange, onSignOut }: Props) {
  const [menuOpen, setMenuOpen] = useState(false)

  const handleSignOut = () => {
    setMenuOpen(false)
    void onSignOut()
  }

  return (
    <nav className="app-nav">
      <div className="app-nav__inner">
        <button
          type="button"
          className="app-nav__logo"
          onClick={() => navigate('dashboard')}
          aria-label="EduSpark home"
        >
          <img src={logoImg} alt="EduSpark" className="app-nav__logo-img" />
        </button>

        <div className="app-nav__links hidden-mobile">
          {navLinks.map(({ label, page: p }) => (
            <button
              key={p}
              type="button"
              onClick={() => navigate(p)}
              className={`app-nav__link${page === p ? ' is-active' : ''}`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="app-nav__actions">
          <ThemeToggle mode={mode} onModeChange={onModeChange} className="theme-toggle--nav" />
          <button type="button" className="app-nav__dash hidden-narrow" onClick={() => navigate('dashboard')}>
            Dashboard
          </button>
          <button type="button" className="app-nav__logout hidden-mobile" onClick={handleSignOut}>
            Log out
          </button>
          <button
            type="button"
            className="app-nav__avatar"
            onClick={() => navigate('profile')}
            aria-label="Open profile"
          >
            {initial}
          </button>
          <button
            type="button"
            className="app-nav__menu show-mobile"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-expanded={menuOpen}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="2">
              {menuOpen
                ? <><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></>
                : <><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></>
              }
            </svg>
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="app-nav__drawer">
          <div className="app-nav__drawer-theme">
            <ThemeToggle mode={mode} onModeChange={onModeChange} />
          </div>
          {navLinks.map(({ label, page: p }) => (
            <button
              key={p}
              type="button"
              onClick={() => { navigate(p); setMenuOpen(false) }}
              className={`app-nav__drawer-link${page === p ? ' is-active' : ''}`}
            >
              {label}
            </button>
          ))}
          <button type="button" className="app-nav__drawer-logout" onClick={handleSignOut}>
            Log out
          </button>
        </div>
      )}
    </nav>
  )
}