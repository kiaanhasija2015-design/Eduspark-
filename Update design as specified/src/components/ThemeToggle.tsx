import type { ThemeMode } from '../App'

export function isDarkTheme(mode: ThemeMode): boolean {
  return mode === 'dark' || mode === 'blood-red'
}

export function toggleLightDark(mode: ThemeMode): ThemeMode {
  return isDarkTheme(mode) ? 'light' : 'dark'
}

interface Props {
  mode: ThemeMode
  onModeChange: (mode: ThemeMode) => void
  className?: string
}

export default function ThemeToggle({ mode, onModeChange, className }: Props) {
  const dark = isDarkTheme(mode)

  return (
    <button
      type="button"
      className={`theme-toggle${className ? ` ${className}` : ''}`}
      onClick={() => onModeChange(toggleLightDark(mode))}
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={dark ? 'Light mode' : 'Dark mode'}
    >
      <span className="theme-toggle__track" aria-hidden="true">
        <span className={`theme-toggle__thumb${dark ? ' is-dark' : ''}`} />
      </span>
      <span className="theme-toggle__icon" aria-hidden="true">
        {dark ? (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
          </svg>
        ) : (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
          </svg>
        )}
      </span>
      <span className="theme-toggle__label">{dark ? 'Light' : 'Dark'}</span>
    </button>
  )
}