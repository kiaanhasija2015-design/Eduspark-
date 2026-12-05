import { useEffect, useState } from 'react'
import Navbar from './components/Navbar'
import Dashboard from './pages/Dashboard'
import ClassSelection from './pages/ClassSelection'
import BoardSelection from './pages/BoardSelection'
import Subjects from './pages/Subjects'
import AITutor from './pages/AITutor'
import Quiz from './pages/Quiz'
import Leaderboard from './pages/Leaderboard'
import Profile from './pages/Profile'
import SavedNotes from './pages/SavedNotes'
import ExamPrep from './pages/ExamPrep'
import DailyChallenge from './pages/DailyChallenge'
import Friends from './pages/Friends'
import AuthGate from './pages/AuthGate'
import Landing from './pages/Landing'
import { clearAuthToken, getAuthToken } from './api/client'
import { authService, type AuthProfile, type AuthSession, type AuthUser } from './api/services'
import './pages/AuthGate.css'

export type Page =
  | 'landing'
  | 'dashboard'
  | 'classes'
  | 'board'
  | 'subjects'
  | 'ai-tutor'
  | 'quiz'
  | 'leaderboard'
  | 'profile'
  | 'saved-notes'
  | 'exam-prep'
  | 'daily-challenge'
  | 'friends'

export type ThemeMode = 'light' | 'dark' | 'sea-blue' | 'blood-red'

type AuthState =
  | { status: 'checking' }
  | { status: 'guest'; notice: string | null }
  | { status: 'ready'; user: AuthUser; profile: AuthProfile | null }

export default function App() {
  const [auth, setAuth] = useState<AuthState>({ status: 'checking' })
  const [mode, setMode] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem('eduspark-mode')
      return saved === 'dark' || saved === 'sea-blue' || saved === 'blood-red' ? saved : 'light'
    } catch {
      return 'light'
    }
  })
  useEffect(() => {
    document.documentElement.dataset.mode = mode
    try { localStorage.setItem('eduspark-mode', mode) } catch { /* Storage may be disabled. */ }
  }, [mode])
  const [page, setPage] = useState<Page>('landing')
  const [selectedClass, setSelectedClass] = useState<number>(10)
  const [selectedBoard, setSelectedBoard] = useState<string>('CBSE')

  useEffect(() => {
    document.title = 'EduSpark'
    const token = getAuthToken()
    if (!token) {
      setAuth({ status: 'guest', notice: null })
      return
    }
    let cancelled = false
    authService.session()
      .then((session) => {
        if (!cancelled) setAuth({ status: 'ready', user: session.user, profile: session.profile })
      })
      .catch((error: Error) => {
        if (cancelled) return
        clearAuthToken()
        setAuth({ status: 'guest', notice: error.message || 'Please sign in again.' })
      })
    return () => { cancelled = true }
  }, [])

  const patchProfile = (patch: Partial<NonNullable<AuthSession['profile']>>) => {
    setAuth((prev) => {
      if (prev.status !== 'ready' || !prev.profile) return prev
      return { ...prev, profile: { ...prev.profile, ...patch } }
    })
  }

  const enterApp = (session: AuthSession) => {
    setAuth({ status: 'ready', user: session.user, profile: session.profile })
    if (session.profile?.class_number) {
      setSelectedClass(session.profile.class_number)
    }
    if (session.profile?.board_code) {
      setSelectedBoard(session.profile.board_code === 'STATE' ? 'State Board' : session.profile.board_code)
    }
    setPage('landing')
  }

  useEffect(() => {
    if (auth.status !== 'ready' || !auth.profile) return
    if (auth.profile.class_number) setSelectedClass(auth.profile.class_number)
    const code = auth.profile.board_code
    if (code) {
      setSelectedBoard(code === 'STATE' ? 'State Board' : code)
    }
  }, [auth])

  const signOut = async () => {
    try {
      await authService.logout()
    } catch {
      // The token is already unusable. Clearing it locally is enough.
    }
    clearAuthToken()
    setAuth({ status: 'guest', notice: 'You have signed out.' })
    setPage('landing')
  }

  const navigate = (p: Page) => {
    setPage(p)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (auth.status === 'checking') {
    return (
      <div className="gate-splash">
        <div>
          <strong>EduSpark</strong>
          <span>Checking your session…</span>
        </div>
      </div>
    )
  }

  if (auth.status === 'guest') {
    return <AuthGate notice={auth.notice} onAuthed={enterApp} />
  }

  const renderPage = () => {
    switch (page) {
      case 'landing':
        return <Landing navigate={navigate} />
      case 'dashboard':
        return (
          <Dashboard
            navigate={navigate}
            user={auth.user}
            profile={auth.profile}
            profileVersion={`${auth.profile?.xp_points ?? 0}-${auth.profile?.daily_streak ?? 0}`}
          />
        )
      case 'classes':
        return <ClassSelection navigate={navigate} profile={auth.profile} />
      case 'board':
        return (
          <BoardSelection
            navigate={navigate}
            selectedClass={selectedClass}
            onSelect={(b) => { setSelectedBoard(b); navigate('subjects') }}
          />
        )
      case 'subjects':
        return (
          <Subjects
            navigate={navigate}
            selectedClass={selectedClass}
            selectedBoard={selectedBoard}
            profile={auth.profile}
          />
        )
      case 'ai-tutor':
        return <AITutor navigate={navigate} userName={auth.user.full_name} />
      case 'quiz':
        return <Quiz navigate={navigate} />
      case 'leaderboard':
        return <Leaderboard navigate={navigate} />
      case 'profile':
        return (
          <Profile
            navigate={navigate}
            mode={mode}
            onModeChange={setMode}
            user={auth.user}
            profile={auth.profile}
            onSignOut={signOut}
          />
        )
      case 'saved-notes':
        return <SavedNotes navigate={navigate} userId={auth.user.id} />
      case 'exam-prep':
        return (
          <ExamPrep
            navigate={navigate}
            selectedClass={selectedClass}
            selectedBoard={selectedBoard}
            profile={auth.profile}
          />
        )
      case 'daily-challenge':
        return (
          <DailyChallenge
            navigate={navigate}
            profile={auth.profile}
            onProfileStatsUpdate={patchProfile}
          />
        )
      case 'friends':
        return <Friends navigate={navigate} user={auth.user} />
      default:
        return (
          <Dashboard
            navigate={navigate}
            user={auth.user}
            profile={auth.profile}
            profileVersion={`${auth.profile?.xp_points ?? 0}-${auth.profile?.daily_streak ?? 0}`}
          />
        )
    }
  }

  const initial = auth.user.full_name.trim().charAt(0).toUpperCase() || 'E'

  return (
    <div style={{ minHeight: '100vh', background: 'var(--background)' }}>
      <Navbar page={page} navigate={navigate} initial={initial} onSignOut={signOut} />
      {renderPage()}
    </div>
  )
}
