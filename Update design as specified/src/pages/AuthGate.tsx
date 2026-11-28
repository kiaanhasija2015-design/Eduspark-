import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { ApiError, setAuthToken } from '../api/client'
import { authService, type AuthSession } from '../api/services'
import type { ThemeMode } from '../App'
import GoogleSignInButton from '../components/GoogleSignInButton'
import ThemeToggle from '../components/ThemeToggle'
import './AuthGate.css'

interface Props {
  notice: string | null
  onAuthed: (session: AuthSession) => void
  mode: ThemeMode
  onModeChange: (mode: ThemeMode) => void
}

const CLASSES = [
  ['I', 'Class I'],
  ['II', 'Class II'],
  ['III', 'Class III'],
  ['IV', 'Class IV'],
  ['V', 'Class V'],
  ['VI', 'Class VI'],
  ['VII', 'Class VII'],
  ['VIII', 'Class VIII'],
  ['IX', 'Class IX'],
  ['X', 'Class X'],
  ['XI', 'Class XI'],
  ['XII', 'Class XII'],
] as const

const SENIOR = new Set(['X', 'XI', 'XII'])
const BOARDS = ['CBSE', 'ICSE', 'IGCSE', 'IB', 'CISCE', 'State Board']
const STREAMS = ['Science', 'Commerce', 'Humanities', 'Vocational']
const SUBJECTS = [
  'Mathematics', 'Science', 'Physics', 'Chemistry', 'Biology', 'English', 'Hindi',
  'Social Science', 'History', 'Geography', 'Computer Science', 'Accountancy',
  'Economics', 'Business Studies', 'Sanskrit', 'Art',
]
const GOALS = ['School studies', 'Board exams', 'Homework help', 'Concept clarity', 'Olympiads']

const EMPTY_SIGNUP = {
  full_name: '',
  email: '',
  password: '',
  password_confirm: '',
  bio: '',
  class_roman: '',
  board_code: '',
  stream: '',
  favourite_subject: '',
  study_goal: '',
}

type Panel = 'home' | 'signin' | 'signup'

function fieldText(error: unknown) {
  return typeof error === 'string' ? error : ''
}

export default function AuthGate({ notice, onAuthed, mode, onModeChange }: Props) {
  const [panel, setPanel] = useState<Panel>('home')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [signup, setSignup] = useState(EMPTY_SIGNUP)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState(notice || '')
  const [busy, setBusy] = useState(false)
  const [googleClientId, setGoogleClientId] = useState(
    () => (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim() || '',
  )

  useEffect(() => {
    if (googleClientId) return
    authService
      .googleConfig()
      .then((cfg) => {
        if (cfg.enabled && cfg.client_id) setGoogleClientId(cfg.client_id)
      })
      .catch(() => {})
  }, [googleClientId])

  const handleGoogleCredential = useCallback(
    async (credential: string) => {
      setBusy(true)
      setFormError('')
      setErrors({})
      try {
        finish(await authService.googleSignIn(credential))
      } catch (error) {
        fail(error)
      } finally {
        setBusy(false)
      }
    },
    // finish/fail are stable enough for this screen lifecycle
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )

  const needsStream = SENIOR.has(signup.class_roman)
  const storyButtons = useMemo(() => ([
    { id: 'signin' as const, label: 'Sign in' },
    { id: 'signup' as const, label: 'Sign up' },
  ]), [])

  const open = (next: Panel) => {
    setPanel(next)
    setErrors({})
    setFormError('')
  }

  const finish = (session: AuthSession) => {
    const access = session.tokens?.access
    if (!access) {
      setFormError('The server did not return a sign-in token. Please try again.')
      return
    }
    setAuthToken(access)
    onAuthed(session)
  }

  const fail = (error: unknown) => {
    if (error instanceof ApiError) {
      setErrors(error.fields)
      const fieldKeys = Object.keys(error.fields).filter((key) => key !== '_form')
      setFormError(error.fields._form || (fieldKeys.length ? '' : error.message))
      return
    }
    setFormError('EduSpark could not be reached. Check that the server is running and try again.')
  }

  const submitSignIn = async (event: FormEvent) => {
    event.preventDefault()
    const next: Record<string, string> = {}
    if (!email.trim()) next.email = 'Email is required.'
    if (!password) next.password = 'Password is required.'
    setErrors(next)
    setFormError('')
    if (Object.keys(next).length) return
    setBusy(true)
    try {
      finish(await authService.signin({ email: email.trim(), password }))
    } catch (error) {
      fail(error)
    } finally {
      setBusy(false)
    }
  }

  const submitSignUp = async (event: FormEvent) => {
    event.preventDefault()
    const next: Record<string, string> = {}
    if (signup.full_name.trim().length < 2) next.full_name = 'Name must be at least 2 characters.'
    if (!signup.email.trim()) next.email = 'Email is required.'
    if (signup.password.length < 8) next.password = 'Password must be at least 8 characters.'
    if (signup.password !== signup.password_confirm) next.password_confirm = 'Passwords do not match.'
    if (signup.bio.trim().length < 8) next.bio = 'Tell us a little more in your bio.'
    if (!signup.class_roman) next.class_roman = 'Choose a class from I to XII.'
    if (!signup.board_code) next.board_code = 'Choose your board.'
    if (needsStream && !signup.stream) next.stream = 'Classes X, XI, and XII need a stream.'
    if (!signup.favourite_subject) next.favourite_subject = 'Choose a favourite subject.'
    if (!signup.study_goal) next.study_goal = 'Choose what you want help with.'
    setErrors(next)
    setFormError('')
    if (Object.keys(next).length) return
    setBusy(true)
    try {
      finish(await authService.signup({
        ...signup,
        full_name: signup.full_name.trim(),
        email: signup.email.trim(),
        bio: signup.bio.trim(),
        stream: needsStream ? signup.stream : '',
      }))
    } catch (error) {
      fail(error)
    } finally {
      setBusy(false)
    }
  }

  const setSignupField = (key: keyof typeof EMPTY_SIGNUP, value: string) => {
    setSignup((current) => {
      const next = { ...current, [key]: value }
      if (key === 'class_roman' && !SENIOR.has(value)) next.stream = ''
      return next
    })
  }

  return (
    <main className="gate">
      <div className="gate-theme-bar">
        <ThemeToggle mode={mode} onModeChange={onModeChange} className="theme-toggle--gate" />
      </div>
      <section className="gate-story">
        <div>
          <div className="gate-mark"><i>E</i> EduSpark</div>
          <h1>A desk for <em>Classes I–XII</em>, shaped around your board.</h1>
          <p className="gate-lead">
            Sign in once and EduSpark keeps a 48-hour session. Your class, board, stream, and favourite subject travel with you into lessons, quizzes, and the AI tutor.
          </p>
          <div className="roman-rail" aria-hidden="true">
            {CLASSES.map(([roman]) => <span key={roman}>{roman}</span>)}
          </div>
          <ul className="gate-points">
            <li>
              <span className="point-icon">I</span>
              <div>
                <strong>Class in Roman numerals</strong>
                <p>From Class I through Class XII, including senior streams.</p>
              </div>
            </li>
            <li>
              <span className="point-icon">CB</span>
              <div>
                <strong>CBSE, ICSE, IGCSE, IB, CISCE</strong>
                <p>Pick the board your school actually follows.</p>
              </div>
            </li>
            <li>
              <span className="point-icon">✦</span>
              <div>
                <strong>Practice that remembers you</strong>
                <p>Notes, mock tests, and a tutor that starts from your favourite subject.</p>
              </div>
            </li>
          </ul>
        </div>
        <div className="gate-actions">
          {storyButtons.map((button) => (
            <button
              key={button.id}
              type="button"
              className={`gate-btn ${panel === button.id ? 'is-active' : button.id === 'signup' ? 'primary' : 'ghost'}`}
              onClick={() => open(button.id)}
            >
              {button.label}
            </button>
          ))}
        </div>
      </section>

      <section className="gate-panel">
        {panel === 'home' && (
          <div className="gate-launch">
            <div className="gate-launch__glow" aria-hidden="true" />
            <div className="gate-launch__inner">
              <p className="gate-launch__eyebrow">
                <span className="gate-pulse" />
                Built for CBSE · ICSE · IGCSE · IB & more
              </p>
              {formError && <div className="form-alert" role="alert">{formError}</div>}
              <h2 className="gate-launch__title">
                Turn your <span className="gate-launch__gradient">class & board</span>
                <br />
                into a personal study OS.
              </h2>
              <p className="gate-launch__lead">
                One signup. Your profile, tutor, quizzes, and notes remember Class I–XII—streams included for senior years.
              </p>
              <div className="gate-launch__chips" aria-hidden="true">
                {['48h secure sessions', 'AI tutor', 'Daily challenges', 'Leaderboard'].map((tag) => (
                  <span key={tag}>{tag}</span>
                ))}
              </div>
              <div className="gate-paths">
                <button type="button" className="gate-path gate-path--new" onClick={() => open('signup')}>
                  <span className="gate-path__badge">New</span>
                  <span className="gate-path__icon" aria-hidden="true">✦</span>
                  <span className="gate-path__body">
                    <strong>Create your desk</strong>
                    <span>Name, class, board, stream & goals—set once, study everywhere.</span>
                  </span>
                  <span className="gate-path__arrow" aria-hidden="true">→</span>
                </button>
                <button type="button" className="gate-path gate-path--back" onClick={() => open('signin')}>
                  <span className="gate-path__badge gate-path__badge--muted">Back</span>
                  <span className="gate-path__icon gate-path__icon--soft" aria-hidden="true">↩</span>
                  <span className="gate-path__body">
                    <strong>Pick up where you left off</strong>
                    <span>Sign in with email—we verify your session in the database.</span>
                  </span>
                  <span className="gate-path__arrow" aria-hidden="true">→</span>
                </button>
              </div>
              <p className="gate-launch__foot">
                Same browser, valid token? You skip this screen and land on your dashboard.
              </p>
            </div>
          </div>
        )}

        {panel === 'signin' && (
          <form className="gate-card" onSubmit={submitSignIn} noValidate>
            <h2>Sign in</h2>
            <p className="sub">Use the email and password from your EduSpark account.</p>
            {formError && <div className="form-alert" role="alert">{formError}</div>}
            <div className="form-grid">
              <Field label="Email" error={errors.email}>
                <input
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  aria-invalid={Boolean(errors.email)}
                />
              </Field>
              <Field label="Password" error={errors.password}>
                <input
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  aria-invalid={Boolean(errors.password)}
                />
              </Field>
              <button className="gate-btn ink" type="submit" disabled={busy}>
                {busy ? 'Signing in…' : 'Sign in'}
              </button>
              {googleClientId ? (
                <>
                  <div className="gate-divider" role="separator">
                    <span>or</span>
                  </div>
                  <GoogleSignInButton
                    clientId={googleClientId}
                    disabled={busy}
                    onCredential={handleGoogleCredential}
                    onError={(msg) => setFormError(msg)}
                  />
                </>
              ) : (
                <p className="google-hint">
                  Google Sign-In: set <code>GOOGLE_CLIENT_ID</code> in the backend <code>.env</code> (OAuth Web client).
                </p>
              )}
            </div>
            <p className="switch-line">
              New here? <button type="button" onClick={() => open('signup')}>Create an account</button>
            </p>
          </form>
        )}

        {panel === 'signup' && (
          <form className="gate-card" onSubmit={submitSignUp} noValidate>
            <h2>Create your desk</h2>
            <p className="sub">This becomes your profile. Classes X–XII also choose a stream.</p>
            {formError && <div className="form-alert" role="alert">{formError}</div>}
            <div className="form-grid two">
              <Field label="Name" error={errors.full_name}>
                <input value={signup.full_name} autoComplete="name" onChange={(event) => setSignupField('full_name', event.target.value)} />
              </Field>
              <Field label="Email" error={errors.email}>
                <input type="email" autoComplete="email" value={signup.email} onChange={(event) => setSignupField('email', event.target.value)} />
              </Field>
              <Field label="Password" error={errors.password}>
                <input type="password" autoComplete="new-password" value={signup.password} onChange={(event) => setSignupField('password', event.target.value)} />
              </Field>
              <Field label="Confirm password" error={errors.password_confirm}>
                <input type="password" autoComplete="new-password" value={signup.password_confirm} onChange={(event) => setSignupField('password_confirm', event.target.value)} />
              </Field>
              <Field className="span-2" label="Bio" error={errors.bio}>
                <textarea
                  value={signup.bio}
                  maxLength={400}
                  placeholder="A sentence or two about how you like to study."
                  onChange={(event) => setSignupField('bio', event.target.value)}
                />
              </Field>
              <Field label="Class" error={errors.class_roman}>
                <select value={signup.class_roman} onChange={(event) => setSignupField('class_roman', event.target.value)}>
                  <option value="">Select class</option>
                  {CLASSES.map(([roman, label]) => <option key={roman} value={roman}>{label}</option>)}
                </select>
              </Field>
              <Field label="Board" error={errors.board_code}>
                <select value={signup.board_code} onChange={(event) => setSignupField('board_code', event.target.value)}>
                  <option value="">Select board</option>
                  {BOARDS.map((board) => <option key={board} value={board}>{board}</option>)}
                </select>
              </Field>
              {needsStream && (
                <Field className="span-2" label="Stream" error={errors.stream}>
                  <select value={signup.stream} onChange={(event) => setSignupField('stream', event.target.value)}>
                    <option value="">Select stream</option>
                    {STREAMS.map((stream) => <option key={stream} value={stream}>{stream}</option>)}
                  </select>
                </Field>
              )}
              <Field label="Favourite subject" error={errors.favourite_subject}>
                <select value={signup.favourite_subject} onChange={(event) => setSignupField('favourite_subject', event.target.value)}>
                  <option value="">Select subject</option>
                  {SUBJECTS.map((subject) => <option key={subject} value={subject}>{subject}</option>)}
                </select>
              </Field>
              <Field label="I want help with" error={errors.study_goal}>
                <select value={signup.study_goal} onChange={(event) => setSignupField('study_goal', event.target.value)}>
                  <option value="">Select a goal</option>
                  {GOALS.map((goal) => <option key={goal} value={goal}>{goal}</option>)}
                </select>
              </Field>
              <button className="gate-btn ink span-2" type="submit" disabled={busy} style={{ gridColumn: '1 / -1' }}>
                {busy ? 'Creating account…' : 'Sign up'}
              </button>
            </div>
            <p className="switch-line">
              Already have an account? <button type="button" onClick={() => open('signin')}>Sign in</button>
            </p>
          </form>
        )}
      </section>
    </main>
  )
}

function Field({
  label,
  error,
  className,
  children,
}: {
  label: string
  error?: string
  className?: string
  children: ReactNode
}) {
  return (
    <div className={`field ${className || ''}`}>
      <label>{label}</label>
      {children}
      {fieldText(error) && <span className="err">{error}</span>}
    </div>
  )
}
