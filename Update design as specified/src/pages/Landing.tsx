import { useState } from 'react'
import type { Page } from '../App'

interface Props {
  navigate: (p: Page) => void
}

const stats = [
  { value: '10M+', label: 'Questions', icon: '❓' },
  { value: '1000+', label: 'Chapters', icon: '📖' },
  { value: 'AI', label: 'Tutor', icon: '🤖' },
  { value: '500K+', label: 'Students', icon: '🎓' },
]

const features = [
  {
    icon: '🤖',
    title: 'AI Study Assistant',
    desc: 'Get instant answers and explanations from your personal AI tutor.',
    gradient: 'linear-gradient(135deg, var(--primary), var(--secondary))',
  },
  {
    icon: '📝',
    title: 'Homework Help',
    desc: 'Step-by-step solutions for all your homework problems.',
    gradient: 'linear-gradient(135deg, #7C3AED, #8B5CF6)',
  },
  {
    icon: '🎯',
    title: 'Exam Preparation',
    desc: 'Smart revision plans and targeted practice for exams.',
    gradient: 'linear-gradient(135deg, #2563EB, #3B82F6)',
  },
  {
    icon: '✏️',
    title: 'Practice Questions',
    desc: 'Thousands of questions across all subjects and difficulty levels.',
    gradient: 'linear-gradient(135deg, #059669, #10B981)',
  },
  {
    icon: '🏆',
    title: 'Gamified Learning',
    desc: 'Earn XP, coins, and badges while mastering concepts.',
    gradient: 'linear-gradient(135deg, #D97706, #F59E0B)',
  },
  {
    icon: '📊',
    title: 'Progress Tracker',
    desc: 'Beautiful analytics to visualize your learning journey.',
    gradient: 'linear-gradient(135deg, #DC2626, #EF4444)',
  },
  {
    icon: '📓',
    title: 'AI Revision Notes',
    desc: 'Auto-generated smart notes condensed from every chapter.',
    gradient: 'linear-gradient(135deg, #0891B2, #06B6D4)',
  },
  {
    icon: '📋',
    title: 'Mock Tests',
    desc: 'Full-length tests simulating real exam conditions.',
    gradient: 'linear-gradient(135deg, #7C3AED, #A855F7)',
  },
  {
    icon: '🎮',
    title: 'Interactive Learning',
    desc: 'Diagrams, animations and simulations that make topics click.',
    gradient: 'linear-gradient(135deg, #DB2777, #EC4899)',
  },
]

const floatingIcons = ['📐', '🔬', '📚', '🧪', '🌍', '✏️', '🔭', '🎨', '📏', '🧲']

export default function Landing({ navigate }: Props) {
  const [searchQuery, setSearchQuery] = useState('')

  return (
    <div style={{ fontFamily: 'Poppins, sans-serif', overflow: 'hidden' }}>
      {/* Hero */}
      <section
        style={{
          minHeight: 'calc(100vh - 68px)',
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '60px 24px',
          overflow: 'hidden',
        }}
      >
        {/* Background mesh */}
        <div style={{
          position: 'absolute', inset: 0, zIndex: 0,
          background: 'radial-gradient(ellipse 80% 60% at 50% -10%, rgba(79,70,229,0.12) 0%, transparent 70%), radial-gradient(ellipse 60% 40% at 90% 80%, rgba(139,92,246,0.1) 0%, transparent 60%)',
        }} />

        {/* Floating icons */}
        {floatingIcons.map((icon, i) => (
          <div
            key={i}
            className={i % 2 === 0 ? 'float' : 'float-delayed'}
            style={{
              position: 'absolute',
              fontSize: 22 + (i % 3) * 6,
              opacity: 0.25,
              left: `${8 + (i * 9) % 85}%`,
              top: `${10 + (i * 13) % 75}%`,
              zIndex: 0,
              pointerEvents: 'none',
            }}
          >
            {icon}
          </div>
        ))}

        <div style={{ position: 'relative', zIndex: 1, maxWidth: 900, textAlign: 'center' }}>
          {/* Badge */}
          <div
            className="fade-up"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              background: 'rgba(79,70,229,0.08)',
              border: '1px solid rgba(79,70,229,0.2)',
              borderRadius: 100,
              padding: '6px 16px',
              marginBottom: 28,
              fontSize: 13,
              fontWeight: 600,
              color: 'var(--primary)',
            }}
          >
            <span style={{
              width: 8, height: 8, borderRadius: '50%',
              background: '#22C55E',
              display: 'inline-block',
              boxShadow: '0 0 8px #22C55E',
            }} />
            AI-Powered Learning for Classes 1–10
          </div>

          {/* Headline */}
          <h1
            className="fade-up"
            style={{
              fontSize: 'clamp(40px, 7vw, 78px)',
              fontWeight: 800,
              lineHeight: 1.1,
              letterSpacing: '-2px',
              marginBottom: 24,
              color: 'var(--foreground)',
            }}
          >
            Learn Smarter with{' '}
            <span className="hero-ai-education">
              <span className="gradient-text">AI-Powered</span>
              <br />Education
            </span>
          </h1>

          <p
            className="fade-up"
            style={{
              fontSize: 18,
              color: 'var(--muted-foreground)',
              maxWidth: 560,
              margin: '0 auto 40px',
              lineHeight: 1.7,
              fontWeight: 400,
            }}
          >
            Master every subject from Class 1 to 10 with personalized AI tutoring, gamified lessons,
            interactive quizzes, and smart revision tools.
          </p>

          {/* Search bar */}
          <div
            className="fade-up"
            style={{
              display: 'flex',
              gap: 12,
              maxWidth: 560,
              margin: '0 auto 40px',
              padding: 8,
              background: 'var(--card)',
              borderRadius: 16,
              boxShadow: '0 8px 40px rgba(79,70,229,0.12)',
              border: '1px solid rgba(79,70,229,0.1)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', flex: 1, paddingLeft: 12, gap: 10 }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--text-subtle)" strokeWidth="2">
                <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
              </svg>
              <input
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search subjects, chapters, topics..."
                style={{
                  border: 'none',
                  outline: 'none',
                  fontFamily: 'Poppins, sans-serif',
                  fontSize: 15,
                  color: 'var(--foreground)',
                  background: 'transparent',
                  flex: 1,
                }}
              />
            </div>
            <button className="btn-primary" style={{ borderRadius: 10, padding: '10px 20px', fontSize: 14 }}>
              Search
            </button>
          </div>

          {/* CTA buttons */}
          <div className="fade-up" style={{ display: 'flex', gap: 14, justifyContent: 'center', flexWrap: 'wrap', marginBottom: 36 }}>
            <button className="btn-primary" style={{ fontSize: 16, padding: '14px 36px' }} onClick={() => navigate('classes')}>
              Start Learning
              <span style={{ marginLeft: 8 }}>→</span>
            </button>
            <button className="btn-secondary" style={{ fontSize: 16, padding: '13px 36px' }} onClick={() => navigate('subjects')}>
              Explore Subjects
            </button>
          </div>

          {/* 5 Core Home Screen Options */}
          <div className="fade-up" style={{ maxWidth: 1050, margin: '0 auto 36px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14 }}>
              {[
                { icon: '🎒', title: 'Classes 1–10', desc: 'Browse grades & boards', page: 'classes' as Page, color: '#3B82F6', grad: 'linear-gradient(135deg, #3B82F6, #1D4ED8)' },
                { icon: '⚡', title: 'Daily Challenge', desc: 'Solve & keep streak', page: 'daily-challenge' as Page, color: '#F59E0B', grad: 'linear-gradient(135deg, #F59E0B, #D97706)' },
                { icon: '🤖', title: 'AI Study Assistant', desc: 'Instant 24/7 AI tutor', page: 'ai-tutor' as Page, color: '#7C3AED', grad: 'linear-gradient(135deg, #7C3AED, #8B5CF6)' },
                { icon: '📓', title: 'Saved Notes', desc: 'Formulas & revision', page: 'saved-notes' as Page, color: '#06B6D4', grad: 'linear-gradient(135deg, #06B6D4, #0891B2)' },
                { icon: '🏆', title: 'Exam Preparation', desc: 'Mock tests & papers', page: 'exam-prep' as Page, color: '#10B981', grad: 'linear-gradient(135deg, #10B981, #047857)' },
              ].map((opt, i) => (
                <button
                  key={i}
                  onClick={() => navigate(opt.page)}
                  className="card-hover"
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    padding: '22px 16px',
                    borderRadius: 18,
                    background: 'var(--card)',
                    border: '1.5px solid rgba(79,70,229,0.1)',
                    cursor: 'pointer',
                    boxShadow: '0 4px 20px rgba(0,0,0,0.04)',
                    fontFamily: 'Poppins, sans-serif',
                    textAlign: 'center',
                    transition: 'all 0.2s',
                  }}
                >
                  <div
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 14,
                      background: opt.grad,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 24,
                      marginBottom: 12,
                      boxShadow: `0 6px 16px ${opt.color}35`,
                    }}
                  >
                    {opt.icon}
                  </div>
                  <div style={{ fontWeight: 800, fontSize: 15, color: 'var(--foreground)', marginBottom: 4 }}>
                    {opt.title}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--muted-foreground)', lineHeight: 1.4 }}>
                    {opt.desc}
                  </div>
                </button>
              ))}
            </div>
          </div>
          
          <div className="fade-up" style={{ textAlign: 'center', marginTop: 12 }}>
            <span style={{ color: 'var(--muted-foreground)', fontSize: 14, fontWeight: 500 }}>
              This website has been created by Kiaan Hasija, an 11-year old child prodigy and one of the world&apos;s youngest entrepreneurs
            </span>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section style={{ padding: '0 24px 80px' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: 20,
            }}
          >
            {stats.map((s, i) => (
              <div
                key={i}
                className="card-hover"
                style={{
                  background: 'var(--card)',
                  border: '1px solid rgba(79,70,229,0.1)',
                  borderRadius: 20,
                  padding: '28px 24px',
                  textAlign: 'center',
                  boxShadow: '0 4px 24px rgba(79,70,229,0.06)',
                }}
              >
                <div style={{ fontSize: 36, marginBottom: 8 }}>{s.icon}</div>
                <div style={{ fontSize: 32, fontWeight: 800, color: 'var(--primary)', letterSpacing: '-1px' }}>
                  {s.value}
                </div>
                <div style={{ fontSize: 15, fontWeight: 500, color: 'var(--muted-foreground)', marginTop: 4 }}>
                  {s.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section style={{ padding: '80px 24px', background: 'rgba(79,70,229,0.02)' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 56 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--primary)', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 12 }}>
              Everything You Need
            </div>
            <h2 style={{ fontSize: 'clamp(28px, 4vw, 44px)', fontWeight: 800, color: 'var(--foreground)', letterSpacing: '-1px', marginBottom: 16 }}>
              Powerful Features for{' '}
              <span className="gradient-text">Every Learner</span>
            </h2>
            <p style={{ color: 'var(--muted-foreground)', fontSize: 16, maxWidth: 520, margin: '0 auto' }}>
              From AI tutoring to gamified practice — everything a student needs to excel.
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 20 }}>
            {features.map((f, i) => (
              <div
                key={i}
                className="card-hover"
                style={{
                  background: 'var(--card)',
                  borderRadius: 20,
                  padding: '28px',
                  border: '1px solid rgba(79,70,229,0.08)',
                  boxShadow: '0 4px 20px rgba(79,70,229,0.05)',
                  cursor: 'pointer',
                }}
              >
                <div
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: 14,
                    background: f.gradient,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 24,
                    marginBottom: 16,
                    boxShadow: '0 4px 14px rgba(79,70,229,0.25)',
                  }}
                >
                  {f.icon}
                </div>
                <h3 style={{ fontSize: 17, fontWeight: 700, color: 'var(--foreground)', marginBottom: 8 }}>{f.title}</h3>
                <p style={{ fontSize: 14, color: 'var(--muted-foreground)', lineHeight: 1.6 }}>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section style={{ padding: '80px 24px' }}>
        <div style={{ maxWidth: 900, margin: '0 auto' }}>
          <div
            style={{
              background: 'linear-gradient(135deg, var(--primary) 0%, #7C3AED 50%, var(--secondary) 100%)',
              borderRadius: 28,
              padding: '60px 48px',
              textAlign: 'center',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            <div style={{
              position: 'absolute', inset: 0,
              background: 'radial-gradient(ellipse at 30% 50%, rgba(255,255,255,0.08) 0%, transparent 60%), radial-gradient(ellipse at 70% 20%, rgba(255,255,255,0.05) 0%, transparent 50%)',
            }} />
            <div style={{ position: 'relative', zIndex: 1 }}>
              <div style={{ fontSize: 48, marginBottom: 16 }}>🚀</div>
              <h2 style={{ fontSize: 36, fontWeight: 800, color: 'white', marginBottom: 16, letterSpacing: '-0.5px' }}>
                Ready to Start Learning?
              </h2>
              <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: 16, marginBottom: 32, maxWidth: 480, margin: '0 auto 32px' }}>
                Join 500,000+ students who are already learning smarter with EduSpark.
              </p>
              <div style={{ display: 'flex', gap: 14, justifyContent: 'center', flexWrap: 'wrap' }}>
                <button
                  onClick={() => navigate('classes')}
                  style={{
                    background: 'var(--card)',
                    color: 'var(--primary)',
                    border: 'none',
                    borderRadius: 12,
                    padding: '14px 36px',
                    fontFamily: 'Poppins, sans-serif',
                    fontWeight: 700,
                    fontSize: 16,
                    cursor: 'pointer',
                    transition: 'all 0.25s',
                    boxShadow: '0 4px 20px rgba(0,0,0,0.2)',
                  }}
                >
                  Get Started Free
                </button>
                <button
                  onClick={() => navigate('ai-tutor')}
                  style={{
                    background: 'rgba(255,255,255,0.15)',
                    color: 'white',
                    border: '1.5px solid rgba(255,255,255,0.4)',
                    borderRadius: 12,
                    padding: '13px 36px',
                    fontFamily: 'Poppins, sans-serif',
                    fontWeight: 600,
                    fontSize: 16,
                    cursor: 'pointer',
                    transition: 'all 0.25s',
                  }}
                >
                  Try AI Tutor
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer style={{ background: '#111827', padding: '56px 24px 32px', color: 'white' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 40, marginBottom: 48 }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                <span style={{ fontWeight: 800, fontSize: 18, color: 'white' }}>EduSpark</span>
              </div>
              <p style={{ color: 'var(--text-subtle)', fontSize: 14, lineHeight: 1.7 }}>
    Powered by AI. Driven by Learning. Empowering Every Young Mind.
              </p>
            </div>
            {[
              { title: 'Product', links: ['Classes', 'Subjects', 'AI Tutor', 'Practice', 'Leaderboard'] },
              { title: 'Company', links: ['About', 'Blog', 'Careers', 'Press'] },
              { title: 'Support', links: ['Help Center', 'Privacy Policy', 'Terms', 'Contact'] },
            ].map((col) => (
              <div key={col.title}>
                <div style={{ fontWeight: 700, marginBottom: 16, color: 'white' }}>{col.title}</div>
                {col.links.map(l => (
                  <div key={l} style={{ color: 'var(--text-subtle)', fontSize: 14, marginBottom: 10, cursor: 'pointer', transition: 'color 0.2s' }}
                    onMouseEnter={e => (e.target as HTMLDivElement).style.color = 'white'}
                    onMouseLeave={e => (e.target as HTMLDivElement).style.color = 'var(--text-subtle)'}
                  >{l}</div>
                ))}
              </div>
            ))}
          </div>
          <div style={{ borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
            <span style={{ color: 'var(--muted-foreground)', fontSize: 13 }}>© 2025 EduSpark. All rights reserved.</span>
            <div style={{ display: 'flex', gap: 20 }}>
              {['Twitter', 'Instagram', 'YouTube', 'Discord'].map(s => (
                <span key={s} style={{ color: 'var(--muted-foreground)', fontSize: 13, cursor: 'pointer' }}
                  onMouseEnter={e => (e.target as HTMLSpanElement).style.color = 'var(--primary)'}
                  onMouseLeave={e => (e.target as HTMLSpanElement).style.color = 'var(--muted-foreground)'}
                >{s}</span>
              ))}
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
