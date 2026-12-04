import { useEffect, useRef } from 'react'
import { usePageMetrics } from '../hooks/usePageMetrics'
import { useEroomTracker } from '../hooks/useEroomTracker'
import { enKo } from '../eroom/regles'

const nomSalle = (id) => (id === 1 ? 'Hall' : `Salle ${id}`)

function IconeMesure() {
  return (
    <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">
      <path d="M2 14h12M4 12V8M8 12V3M12 12V6" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  )
}

/**
 * Pastille « Poids réel de la page », juste au-dessus de la barre EROOM, à droite.
 *
 *   Chargé (barre EROOM) : ce qui a été téléchargé à cette étape (après P1 : le JSON de la salle).
 *   Réel (cette pastille) : tout ce dont la page a besoin, comme si on l'ouvrait seule :
 *                           socle HTML + JS + CSS + données de la salle.
 * Toutes les valeurs en Ko (1 Ko = 1000 octets).
 */
export default function PoidsPopup({ ouvert, onOuvrir, onFermer }) {
  const { pages, courante, reinitialiser } = usePageMetrics()
  const { etapes } = useEroomTracker()
  const pastille = useRef(null)
  const carte = useRef(null)
  const etaitOuvert = useRef(false)

  useEffect(() => {
    if (!ouvert) {
      if (etaitOuvert.current) pastille.current?.focus()
      etaitOuvert.current = false
      return
    }
    etaitOuvert.current = true
    carte.current?.focus()
    const clavier = (e) => e.key === 'Escape' && onFermer()
    window.addEventListener('keydown', clavier)
    return () => window.removeEventListener('keydown', clavier)
  }, [ouvert, onFermer])

  if (!courante) return null
  const charge = (n) => etapes.find((e) => e.n === n)
  const chargeCourant = charge(courante.n)
  const reel = courante.pret ? enKo(courante.reel) : 'mesure…'
  const totalCharge = etapes.reduce((s, e) => s + e.poids, 0)
  const totalReel = pages.reduce((s, p) => s + p.reel, 0)

  if (!ouvert)
    return (
      <button
        ref={pastille}
        type="button"
        className="poids-pastille verre"
        aria-expanded="false"
        aria-controls="poids-carte"
        onClick={onOuvrir}
        title="Poids réel de la page (socle + données)"
      >
        <IconeMesure />
        <span>Page réelle {reel}</span>
      </button>
    )

  return (
    <section id="poids-carte" ref={carte} tabIndex={-1} className="poids-carte verre" role="dialog" aria-labelledby="poids-titre">
      <header className="poids-tete">
        <h2 id="poids-titre">
          <IconeMesure /> Poids réel de la page
        </h2>
        <button type="button" className="poids-fermer" aria-label="Fermer" onClick={onFermer}>
          ✕
        </button>
      </header>

      <p className="poids-sous-titre">
        P{courante.n} · {nomSalle(courante.salle)}
      </p>

      {/* Les deux chiffres à ne pas confondre */}
      <div className="poids-duo">
        <div>
          <small>Chargé à cette étape</small>
          <b>{!chargeCourant || chargeCourant.enMesure ? '…' : enKo(chargeCourant.poids)}</b>
          <span>barre EROOM</span>
        </div>
        <div className="reel">
          <small>Poids réel de la page</small>
          <b>{reel}</b>
          <span>socle + données</span>
        </div>
      </div>
      <p className="poids-note">
        {courante.n === 1 || courante.socle.transfere === 0
          ? 'P1 : tout est téléchargé maintenant, chargé = réel.'
          : 'Le socle (HTML + JS + CSS) est déjà dans le navigateur depuis P1 : seule la salle a été chargée, mais la page en a besoin en entier.'}
      </p>

      <table className="poids-tableau">
        <thead>
          <tr>
            <th scope="col">Page entière</th>
            <th scope="col">Transféré</th>
            <th scope="col">Ressources</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">
              Socle <small>HTML + JS + CSS</small>
            </th>
            <td>{enKo(courante.socle.transfere)}</td>
            <td>{enKo(courante.socle.ressources)}</td>
          </tr>
          <tr>
            <th scope="row">
              Données <small>{courante.fichier ?? '…'}</small>
            </th>
            <td>{enKo(courante.donnees.transfere)}</td>
            <td>{enKo(courante.donnees.ressources)}</td>
          </tr>
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">Total</th>
            <td>{reel}</td>
            <td>{courante.pret ? enKo(courante.ressources) : '…'}</td>
          </tr>
        </tfoot>
      </table>
      <p className="poids-note">
        Comme la barre d’état de l’onglet Réseau (« transféré » / « ressources ») si l’on ouvre cette page seule.
        En plus, en mémoire (estimation, hors total) : scène 3D {enKo(courante.scene)} · DOM {enKo(courante.dom)}.
      </p>

      <table className="poids-historique" aria-label="Pages visitées">
        <thead>
          <tr>
            <th scope="col">Page</th>
            <th scope="col">Chargé</th>
            <th scope="col">Réel</th>
          </tr>
        </thead>
        <tbody>
          {[...pages].reverse().map((p) => {
            const e = charge(p.n)
            return (
              <tr key={p.n} className={p.n === courante.n ? 'actuelle' : ''}>
                <th scope="row">
                  P{p.n} · {nomSalle(p.salle)}
                </th>
                <td>{!e || e.enMesure ? '…' : enKo(e.poids)}</td>
                <td>{p.pret ? enKo(p.reel) : '…'}</td>
              </tr>
            )
          })}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">Cumul</th>
            <td>{enKo(totalCharge)}</td>
            <td>{enKo(totalReel)}</td>
          </tr>
        </tfoot>
      </table>

      <footer className="poids-pied">
        <small>1 Ko = 1000 octets</small>
        <button type="button" className="bouton-or" onClick={reinitialiser}>
          Réinitialiser
        </button>
      </footer>
    </section>
  )
}
