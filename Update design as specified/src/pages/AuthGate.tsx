import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { ApiError, setAuthToken } from '../api/client'
import { authService, type AuthSession } from '../api/services'
import { PASSWORD_HINT, passwordStrengthError } from '../utils/passwordStrength'
import GoogleSignInButton from '../components/GoogleSignInButton'
import SubjectMultiSelect from '../components/SubjectMultiSelect'
import { curriculumService } from '../api/services'
import logoCircle from '../imports/logo-circle.png'
import './AuthGate.css'

interface Props {
  notice: string | null
  onAuthed: (session: AuthSession) => void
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
const GOALS = ['School studies', 'Board exams', 'Homework help', 'Concept clarity', 'Olympiads']

const ROMAN_TO_NUMBER: Record<string, number> = {
  I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9, X: 10, XI: 11, XII: 12,
}

function boardMatchesApiName(apiName: string, selected: string) {
  if (apiName === selected) return true
  if (selected === 'State Board' && apiName === 'STATE') return true
  return apiName.toLowerCase() === selected.toLowerCase()
}

const EMPTY_SIGNUP = {
  full_name: '',
  email: '',
  password: '',
  password_confirm: '',
  bio: '',
  class_roman: '',
  board_code: '',
  stream: '',
  study_goal: '',
}

type Panel = 'home' | 'signin' | 'signup'

function fieldText(error: unknown) {
  return typeof error === 'string' ? error : ''
}

export default function AuthGate({ notice, onAuthed }: Props) {
  const [panel, setPanel] = useState<Panel>('home')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [signup, setSignup] = useState(EMPTY_SIGNUP)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState(notice || '')
  const [busy, setBusy] = useState(false)
  const [signupOtp, setSignupOtp] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [emailVerified, setEmailVerified] = useState(false)
  const [emailVerificationToken, setEmailVerificationToken] = useState('')
  const [verifyBusy, setVerifyBusy] = useState(false)
  const [studySubjects, setStudySubjects] = useState<string[]>([])
  const [classSubjectOptions, setClassSubjectOptions] = useState<string[]>([])
  const [subjectsLoading, setSubjectsLoading] = useState(false)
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

  const needsStream = SENIOR.has(signup.class_roman)

  const subjectsReady = Boolean(
    signup.class_roman && signup.board_code && (!needsStream || signup.stream),
  )

  useEffect(() => {
    if (!subjectsReady) {
      setClassSubjectOptions([])
      setStudySubjects([])
      return
    }

    const classNumber = ROMAN_TO_NUMBER[signup.class_roman]
    if (!classNumber) return

    let cancelled = false
    setSubjectsLoading(true)

    ;(async () => {
      try {
        const levels = await curriculumService.getClasses()
        const level = levels.find((row) => row.number === classNumber)
        if (!level) return
        const { boards } = await curriculumService.getBoardsForClass(level.id)
        const board = boards.find((row) => boardMatchesApiName(row.name, signup.board_code))
        if (!board) return
        const stream = needsStream ? signup.stream : undefined
        const data = await curriculumService.getSubjectsForBoard(board.id, level.id, stream)
        if (cancelled) return
        const names = data.subjects.map((subject) => subject.name)
        setClassSubjectOptions(names)
        setStudySubjects((current) => current.filter((name) => names.includes(name)))
      } catch {
        if (!cancelled) setClassSubjectOptions([])
      } finally {
        if (!cancelled) setSubjectsLoading(false)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [signup.class_roman, signup.board_code, signup.stream, subjectsReady, needsStream])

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

  const storyButtons = useMemo(
    () => [
      { id: 'signin' as const, label: 'Sign in' },
      { id: 'signup' as const, label: 'Sign up' },
    ],
    [],
  )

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
    setFormError(
      'EduSpark could not be reached. Start Django on port 8000, then use http://localhost:8443 (or refresh after npm run dev).',
    )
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
    else if (!emailVerified || !emailVerificationToken) {
      next.email_verification = 'Verify your email before creating an account.'
    }
    if (!signup.password) next.password = 'Password is required.'
    else {
      const passwordError = passwordStrengthError(signup.password)
      if (passwordError) next.password = passwordError
    }
    if (signup.password !== signup.password_confirm) next.password_confirm = 'Passwords do not match.'
    if (signup.bio.trim().length < 8) next.bio = 'Tell us a little more in your bio.'
    if (!signup.class_roman) next.class_roman = 'Choose a class from I to XII.'
    if (!signup.board_code) next.board_code = 'Choose your board.'
    if (needsStream && !signup.stream) next.stream = 'Classes X, XI, and XII need a stream.'
    if (!studySubjects.length) next.study_subjects = 'Pick at least one subject you want to study.'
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
        study_subjects: studySubjects,
        email_verification_token: emailVerificationToken,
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
    if (key === 'class_roman' || key === 'board_code' || key === 'stream') {
      setStudySubjects([])
    }
    if (key === 'email') {
      setSignupOtp('')
      setOtpSent(false)
      setEmailVerified(false)
      setEmailVerificationToken('')
    }
  }

  const handleEmailVerify = async () => {
    const address = signup.email.trim()
    if (!address) {
      setErrors({ email: 'Email is required.' })
      return
    }
    setVerifyBusy(true)
    setFormError('')
    setErrors((current) => {
      const next = { ...current }
      delete next.email_verification
      delete next.signup_otp
      return next
    })
    try {
      if (!otpSent) {
        await authService.signupSendOtp(address)
        setOtpSent(true)
        setFormError('We sent a 6-digit code to your email. It expires in 10 minutes.')
        return
      }
      const code = signupOtp.trim()
      if (!code) {
        setErrors((current) => ({ ...current, signup_otp: 'Enter the code from your email.' }))
        return
      }
      const result = await authService.signupVerifyOtp(address, code)
      setEmailVerificationToken(result.email_verification_token)
      setEmailVerified(true)
      setFormError('Email verified. You can finish signing up.')
    } catch (error) {
      fail(error)
    } finally {
      setVerifyBusy(false)
    }
  }

  return (
    <main className="gate">
      <section className="gate-story">
        <div className="gate-brand" aria-label="EduSpark">
          <img src={logoCircle} alt="" className="gate-brand__logo" />
          <span className="gate-brand__name">EduSpark</span>
        </div>
        <div className="gate-story__body">
          <h1>A desk for <em>Classes I–XII</em>, shaped around your board.</h1>
          <p className="gate-lead">
            Sign in once and EduSpark keeps a 48-hour session. Your class, board, stream, and subjects travel with you into lessons, quizzes, and the AI tutor.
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
                <p>Notes, mock tests, and a tutor tuned to the subjects you pick.</p>
              </div>
            </li>
          </ul>
        </div>
        <div className="gate-actions gate-story__actions">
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
                Same browser, valid token? You skip this screen and land on your home page.
              </p>
            </div>
          </div>
        )}

        {panel === 'signin' && (
          <form className="gate-card" onSubmit={submitSignIn} noValidate>
            <h2 id="gate-signin-title">Sign in</h2>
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
                  <p className="google-hint">
                    Google Cloud → Credentials → your <strong>Web</strong> client → Authorized JavaScript origins must include{' '}
                    <code>{window.location.origin}</code> (no trailing slash).
                  </p>
                </>
              ) : (
                <p className="google-hint">
                  Google Sign-In: set <code>GOOGLE_CLIENT_ID</code> in the backend <code>.env</code> (OAuth Web client).
                </p>
              )}
            </div>
            <p className="switch-line">
              New here? <button type="button" onClick={() => open('signup')}>Create an account</button>
              {' · '}
              <button type="button" onClick={() => open('home')}>Back</button>
            </p>
          </form>
        )}

        {panel === 'signup' && (
          <form className="gate-card" onSubmit={submitSignUp} noValidate>
            <h2 id="gate-signup-title">Create your desk</h2>
            <p className="sub">This becomes your profile. Classes X–XII also choose a stream.</p>
            {formError && <div className="form-alert" role="alert">{formError}</div>}
            <div className="form-grid two">
              <Field label="Name" error={errors.full_name}>
                <input value={signup.full_name} autoComplete="name" onChange={(event) => setSignupField('full_name', event.target.value)} />
              </Field>
              <Field
                className="span-2"
                label="Email"
                error={errors.email || errors.email_verification}
              >
                <div className="email-verify-row">
                  <input
                    type="email"
                    autoComplete="email"
                    value={signup.email}
                    readOnly={emailVerified}
                    aria-invalid={Boolean(errors.email || errors.email_verification)}
                    onChange={(event) => setSignupField('email', event.target.value)}
                  />
                  <button
                    type="button"
                    className="email-verify-btn"
                    disabled={verifyBusy || emailVerified}
                    onClick={() => void handleEmailVerify()}
                  >
                    {verifyBusy ? '…' : emailVerified ? 'Verified' : 'Verify'}
                  </button>
                </div>
                {emailVerified && <span className="field-hint">Email verified.</span>}
                {!emailVerified && otpSent && (
                  <div className="email-otp-row">
                    <input
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      placeholder="6-digit code"
                      value={signupOtp}
                      aria-invalid={Boolean(errors.signup_otp)}
                      onChange={(event) => setSignupOtp(event.target.value.replace(/\D/g, '').slice(0, 6))}
                    />
                  </div>
                )}
                {errors.signup_otp && <span className="err">{errors.signup_otp}</span>}
              </Field>
              <Field label="Password" error={errors.password} hint={PASSWORD_HINT}>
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
              <Field
                className="span-2"
                label="Subjects you want to study"
                error={errors.study_subjects}
                hint={
                  subjectsReady
                    ? 'Add subjects for your class. Only these will appear on your desk.'
                    : 'Choose class, board' + (needsStream ? ', and stream' : '') + ' first.'
                }
              >
                <SubjectMultiSelect
                  options={classSubjectOptions}
                  value={studySubjects}
                  onChange={setStudySubjects}
                  loading={subjectsLoading}
                  disabled={!subjectsReady}
                  placeholder={subjectsReady ? 'Add a subject' : 'Select class and board first'}
                />
              </Field>
              <Field label="I want help with" error={errors.study_goal}>
                <select value={signup.study_goal} onChange={(event) => setSignupField('study_goal', event.target.value)}>
                  <option value="">Select a goal</option>
                  {GOALS.map((goal) => <option key={goal} value={goal}>{goal}</option>)}
                </select>
              </Field>
              <button
                className="gate-btn ink span-2"
                type="submit"
                disabled={busy || !emailVerified}
                style={{ gridColumn: '1 / -1' }}
                title={emailVerified ? undefined : 'Verify your email first'}
              >
                {busy ? 'Creating account…' : 'Sign up'}
              </button>
            </div>
            <p className="switch-line">
              Already have an account? <button type="button" onClick={() => open('signin')}>Sign in</button>
              {' · '}
              <button type="button" onClick={() => open('home')}>Back</button>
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
  hint,
  className,
  children,
}: {
  label: string
  error?: string
  hint?: string
  className?: string
  children: ReactNode
}) {
  return (
    <div className={`field ${className || ''}`}>
      <label>{label}</label>
      {children}
      {hint && !error && <span className="field-hint">{hint}</span>}
      {fieldText(error) && <span className="err">{error}</span>}
    </div>
  )
}
