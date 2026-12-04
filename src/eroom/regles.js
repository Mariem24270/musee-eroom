import config from './config.json'

// Règles du défi EROOM, version « seuil minimum ».
// Unité unique à l'écran : le kilooctet décimal (1 Ko = 1000 octets), écrit à la française : 345,80 Ko.

/**
 * Seuils proposés au visiteur (src/eroom/config.json). Pour chacun, le générateur prépare des
 * versions de salle de EXACTEMENT ce poids réseau : la liste est donc fixée au build
 * (ajouter une valeur dans config.json puis relancer `npm run salles`).
 */
export const SEUILS = config.seuils
const CLE_SEUIL = 'eroom-seuil'

/**
 * Seuil choisi : le poids minimum que les pages s'engagent à atteindre. C'est un MINIMUM :
 * après P1, toute page pèse au moins SEUIL octets. Retenu dans localStorage ; le changer
 * recharge le site et démarre une nouvelle visite (les règles changent).
 */
export const SEUIL = (() => {
  try {
    const v = Number(localStorage.getItem(CLE_SEUIL))
    return SEUILS.includes(v) ? v : config.seuilParDefaut
  } catch {
    return config.seuilParDefaut
  }
})()

export function changerSeuil(octets) {
  try {
    localStorage.setItem(CLE_SEUIL, String(octets))
  } catch {
    /* stockage indisponible */
  }
  sessionStorage.clear()
  window.location.reload()
}

/** Réduction d'au moins un tiers : P(n) ≤ 2/3 × P(n−1). */
export const RATIO = 2 / 3

/**
 * Plafond de l'étape Pn (n > 1) : max(3000, 2/3 × P(n−1)), arrondi à l'octet inférieur
 * (un poids est un nombre entier d'octets : poids ≤ x ⇔ poids ≤ ⌊x⌋).
 */
export const autoriseApres = (poidsPrecedent) => Math.max(SEUIL, Math.floor(poidsPrecedent * RATIO))

/** Quelle borne fixe le plafond ? '2/3' (réduction d'un tiers) | 'seuil' (le seuil minimum est atteint) */
export const regleAppliquee = (poidsPrecedent) => (Math.floor(poidsPrecedent * RATIO) > SEUIL ? '2/3' : 'seuil')

/**
 * Validation d'une étape Pn (n > 1) :
 *   isValid = poids >= SEUIL && poids <= Math.max(SEUIL, poidsPrecedent * (2 / 3))
 * P1 (autorise == null) est la référence.
 */
export const sousLeSeuil = (e) => !e.retour && e.autorise != null && e.poids < SEUIL
// Un retour sur une salle déjà chargée (0 Ko, rien sur le réseau) n'est pas jugé.
export const etapeValide = (e) => e.retour || e.autorise == null || (e.poids >= SEUIL && e.poids <= e.autorise)

/** Une version de salle (poids réseau prévu) respecte-t-elle la règle sous ce plafond ? */
export const tailleAcceptable = (prevue, plafond) => prevue >= SEUIL && prevue <= plafond

const nf = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
/** Toujours en Ko (1 Ko = 1000 octets) : 3000 → « 3,00 Ko », 345 800 → « 345,80 Ko ». */
export const enKo = (octets) => `${nf.format((octets || 0) / 1000)} Ko`
/** Nombre seul, sans unité (axes du graphique) : « 3,00 ». */
export const nombreKo = (octets) => nf.format((octets || 0) / 1000)

/** Poids des fichiers JS/CSS du build, inscrits dans index.html par vite.config.js : { nom: [gzip, brut] }. */
export const FICHIERS_DU_BUNDLE = (() => {
  try {
    return JSON.parse(document.getElementById('poids-fichiers')?.textContent || '{}')
  } catch {
    return {}
  }
})()
export const fichierDuBundle = (url) =>
  Object.keys(FICHIERS_DU_BUNDLE).find((nom) => new URL(url).pathname.endsWith('/' + nom)) ?? null
export const EST_JSON_SALLE = (url) => /\/data\/salle\d[\w-]*\.json$/.test(url)

/** Nouvelle visite à chaque F5 / URL tapée ; seul le retour arrière du navigateur reprend la visite. */
export const REPRISE = (performance.getEntriesByType('navigation')[0]?.type ?? 'navigate') === 'back_forward'
