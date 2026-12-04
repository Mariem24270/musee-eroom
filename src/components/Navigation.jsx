import { NavLink } from 'react-router-dom'
import { SALLES } from '../salles'
import ThemeToggle from './ThemeToggle'

// Barre supérieure : frise chronologique des salles (en complément des portails 3D)
// et bouton de thème clair / sombre.
export default function Navigation() {
  return (
    <div className="barre-haut verre">
      <nav className="frise" aria-label="Salles du musée">
        <ol>
          {SALLES.map((s) => (
            <li key={s.id}>
              <NavLink to={s.chemin} end style={{ '--c': s.couleur }} title={s.titre}>
                <span className="frise-point" aria-hidden="true" />
                <span className="frise-nom">{s.id === 1 ? 'Hall' : `Salle ${s.id}`}</span>
                <span className="frise-periode">{s.periode}</span>
              </NavLink>
            </li>
          ))}
        </ol>
      </nav>
      <ThemeToggle />
    </div>
  )
}
