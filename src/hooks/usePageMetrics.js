import { useMemo, useSyncExternalStore } from 'react'
import { EST_JSON_SALLE, FICHIERS_DU_BUNDLE, REPRISE, fichierDuBundle } from '../eroom/regles'

/*
 * Poids RÉEL de chaque page (pastille), à distinguer du poids CHARGÉ (barre EROOM).
 *
 * La barre EROOM compte ce qui est téléchargé à chaque étape : après P1, seulement le JSON
 * de la salle (quelques Ko), car le socle est déjà là. Le poids réel, lui, compte TOUT ce dont la
 * page a besoin, comme si on l'ouvrait seule dans un onglet neuf :
 *
 *   poids réel = socle (HTML + JS + CSS) + données de la salle (JSON)
 *
 * Deux chiffres, comme la barre d'état de l'onglet Réseau :
 *   - « transféré » : octets sur le réseau (transferSize ; fichier en cache : poids compressé)
 *   - « ressources » : taille décompressée (decodedBodySize)
 * En plus, à titre indicatif : mémoire de la scène 3D et taille du DOM (non ajoutées au total).
 *
 * Les pages portent le même numéro Pn que le journal EROOM ; l'historique repart de zéro à
 * chaque F5 ou réinitialisation.
 */

const CLE = 'eroom-pages-v2'
const DOC = Math.round(performance.timeOrigin)
if (!REPRISE) sessionStorage.removeItem(CLE)

function lire() {
  try {
    const v = JSON.parse(sessionStorage.getItem(CLE))
    return Array.isArray(v) ? v : []
  } catch {
    return []
  }
}

let etat = { pages: REPRISE ? lire() : [] }
const auditeurs = new Set()

function publier() {
  etat = { pages: etat.pages.map((p) => ({ ...p })) }
  try {
    sessionStorage.setItem(CLE, JSON.stringify(etat.pages))
  } catch {
    /* stockage indisponible : la mesure continue en mémoire */
  }
  auditeurs.forEach((f) => f())
}

/** Poids d'un fichier : transféré (réseau, ou poids compressé s'il vient du cache) et ressources (décompressé). */
function poidsFichier(r) {
  const nom = fichierDuBundle(r.name)
  const [gzipBuild = 0, brutBuild = 0] = nom ? FICHIERS_DU_BUNDLE[nom] : []
  // Vrai transfert réseau : transferSize. Fichier « cached » / 304 : son poids compressé
  // (encodedBodySize ; si le navigateur le cache aussi, le poids gzip calculé au build).
  const transfere =
    r.encodedBodySize > 0
      ? r.transferSize >= r.encodedBodySize
        ? r.transferSize
        : r.encodedBodySize
      : Math.max(r.transferSize || 0, gzipBuild)
  return { transfere, ressources: r.decodedBodySize || brutBuild }
}

/** Socle du document courant : HTML + JS + CSS (tout sauf les JSON de salle). */
function mesurerSocle() {
  const entrees = [...performance.getEntriesByType('navigation'), ...performance.getEntriesByType('resource')]
  const socle = { transfere: 0, ressources: 0, fichiers: 0 }
  for (const r of entrees) {
    if (EST_JSON_SALLE(r.name)) continue
    const f = poidsFichier(r)
    socle.transfere += f.transfere
    socle.ressources += f.ressources
    socle.fichiers += 1
  }
  // Fichiers du bundle repris du cache mémoire sans entrée Resource Timing : tailles connues au build.
  for (const [nom, [gzip, brut]] of Object.entries(FICHIERS_DU_BUNDLE)) {
    if (!entrees.some((r) => fichierDuBundle(r.name) === nom)) {
      socle.transfere += gzip
      socle.ressources += brut
      socle.fichiers += 1
    }
  }
  return socle
}

const mesurerDom = () => new Blob([document.documentElement.outerHTML]).size

function rafraichirSocle() {
  const socle = mesurerSocle()
  let change = false
  for (const p of etat.pages) {
    if (p.doc === DOC && JSON.stringify(p.socle) !== JSON.stringify(socle)) {
      p.socle = socle
      change = true
    }
  }
  if (change) publier()
}

try {
  new PerformanceObserver(rafraichirSocle).observe({ type: 'resource', buffered: true })
} catch {
  /* navigateur ancien */
}
window.addEventListener('load', () => setTimeout(rafraichirSocle, 0))

const pageN = (n) => etat.pages.find((p) => p.n === n)

export const pageMetrics = {
  abonner(f) {
    auditeurs.add(f)
    return () => auditeurs.delete(f)
  },
  instantane: () => etat,

  /** Nouvelle page Pn (même numéro que l'étape EROOM). */
  ouvrir(n, salle) {
    if (pageN(n)) return
    etat.pages.push({
      n,
      salle,
      doc: DOC,
      socle: mesurerSocle(),
      donnees: { transfere: 0, ressources: 0 },
      fichier: null,
      scene: 0,
      dom: 0,
      pret: false,
    })
    etat.pages.sort((a, b) => a.n - b.n)
    publier()
  },

  /**
   * Données de la salle. `url` = fichier téléchargé (null si les données sont dans le bundle :
   * elles sont alors déjà comptées dans le socle).
   */
  noterDonnees(n, fichier, url, octetsTexte) {
    const p = pageN(n)
    if (!p) return
    let donnees = { transfere: 0, ressources: 0 }
    if (url) {
      const r = performance.getEntriesByName(url).at(-1)
      donnees = r ? poidsFichier(r) : { transfere: octetsTexte + 300, ressources: octetsTexte }
      if (!donnees.transfere) donnees.transfere = (r?.encodedBodySize || octetsTexte) + 300
      if (!donnees.ressources) donnees.ressources = octetsTexte
    }
    Object.assign(p, { fichier, donnees, pret: true })
    publier()
  },

  /** Retour sur une salle déjà chargée : la page a toujours besoin des mêmes données (poids réel inchangé). */
  noterRetour(n, salle) {
    const p = pageN(n)
    const avant = etat.pages.findLast((q) => q.salle === salle && q.n < n && q.pret)
    if (!p) return
    Object.assign(p, {
      fichier: avant?.fichier ? `${avant.fichier.replace(/ \(déjà chargé\)$/, '')} (déjà chargé)` : null,
      donnees: avant ? { ...avant.donnees } : { transfere: 0, ressources: 0 },
      pret: true,
    })
    publier()
  },

  /** Appelé par la scène 3D une fois la salle rendue : mémoire 3D + DOM de la page actuelle. */
  noterRendu(salle, octetsScene) {
    const p = etat.pages.at(-1)
    if (!p || p.salle !== salle) return
    p.scene = octetsScene
    p.dom = mesurerDom()
    publier()
  },

  /** Vide sessionStorage et recharge proprement la page. */
  reinitialiser() {
    sessionStorage.clear()
    window.location.reload()
  },
}

export function usePageMetrics() {
  const { pages: brutes } = useSyncExternalStore(pageMetrics.abonner, pageMetrics.instantane)
  return useMemo(() => {
    const pages = brutes.map((p) => ({
      ...p,
      reel: p.socle.transfere + p.donnees.transfere, // poids réel, transféré
      ressources: p.socle.ressources + p.donnees.ressources, // poids réel, décompressé
    }))
    return {
      pages,
      courante: pages.at(-1) ?? null,
      reinitialiser: pageMetrics.reinitialiser,
    }
  }, [brutes])
}
