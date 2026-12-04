import { useTheme } from '../hooks/useTheme'

const Lune = () => (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
    <path d="M13.5 10.2A6 6 0 0 1 5.8 2.5a6 6 0 1 0 7.7 7.7Z" fill="currentColor" />
  </svg>
)
const Soleil = () => (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
    <circle cx="8" cy="8" r="3.2" fill="currentColor" />
    <path
      d="M8 1v1.8M8 13.2V15M1 8h1.8M13.2 8H15M3 3l1.3 1.3M11.7 11.7 13 13M3 13l1.3-1.3M11.7 4.3 13 3"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
  </svg>
)

/** Bascule clair / sombre : seules des variables CSS changent, 0 octet réseau. */
export default function ThemeToggle() {
  const [theme, basculer] = useTheme()
  const sombre = theme === 'dark'
  return (
    <button type="button" className="theme-bouton" onClick={basculer} aria-pressed={sombre}>
      {sombre ? <Soleil /> : <Lune />}
      <span>{sombre ? 'Mode Clair' : 'Mode Sombre'}</span>
    </button>
  )
}
