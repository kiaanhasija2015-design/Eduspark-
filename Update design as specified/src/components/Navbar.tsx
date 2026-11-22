import { useState } from 'react'
import type { Page } from '../App'
import logoImg from '../imports/image.png'

interface Props {
  page: Page
  navigate: (p: Page) => void
}

const navLinks: { label: string; page: Page }[] = [
  { label: 'Home', page: 'landing' },
  { label: 'Classes', page: 'classes' },
  { label: 'Subjects', page: 'subjects' },
  { label: '⚡ Daily Challenge', page: 'daily-challenge' },
  { label: '🤖 AI Tutor', page: 'ai-tutor' },
  { label: '📓 Notes', page: 'saved-notes' },
  { label: '🏆 Exams', page: 'exam-prep' },
]

export default function Navbar({ page, navigate }: Props) {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <nav
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 100,
        background: 'var(--nav-background)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderBottom: '1px solid rgba(79, 70, 229, 0.1)',
        fontFamily: 'Poppins, sans-serif',
      }}
    >
      <div
        style={{
          maxWidth: 1280,
          margin: '0 auto',
          padding: '0 24px',
          height: 68,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        {/* Logo */}
        <button
          onClick={() => navigate('landing')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            padding: 0,
          }}
        >
          <img
            src={logoImg}
            alt="EduSpark"
            style={{ height: 44, width: 'auto', objectFit: 'contain' }}
          />
        </button>

        {/* Desktop Nav */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }} className="hidden-mobile">
          {navLinks.map(({ label, page: p }) => (
            <button
              key={p}
              onClick={() => navigate(p)}
              style={{
                background: page === p ? 'rgba(79,70,229,0.1)' : 'none',
                border: 'none',
                cursor: 'pointer',
                padding: '7px 14px',
                borderRadius: 10,
                fontFamily: 'Poppins, sans-serif',
                fontWeight: page === p ? 600 : 500,
                fontSize: 14,
                color: page === p ? 'var(--primary)' : 'var(--text-secondary)',
                transition: 'all 0.2s',
              }}
              onMouseEnter={e => {
                if (page !== p) (e.target as HTMLButtonElement).style.background = 'rgba(79,70,229,0.06)'
              }}
              onMouseLeave={e => {
                if (page !== p) (e.target as HTMLButtonElement).style.background = 'none'
              }}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Right actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            onClick={() => navigate('dashboard')}
            style={{
              background: 'none',
              border: '1.5px solid rgba(79,70,229,0.3)',
              borderRadius: 10,
              padding: '7px 16px',
              fontFamily: 'Poppins, sans-serif',
              fontWeight: 600,
              fontSize: 14,
              color: 'var(--primary)',
              cursor: 'pointer',
              transition: 'all 0.2s',
            }}
          >
            Dashboard
          </button>
          <button
            onClick={() => navigate('profile')}
            style={{
              width: 36,
              height: 36,
              borderRadius: '50%',
              background: 'linear-gradient(135deg, var(--primary), #8B5CF6)',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'white',
              fontWeight: 700,
              fontSize: 14,
              boxShadow: '0 4px 12px rgba(79,70,229,0.35)',
            }}
          >
            A
          </button>
          {/* Mobile menu toggle */}
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: 4,
              display: 'none',
            }}
            className="show-mobile"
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

      {/* Mobile dropdown */}
      {menuOpen && (
        <div style={{
          borderTop: '1px solid rgba(79,70,229,0.1)',
          padding: '12px 24px',
          display: 'flex',
          flexDirection: 'column',
          gap: 4,
        }}>
          {navLinks.map(({ label, page: p }) => (
            <button
              key={p}
              onClick={() => { navigate(p); setMenuOpen(false) }}
              style={{
                background: page === p ? 'rgba(79,70,229,0.1)' : 'none',
                border: 'none',
                cursor: 'pointer',
                padding: '10px 14px',
                borderRadius: 10,
                textAlign: 'left',
                fontFamily: 'Poppins, sans-serif',
                fontWeight: page === p ? 600 : 500,
                fontSize: 15,
                color: page === p ? 'var(--primary)' : 'var(--text-secondary)',
              }}
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </nav>
  )
}
