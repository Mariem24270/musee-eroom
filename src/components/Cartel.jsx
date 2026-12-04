import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { RENDUS, SALLES } from '../salles'

/** Jauge de mémoire : 4 traits, de « intact » à « fragmentaire ». */
function Memoire({ niveau }) {
  return (
    <span className="memoire" aria-hidden="true">
      {[1, 2, 3, 4].map((i) => (
        <i key={i} className={i <= niveau ? 'plein' : ''} />
      ))}
    </span>
  )
}

function Invention({ o, i, ouvert, onBasculer }) {
  const ref = useRef(null)
  // Ouverte depuis la scène 3D : on l'amène dans le champ de lecture.
  useEffect(() => {
    if (ouvert) ref.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [ouvert])
  return (
    <li ref={ref} className={`acc ${ouvert ? 'ouvert' : ''}`} style={{ '--c': o.couleur }}>
      <h3>
        <button type="button" id={`acc-b-${i}`} aria-expanded={ouvert} aria-controls={`acc-p-${i}`} onClick={onBasculer}>
          <span className="acc-annee">{o.annee}</span>
          <span className="acc-nom">{o.nom}</span>
          <span className="acc-chevron" aria-hidden="true" />
        </button>
      </h3>
      <div className="acc-panneau" id={`acc-p-${i}`} role="region" aria-labelledby={`acc-b-${i}`}>
        <div>
          <p>{o.texte}</p>
        </div>
      </div>
    </li>
  )
}

// Cartel d'exposition : surtitre, badge chronologique, titre, état du souvenir, inventions en accordéon.
export default function Cartel({ salleId, donnees, erreur, selection, onSelection }) {
  const [replie, setReplie] = useState(false)
  const suivante = SALLES.find((s) => s.id === salleId + 1)
  const precedente = SALLES.find((s) => s.id === salleId - 1)
  const memoire = salleId === 1 ? null : RENDUS[donnees?.rendu]

  return (
    <section className={`cartel verre ${replie ? 'replie' : ''}`} aria-labelledby="titre-salle">
      <header className="cartel-tete">
        <p className="cartel-musee">Musée des réussites de l’Humanité</p>
        <div className="cartel-surtitre">
          <span className="badge">{donnees?.periode ?? SALLES[salleId - 1].periode}</span>
          <span>{salleId === 1 ? 'Hall d’entrée' : `Salle ${salleId} / 5`}</span>
        </div>
        <h1 id="titre-salle">{donnees ? donnees.titre.replace(/ — 2026$/, '') : SALLES[salleId - 1].titre}</h1>
        {memoire ? (
          <p className="cartel-etat">
            <Memoire niveau={memoire.niveau} /> {memoire.etat}
          </p>
        ) : (
          salleId === 1 && <p className="cartel-etat">Le présent, point de départ de la visite</p>
        )}
        <button
          type="button"
          className="cartel-replier"
          onClick={() => setReplie((r) => !r)}
          aria-expanded={!replie}
          aria-label={replie ? 'Déplier le cartel' : 'Replier le cartel'}
        />
      </header>

      <div className="cartel-corps">
        {erreur && <p role="alert">Ce souvenir n’a pas pu être chargé : {erreur}</p>}
        {!donnees && !erreur && (
          <div className="squelette" aria-label="Les souvenirs remontent…">
            <i /> <i /> <i />
          </div>
        )}
        {donnees && (
          <>
            {donnees.intro && <p className="cartel-intro">{donnees.intro}</p>}
            {donnees.texte && <p className="cartel-texte">{donnees.texte}</p>}
            {donnees.oeuvres && (
              <>
                <p className="cartel-rubrique">{donnees.oeuvres.length} {donnees.oeuvres.length > 1 ? 'inventions exposées' : 'invention exposée'}</p>
                <ul className="accordeon">
                  {donnees.oeuvres.map((o, i) => (
                    <Invention
                      key={`${donnees.id}-${i}`}
                      o={o}
                      i={i}
                      ouvert={selection === i}
                      onBasculer={() => onSelection(selection === i ? null : i)}
                    />
                  ))}
                </ul>
              </>
            )}
          </>
        )}
        <nav className="cartel-suite" aria-label="Salle précédente et suivante">
          {precedente ? <Link to={precedente.chemin}>← {precedente.id === 1 ? 'Hall' : precedente.periode}</Link> : <span />}
          {suivante && <Link to={suivante.chemin} className="primaire">{salleId === 1 ? 'Commencer la visite' : suivante.periode} →</Link>}
        </nav>
      </div>
    </section>
  )
}
