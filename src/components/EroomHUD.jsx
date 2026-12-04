import { useState } from 'react'
import { useEroomTracker } from '../hooks/useEroomTracker'
import { SEUIL, SEUILS, changerSeuil, enKo, etapeValide, nombreKo, regleAppliquee, sousLeSeuil } from '../eroom/regles'
import { SALLES } from '../salles'

/*
 * Barre EROOM permanente (défi Nuit de l'Info) : poids RÉSEAU de chaque page (transferSize), en Ko.
 * Règle (eroom/regles.js), pour Pn avec n > 1 :
 *   valide = poids >= SEUIL && poids <= max(SEUIL, 2/3 × poids précédent)
 * Le seuil (modifiable dans le journal) est un MINIMUM : une page plus légère est invalide (rouge).
 */

const nomCourt = (id) => (id === 1 ? 'Hall' : `Salle ${id}`)

/** Variation par rapport à la page de comparaison (dernière page réellement téléchargée). */
function variation(e) {
  if (e.retour || e.enMesure || !e.reference) return null
  return Math.round(((e.poids - e.reference) / e.reference) * 100)
}
const enPourcent = (v) => (v == null ? '—' : `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v)} %`)

/** Texte de la colonne « Seuil » d'une étape. */
function etatSeuil(e) {
  if (e.enMesure) return '…'
  if (e.autorise == null) return '— (référence)'
  if (e.retour) return '— (déjà chargée, non jugée)'
  return e.poids >= SEUIL ? `✓ ≥ ${enKo(SEUIL)} (seuil respecté)` : `✘ < ${enKo(SEUIL)} (sous le seuil minimum)`
}

/** Colonne « Plafond » : ≤ 2/3 de la précédente, ou ≥ seuil une fois le seuil atteint. */
const textePlafond = (autorise) => (autorise > SEUIL ? `≤ ${enKo(autorise)}` : `≥ ${enKo(SEUIL)}`)

/**
 * Graphique du poids réseau de chaque page, en échelle LINÉAIRE (les hauteurs sont proportionnelles).
 * - L'axe va de 0 à un nombre entier de Ko (au moins 5 Ko), gradué tous les 1 Ko : la ligne du seuil
 *   tombe exactement sur sa graduation (3,00 pour 3 Ko) : une page de 3,13 Ko dépasse juste au-dessus.
 * - P1 (≈ 348 Ko, la référence) sort de l'échelle : sa barre est coupée (zigzag) et sa valeur est écrite.
 * - Chaque barre porte sa valeur ; le petit trait doré marque son plafond quand il entre dans l'échelle.
 * - Barre rouge : page invalide (sous le seuil ou au-dessus de son plafond).
 */
function Graphique({ etapes }) {
  const visibles = etapes.slice(-14)
  const suivantes = visibles.filter((e) => e.autorise != null && !e.enMesure)
  // Haut de l'axe : le Ko entier au-dessus de la plus lourde des pages après P1 (au moins 5 Ko).
  const haut = Math.max(5000, Math.ceil((Math.max(0, ...suivantes.map((e) => e.poids)) * 1.08) / 1000) * 1000)
  const pct = (o) => `${Math.min(100, (o / haut) * 100)}%`
  const pas = haut > 10000 ? 2000 : 1000
  const graduations = []
  for (let g = 0; g <= haut; g += pas) graduations.push(g)
  if (!graduations.includes(SEUIL)) graduations.push(SEUIL)

  return (
    <figure className="graphique">
      <figcaption>Poids réseau par page (Ko, échelle linéaire)</figcaption>
      <div className="graphique-zone" role="img" aria-label={`Poids réseau de chaque page, échelle linéaire, avec le seuil minimum de ${enKo(SEUIL)}`}>
        {/* Axe et repères */}
        {graduations.map((g) => (
          <span key={g} className={`graphique-ligne ${g === SEUIL ? 'seuil' : ''}`} style={{ bottom: pct(g) }}>
            <small>{nombreKo(g)}</small>
          </span>
        ))}
        <span className="graphique-legende-seuil" style={{ bottom: pct(SEUIL) }}>
          seuil minimum = {enKo(SEUIL)}
        </span>
        <span className="graphique-legende">
          <i className="trait-plafond" /> plafond 2/3 de la page précédente
          <i className="trait-reference" /> P1 hors échelle (référence)
          <span className="legende-retour">↺ retour : déjà chargée, 0 Ko</span>
        </span>

        <div className="graphique-barres">
          {visibles.map((e) => {
            const ok = e.enMesure || etapeValide(e)
            const p1 = e.autorise == null
            const coupee = p1 || e.poids > haut
            return (
              <span
                key={e.n}
                className={`graphique-col ${ok ? '' : 'ko'} ${p1 ? 'reference' : ''} ${e.retour ? 'retour' : ''}`}
                title={`P${e.n} · ${nomCourt(e.salle)} · ${enKo(e.poids)}${
                  p1 ? ' (référence)' : e.retour ? ' · retour, déjà chargée' : ` · ${textePlafond(e.autorise)}`
                }`}
              >
                {/* Barre hors échelle (P1) : valeur écrite DANS la barre, sous la coupure, jamais cachée par l'axe */}
                <span className={`graphique-valeur ${coupee ? 'interieur' : ''}`} style={{ bottom: coupee ? '100%' : pct(e.poids) }}>
                  {e.enMesure ? '…' : nombreKo(e.poids)}
                </span>
                <span className={`graphique-barre ${coupee ? 'coupee' : ''}`} style={{ height: e.enMesure ? '2%' : pct(e.poids) }} />
                {/* Plafond 2/3 seulement s'il est au-dessus du seuil (sinon c'est la ligne du seuil elle-même) */}
                {!p1 && !e.retour && e.autorise > SEUIL && e.autorise <= haut && (
                  <i className="graphique-plafond" style={{ bottom: pct(e.autorise) }} title={`plafond ${enKo(e.autorise)}`} />
                )}
                <small>{e.retour ? `P${e.n} ↺` : `P${e.n}`}</small>
              </span>
            )
          })}
        </div>
      </div>
    </figure>
  )
}

export default function EroomHUD({ ouvert, onBasculer }) {
  const { etapes, courante, total, valide, premiereFaute, reinitialiser, reinitialiserIci } =
    useEroomTracker()
  const [choixDepart, setChoixDepart] = useState(false)
  if (!courante) return null

  const enMesure = courante.enMesure
  const estP1 = courante.autorise == null
  const ratio = estP1 || enMesure || courante.retour ? 0 : courante.poids / courante.autorise
  const courantOk = enMesure || etapeValide(courante)
  const delta = variation(courante)
  const retour = !!courante.retour
  const regle = estP1 || retour ? null : regleAppliquee(courante.reference)
  const faute = !premiereFaute
    ? null
    : sousLeSeuil(premiereFaute)
      ? `Invalide : P${premiereFaute.n} pèse ${enKo(premiereFaute.poids)}, inférieur au seuil minimum de ${enKo(SEUIL)}`
      : `Invalide : P${premiereFaute.n} dépasse son plafond (${enKo(premiereFaute.poids)} > ${enKo(premiereFaute.autorise)})`
  // Seuil atteint : première page (après P1) dont le plafond est le seuil lui-même.
  const seuilAtteint = etapes.find((e) => e.autorise != null && !e.enMesure && !e.retour && e.autorise === SEUIL)

  return (
    <aside className={`hud ${valide ? 'hud-ok' : 'hud-ko'} ${ouvert ? 'hud-ouvert' : ''}`} aria-label="Compteur EROOM">
      {ouvert && (
        <div id="hud-tiroir" className="hud-tiroir">
          <div className="tiroir-tete">
            <div>
              <h2>Journal de visite réseau</h2>
              <ul className="tiroir-regles">
                <li>
                  Défi : chaque changement de page <b>réduit le poids d’au moins un tiers</b> (page ≤ 2/3 de la
                  précédente), <b>jusqu’au seuil</b> de {enKo(SEUIL)}.
                </li>
                <li>
                  <b>Seuil choisi : {enKo(SEUIL)}, c’est un minimum</b> : après P1, toute page pèse <b>au moins</b>{' '}
                  {enKo(SEUIL)}. Une page plus légère est invalide (rouge).
                </li>
                <li>
                  Validation de Pn : <code>poids ≥ {SEUIL} && poids ≤ max({SEUIL}, 2/3 × précédent)</code>. Une fois le
                  seuil atteint, chaque page pèse donc exactement {enKo(SEUIL)}.
                </li>
                <li>
                  <b>Colonne Variation</b> : écart en % entre le poids de la page et celui de la page de comparaison
                  (la dernière page réellement téléchargée). <b>−33 % ou moins</b> = réduction d’au moins un tiers
                  (règle des 2/3) ; <b>0 %</b> = même poids, normal une fois le seuil atteint ; une variation positive
                  n’est permise que pour rejoindre le seuil ; <b>« retour »</b> = page déjà chargée, non comparée.
                </li>
                <li>
                  Poids = <code>transferSize</code>, colonne <i>Transferred</i> de l’onglet Réseau, en Ko (1 Ko = 1000
                  octets). Fichier repris du cache du navigateur : compté à son poids compressé.
                </li>
                <li>
                  Première visite d’une salle : son fichier est vraiment téléchargé. <b>Retour</b> sur une salle déjà
                  visitée (↺) : rien n’est re-téléchargé, l’étape pèse <b>0,00 Ko</b> et n’est pas jugée ; la page
                  suivante est comparée à la dernière page téléchargée.
                </li>
              </ul>
            </div>
            <div className="tiroir-actions">
              <label className="choix-seuil">
                <span>Seuil minimum (objectif)</span>
                <select value={SEUIL} onChange={(ev) => changerSeuil(Number(ev.target.value))}>
                  {SEUILS.map((s) => (
                    <option key={s} value={s}>
                      {enKo(s)}
                    </option>
                  ))}
                </select>
                <small>Changer le seuil démarre une nouvelle visite.</small>
              </label>
              <button type="button" className="bouton-or" onClick={reinitialiserIci}>
                Réinitialiser la visite (Test Jury)
              </button>
              <button type="button" className="bouton-discret" onClick={() => setChoixDepart(true)}>
                Choisir la salle de départ…
              </button>
            </div>
          </div>

          {faute && (
            <p className="tiroir-erreur" role="alert">
              {faute}
            </p>
          )}

          <Graphique etapes={etapes} />

          <table className="journal">
            <thead>
              <tr>
                <th scope="col">Étape</th>
                <th scope="col">Réseau</th>
                <th scope="col">Variation</th>
                <th scope="col">Plafond</th>
                <th scope="col">Seuil {enKo(SEUIL)}</th>
                <th scope="col">Source</th>
              </tr>
            </thead>
            <tbody>
              {[...etapes].reverse().map((e) => {
                const ok = e.enMesure || etapeValide(e)
                return (
                  <tr key={e.n} className={`${ok ? '' : 'ko'} ${e.retour ? 'retour' : ''}`}>
                    <td>
                      <span className={`puce ${e.enMesure ? '' : e.retour ? 'retour' : ok ? 'ok' : 'ko'}`} /> P{e.n} ·{' '}
                      {nomCourt(e.salle)}
                      {e.retour && ' ↺'}
                    </td>
                    <td>
                      {e.enMesure ? 'mesure…' : enKo(e.poids)}
                      {e.cache > 0 && !e.enMesure && (
                        <small className="detail-cache">
                          réseau {enKo(e.poids - e.cache)} + cache {enKo(e.cache)}
                        </small>
                      )}
                    </td>
                    <td>{e.retour ? 'retour' : enPourcent(variation(e))}</td>
                    <td>
                      {e.autorise == null ? (
                        'référence'
                      ) : e.retour ? (
                        'non jugée (cache)'
                      ) : (
                        <>
                          {textePlafond(e.autorise)}
                          <span className="regle" title={`comparée à P${e.refN}`}>
                            {regleAppliquee(e.reference)}
                          </span>
                        </>
                      )}
                    </td>
                    <td className={!e.enMesure && !e.retour && e.autorise != null && e.poids >= SEUIL ? 'seuil-ok' : 'seuil-non'}>
                      {etatSeuil(e)}
                    </td>
                    <td>{e.fichier ?? e.variante ?? ''}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="hud-barre" aria-live="polite">
        <span className="hud-statut" title={faute ?? 'Toutes les pages respectent la règle EROOM'}>
          <span className={`voyant ${valide ? 'ok' : 'ko'}`} aria-hidden="true" />
          <span>
            <b>EROOM</b>
            <small>
              {valide ? 'validé' : `invalide · P${premiereFaute.n}`}
            </small>
          </span>
        </span>

        <span className="hud-champ">
          <small>
            P{courante.n} · {nomCourt(courante.salle)} · réseau
          </small>
          <b className={courantOk ? '' : 'ko'}>
            {enMesure ? 'mesure…' : enKo(courante.poids)}
            {delta != null && <em>{enPourcent(delta)}</em>}
          </b>
        </span>

        <span className="hud-jauge">
          <span className="hud-jauge-legende">
            <small>
              {estP1
                ? 'Référence'
                : retour
                  ? 'Retour · déjà chargée'
                  : regle === '2/3'
                    ? 'Plafond · 2/3 (−33 %)'
                    : 'Seuil minimum atteint'}
            </small>
            <b>{estP1 ? 'P1' : retour ? 'non jugée' : textePlafond(courante.autorise)}</b>
          </span>
          <span
            className={`jauge ${estP1 ? 'reference' : ''} ${courantOk ? '' : 'ko'}`}
            role="meter"
            aria-label="Part du plafond utilisée"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(Math.min(ratio, 1) * 100)}
          >
            <span style={{ width: `${estP1 ? 100 : Math.min(ratio, 1) * 100}%` }} />
            {/* Repère du seuil sur la jauge */}
            {!estP1 && !courante.retour && <i className="jauge-seuil" style={{ left: `${(SEUIL / courante.autorise) * 100}%` }} />}
          </span>
        </span>

        <span className={`hud-champ hud-seuil ${seuilAtteint ? 'atteint' : ''}`}>
          <small>Seuil minimum</small>
          <b>{enKo(SEUIL)}</b>
          <small>{seuilAtteint ? `✓ atteint à P${seuilAtteint.n}` : 'pas encore atteint'}</small>
        </span>

        <span className="hud-champ hud-total">
          <small>Total réseau</small>
          <b>{enKo(total)}</b>
        </span>

        <button type="button" className="hud-deplier" aria-expanded={ouvert} aria-controls="hud-tiroir" onClick={onBasculer}>
          {ouvert ? 'Fermer' : 'Journal'}
          <span className="chevron" aria-hidden="true" />
        </button>
      </div>

      {choixDepart && (
        <div className="dialogue" role="dialog" aria-modal="true" aria-labelledby="titre-reset">
          <div className="dialogue-boite verre">
            <h2 id="titre-reset">Nouvelle visite : par quelle salle commencer ?</h2>
            <p>
              La visite est effacée et le site se recharge : la salle choisie devient P1 (React + moteur 3D + sa salle).
              Chaque page suivante pèse ensuite au plus 2/3 de la précédente, jusqu’au seuil minimum de {enKo(SEUIL)}.
            </p>
            <div className="dialogue-choix">
              {SALLES.map((s) => (
                <button key={s.id} type="button" onClick={() => reinitialiser(s.id)} style={{ '--c': s.couleur }}>
                  <b>{nomCourt(s.id)}</b>
                  <small>{s.titre}</small>
                </button>
              ))}
            </div>
            <button type="button" className="bouton-discret" onClick={() => setChoixDepart(false)}>
              Annuler
            </button>
          </div>
        </div>
      )}
    </aside>
  )
}
