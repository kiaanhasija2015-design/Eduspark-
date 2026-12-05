import '../pages/AuthGate.css'

interface Props {
  /** When true, hero fills viewport below app nav (logged-in home). */
  embedded?: boolean
}

const FLOATS = ['📐', '🔬', '📚', '🔭', '🎨', '📏', '🧲'] as const

export default function MarketingHero({ embedded = false }: Props) {
  return (
    <section
      className="gate-hero"
      style={embedded ? { minHeight: 'calc(100vh - 68px)' } : { minHeight: '100vh' }}
    >
      <div className="gate-hero-page">
        <div className="gate-hero__backdrop">
          <div className="gate-hero__floats" aria-hidden="true">
            {FLOATS.map((icon, i) => (
              <span key={icon} className={`float float--${i + 1}`}>
                {icon}
              </span>
            ))}
          </div>

          <div className="gate-hero__content">
            <p className="gate-hero__badge">
              <span className="gate-pulse" />
              AI-Powered Learning for Classes I–XII
            </p>
            <h1 className="gate-hero__title">
              Learn Smarter with{' '}
              <span className="gate-hero__accent">AI-Powered</span>
              <br />
              Education
            </h1>
            <p className="gate-hero__sub">
              Master every subject from Class I to XII with personalized AI tutoring, gamified lessons,
              interactive quizzes, and smart revision tools—shaped around your board and the subjects you pick.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}