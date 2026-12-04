import { useSyncExternalStore } from 'react'

/*
 * Thème clair / sombre de tout le site (0 octet réseau : seules des variables CSS changent).
 * - Le thème est posé sur <html data-theme="light|dark">. Le petit script en ligne de
 *   index.html le pose AVANT le premier affichage (aucun flash de la mauvaise couleur).
 * - La préférence est gardée dans localStorage ; à défaut, on suit le réglage du système.
 * - La scène 3D lit le même état via useTheme() pour changer son fond et son éclairage.
 */

const CLE = 'musee-theme'
const racine = document.documentElement
const auditeurs = new Set()

const lire = () => (racine.dataset.theme === 'dark' ? 'dark' : 'light')

if (!racine.dataset.theme) {
  let enregistre = null
  try {
    enregistre = localStorage.getItem(CLE)
  } catch {
    /* stockage désactivé */
  }
  racine.dataset.theme =
    enregistre === 'dark' || enregistre === 'light'
      ? enregistre
      : window.matchMedia?.('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light'
}

export function changerTheme(theme) {
  racine.dataset.theme = theme
  try {
    localStorage.setItem(CLE, theme)
  } catch {
    /* le thème s'applique quand même, il ne sera simplement pas retenu */
  }
  auditeurs.forEach((f) => f())
}

const abonner = (f) => {
  auditeurs.add(f)
  return () => auditeurs.delete(f)
}

/** Renvoie [theme, basculer]. */
export function useTheme() {
  const theme = useSyncExternalStore(abonner, lire)
  return [theme, () => changerTheme(theme === 'dark' ? 'light' : 'dark')]
}
