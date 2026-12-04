import { useEffect, useState } from 'react'
import hall from '../data/salle1.json'
import variantes from '../data/variantes.json'
import { SEUIL, tailleAcceptable } from '../eroom/regles'
import { eroom } from './useEroomTracker'
import { pageMetrics } from './usePageMetrics'

/*
 * Chargement des salles.
 * - P1 : le Hall (s'il est la page d'entrée) est embarqué dans le bundle.
 * - Première visite d'une salle : téléchargement réel (cache: 'no-store'), mesuré après la fin
 *   complète du fetch + 50 ms. Les données sont ensuite gardées en mémoire.
 * - Retour sur une salle déjà visitée : aucune requête, 0 Ko (étape « retour » non jugée).
 * - Règle EROOM dans n'importe quel ordre : avant de télécharger, on choisit la version la
 *   plus riche dont le poids réseau prévu respecte SEUIL ≤ poids ≤ max(SEUIL, 2/3 × précédent).
 *   variantes.json donne les poids à l'avance ; pour chaque seuil proposé, chaque salle a une
 *   version de exactement SEUIL octets réseau (avec ou sans compression) : il y a toujours un
 *   choix valide.
 */

const enVol = new Map() // déduplique le double effet de React StrictMode (même étape)
const chargees = new Map() // salle → données déjà téléchargées pendant cette visite
const attendre = (ms) => new Promise((r) => setTimeout(r, ms))
const octetsDe = (texte) => new Blob([texte]).size

function choisirVariante(id, budget) {
  // Versions riches + versions préparées pour le seuil choisi (les autres seuils sont ignorés).
  const liste = variantes[id].filter((v) => !v.seuil || v.seuil === SEUIL)
  const acceptable = liste.find((v) => tailleAcceptable(eroom.prevoir(v), budget))
  if (acceptable) return acceptable
  // Aucune version ne convient (ne devrait pas arriver : vérifié au build) : la plus proche du seuil.
  return [...liste].sort((a, b) => Math.abs(eroom.prevoir(a) - SEUIL) - Math.abs(eroom.prevoir(b) - SEUIL))[0]
}

async function telecharger(id, n, budget) {
  const v = choisirVariante(id, budget)
  eroom.noterVariante(n, v.niveau, v.fichier)
  const url = new URL(`${import.meta.env.BASE_URL}data/${v.fichier}`, window.location.href).href
  try {
    const reponse = await fetch(url, { cache: 'no-store' })
    if (!reponse.ok) throw new Error(`${v.fichier} : HTTP ${reponse.status}`)
    const texte = await reponse.text() // corps entièrement reçu
    await attendre(50) // laisse le navigateur publier l'entrée Resource Timing
    eroom.terminerMesure(n, url, octetsDe(texte))
    pageMetrics.noterDonnees(n, v.fichier, url, octetsDe(texte))
    const donnees = JSON.parse(texte)
    chargees.set(id, { donnees, fichier: v.fichier })
    return donnees
  } catch (e) {
    eroom.terminerMesure(n, null, 0)
    throw e
  } finally {
    enVol.delete(n)
  }
}

export function useSalleData(id) {
  const [etat, setEtat] = useState({ id, donnees: id === 1 ? hall : null, erreur: null })

  useEffect(() => {
    let actif = true
    const deja = chargees.get(id)
    const { n, budget, premiere } = eroom.visiter(id, !!deja)
    pageMetrics.ouvrir(n, id)

    if (id === 1 && premiere) {
      chargees.set(1, { donnees: hall, fichier: 'salle1.json' })
      eroom.noterVariante(n, 'hall', 'salle1.json (dans le bundle)')
      pageMetrics.noterDonnees(n, 'salle1.json (dans le bundle)', null, 0)
      setEtat({ id, donnees: hall, erreur: null })
      return
    }

    // Retour : les données sont déjà là, rien ne passe sur le réseau.
    if (deja && !enVol.has(n)) {
      eroom.noterVariante(n, 'retour', `${deja.fichier} (déjà chargé)`)
      pageMetrics.noterRetour(n, id)
      setEtat({ id, donnees: deja.donnees, erreur: null })
      return
    }

    if (!enVol.has(n)) enVol.set(n, telecharger(id, n, budget))
    // Le Hall reste affiché pendant son téléchargement (son contenu de base est dans le bundle).
    setEtat({ id, donnees: id === 1 ? hall : null, erreur: null })
    enVol.get(n).then(
      (d) => actif && setEtat({ id, donnees: d, erreur: null }),
      (e) => actif && setEtat({ id, donnees: id === 1 ? hall : null, erreur: e.message }),
    )
    return () => {
      actif = false
    }
  }, [id])

  return etat.id === id ? etat : { id, donnees: id === 1 ? hall : null, erreur: null }
}
