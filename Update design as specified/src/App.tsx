import { useEffect, useState } from 'react'
import Navbar from './components/Navbar'
import Landing from './pages/Landing'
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

export type ThemeMode = 'light' | 'dark' | 'sea-blue' | 'blood-red'

export default function App() {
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

  const navigate = (p: Page) => {
    setPage(p)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const renderPage = () => {
    switch (page) {
      case 'landing':
        return <Landing navigate={navigate} />
      case 'dashboard':
        return <Dashboard navigate={navigate} />
      case 'classes':
        return (
          <ClassSelection
            navigate={navigate}
            onSelect={(c) => { setSelectedClass(c); navigate('board') }}
          />
        )
      case 'board':
        return (
          <BoardSelection
            navigate={navigate}
            selectedClass={selectedClass}
            onSelect={(b) => { setSelectedBoard(b); navigate('subjects') }}
          />
        )
      case 'subjects':
        return <Subjects navigate={navigate} selectedClass={selectedClass} selectedBoard={selectedBoard} />
      case 'ai-tutor':
        return <AITutor navigate={navigate} />
      case 'quiz':
        return <Quiz navigate={navigate} />
      case 'leaderboard':
        return <Leaderboard navigate={navigate} />
      case 'profile':
        return <Profile navigate={navigate} mode={mode} onModeChange={setMode} />
      case 'saved-notes':
        return <SavedNotes navigate={navigate} />
      case 'exam-prep':
        return <ExamPrep navigate={navigate} selectedClass={selectedClass} selectedBoard={selectedBoard} />
      case 'daily-challenge':
        return <DailyChallenge navigate={navigate} />
      default:
        return <Landing navigate={navigate} />
    }
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--background)' }}>
      <Navbar page={page} navigate={navigate} />
      {renderPage()}
    </div>
  )
}
