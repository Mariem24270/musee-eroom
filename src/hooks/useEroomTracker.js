import { useMemo, useSyncExternalStore } from 'react'
import { EST_JSON_SALLE, FICHIERS_DU_BUNDLE, REPRISE, autoriseApres, etapeValide, fichierDuBundle } from '../eroom/regles'

/*
 * Mesure EROOM : poids RÉSEAU de chaque page (transferSize), affiché en Ko.
 *
 * - Une « étape » = une visite de salle. Toute ressource dont la requête démarre pendant
 *   l'étape lui est attribuée (performance.getEntriesByType('navigation' | 'resource')).
 * - Fichier repris du cache HTTP du navigateur (« cached » / 304) : compté à son poids
 *   compressé (encodedBodySize, sinon poids calculé au build) : P1 garde la même valeur.
 * - RETOUR sur une salle déjà visitée : rien n'est re-téléchargé (données gardées en mémoire),
 *   l'étape pèse 0 Ko. Elle n'est pas jugée par la règle (rien n'a transité sur le réseau) et
 *   la page suivante est comparée à la dernière page réellement téléchargée.
 * - Mesure prise après la fin complète du fetch + 50 ms.
 * - F5 / nouvelle URL / Réinitialiser : nouvelle visite, la page chargée redevient P1.
 */

const CLE = 'eroom-visite-v4'
const DOC = Math.round(performance.timeOrigin)
const gzipBundle = (nom) => FICHIERS_DU_BUNDLE[nom]?.[0] ?? 0

const salleDepuisUrl = () => {
  const m = /^#\/salle\/([2-5])\b/.exec(window.location.hash)
  return m ? Number(m[1]) : 1
}

function viderSession() {
  sessionStorage.removeItem(CLE)
}

function lireVisite() {
  try {
    const v = JSON.parse(sessionStorage.getItem(CLE))
    return Array.isArray(v?.etapes) ? v.etapes : []
  } catch {
    return []
  }
}

if (!REPRISE) viderSession()

let etat = { etapes: REPRISE ? lireVisite() : [] }
let entetes = 300 // en-têtes HTTP comptés par Resource Timing, affinés par les mesures
let compresse = false // le serveur compresse-t-il ? (détecté dès P1, sur le bundle)
const auditeurs = new Set()

function publier() {
  etat = { ...etat, etapes: etat.etapes.map((e) => ({ ...e })) }
  try {
    sessionStorage.setItem(CLE, JSON.stringify({ etapes: etat.etapes }))
  } catch {
    /* stockage plein ou désactivé : la mesure continue en mémoire */
  }
  auditeurs.forEach((f) => f())
}

const etapeN = (n) => etat.etapes.find((e) => e.n === n)

/** Dernière étape réellement téléchargée avant l'indice i (les retours en cache ne comptent pas). */
const referenceAvant = (i) => etat.etapes.slice(0, i).findLast((e) => !e.retour) ?? null

function ajouterEtape(salle, type, retour = false) {
  const prec = referenceAvant(etat.etapes.length)
  etat.etapes.push({
    n: etat.etapes.length + 1,
    salle,
    type, // 'entree' | 'navigation' | 'reprise'
    doc: DOC,
    debut: type === 'navigation' ? performance.now() : 0,
    enMesure: type === 'navigation' && !retour,
    retour, // salle déjà visitée : servie depuis la mémoire, 0 Ko sur le réseau
    poids: 0,
    requetes: 0,
    cache: 0, // octets repris du cache du navigateur (non visibles dans l'onglet Réseau)
    secours: 0,
    autorise: prec ? autoriseApres(prec.poids) : null, // null = P1, la référence
    reference: prec?.poids ?? null, // poids de la page de comparaison
    refN: prec?.n ?? null,
    variante: null,
    fichier: null,
  })
}

/** Recalcule le poids des étapes du document courant (idempotent, aucun double comptage). */
function mesurer() {
  const courantes = etat.etapes.filter((e) => e.doc === DOC)
  if (!courantes.length) return
  for (const e of courantes) {
    e.poids = e.secours
    e.requetes = e.secours ? 1 : 0
    e.cache = 0
  }
  const entrees = [...performance.getEntriesByType('navigation'), ...performance.getEntriesByType('resource')]
  for (const r of entrees) {
    let cible = null
    for (const e of courantes) if (e.debut <= r.startTime) cible = e
    if (!cible) continue
    let octets = r.transferSize || 0
    const nom = fichierDuBundle(r.name)
    if (r.encodedBodySize >= 1024 && r.decodedBodySize > r.encodedBodySize) compresse = true
    if (EST_JSON_SALLE(r.name)) {
      if (octets === 0 && r.encodedBodySize > 0) {
        octets = r.encodedBodySize + entetes // demandé en no-store : le navigateur masque juste la valeur
      } else if (octets > r.encodedBodySize && r.encodedBodySize > 0) {
        entetes = Math.max(200, octets - r.encodedBodySize)
        compresse = r.encodedBodySize < r.decodedBodySize
      }
    } else if (nom && !(r.encodedBodySize > 0)) {
      octets = Math.max(octets, gzipBundle(nom)) // 304 / cache mémoire : poids connu au build
      cible.cache += octets
    } else if (r.encodedBodySize > 0 && octets < r.encodedBodySize) {
      octets = r.encodedBodySize // repris du cache HTTP : son poids compressé
      cible.cache += octets
    }
    cible.poids += octets
    cible.requetes += 1
  }
  // Fichiers du bundle absents de Resource Timing (cache mémoire) : ajoutés à la 1re étape du document.
  const premiere = courantes.find((e) => e.debut === 0)
  if (premiere) {
    for (const nom of Object.keys(FICHIERS_DU_BUNDLE)) {
      if (!entrees.some((r) => fichierDuBundle(r.name) === nom)) {
        premiere.poids += gzipBundle(nom)
        premiere.cache += gzipBundle(nom)
        premiere.requetes += 1
      }
    }
  }
  etat.etapes.forEach((e, i) => {
    const ref = i === 0 ? null : referenceAvant(i)
    e.autorise = ref ? autoriseApres(ref.poids) : null
    e.reference = ref?.poids ?? null
    e.refN = ref?.n ?? null
  })
  publier()
}

if ('setResourceTimingBufferSize' in performance) performance.setResourceTimingBufferSize(5000)
if (etat.etapes.at(-1)?.doc !== DOC) ajouterEtape(salleDepuisUrl(), etat.etapes.length ? 'reprise' : 'entree')
try {
  new PerformanceObserver(() => mesurer()).observe({ type: 'resource', buffered: true })
  new PerformanceObserver(() => mesurer()).observe({ type: 'navigation', buffered: true })
} catch {
  /* navigateur ancien : recalculs ponctuels uniquement */
}
window.addEventListener('load', () => setTimeout(mesurer, 0))
mesurer()

// ---- API publique ------------------------------------------------------------------

export const eroom = {
  abonner(f) {
    auditeurs.add(f)
    return () => auditeurs.delete(f)
  },
  instantane: () => etat,

  /**
   * Le visiteur entre dans `salle`. `retour` = ses données sont déjà en mémoire (rien à télécharger).
   * Renvoie { n, budget, premiere }.
   */
  visiter(salle, retour = false) {
    const der = etat.etapes.at(-1)
    // Seule exception : le double appel d'effet de React StrictMode sur la même étape.
    if (!(der && der.doc === DOC && der.salle === salle)) {
      ajouterEtape(salle, 'navigation', retour)
      mesurer()
    }
    const e = etat.etapes.at(-1)
    return { n: e.n, budget: e.autorise ?? Infinity, premiere: e.type !== 'navigation' }
  },

  noterVariante(n, variante, fichier = null) {
    const e = etapeN(n)
    if (e && (e.variante !== variante || e.fichier !== fichier)) {
      e.variante = variante
      e.fichier = fichier
      publier()
    }
  },

  /** Appelé APRÈS la fin complète du fetch (+ 50 ms), ou tout de suite si rien n'a été téléchargé. */
  terminerMesure(n, url, octetsCorps) {
    const e = etapeN(n)
    if (!e) return
    const trouvee = url && performance.getEntriesByName(url).some((r) => r.startTime >= e.debut)
    if (url && !trouvee) e.secours = octetsCorps + entetes
    e.enMesure = false
    mesurer()
  },

  /** Poids réseau prévu d'une version de salle (les serveurs ne compressent pas sous 1 Ko). */
  prevoir: (v) => (compresse && v.octets >= 1024 ? v.gzip : v.octets) + entetes,

  /** Test jury : vide sessionStorage et recharge la page courante, qui devient P1. */
  reinitialiserIci() {
    sessionStorage.clear()
    window.location.reload()
  },

  /** Test jury : efface la visite et recharge le site sur la salle choisie (nouveau P1). */
  reinitialiser(salleDepart = 1) {
    sessionStorage.clear()
    const hash = salleDepart === 1 ? '#/' : `#/salle/${salleDepart}`
    window.history.replaceState(null, '', window.location.pathname + window.location.search + hash)
    window.location.reload()
  },
}

// ---- Hook React ----------------------------------------------------------------------

export function useEroomTracker() {
  const { etapes } = useSyncExternalStore(eroom.abonner, eroom.instantane)
  return useMemo(() => {
    const premiereFaute = etapes.find((e) => !e.enMesure && !etapeValide(e)) ?? null
    return {
      etapes,
      courante: etapes.at(-1),
      precedente: etapes.at(-2) ?? null,
      total: etapes.reduce((s, e) => s + e.poids, 0),
      valide: !premiereFaute,
      premiereFaute,
      reinitialiser: eroom.reinitialiser,
      reinitialiserIci: eroom.reinitialiserIci,
    }
  }, [etapes])
}
