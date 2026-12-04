import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { gzipSync } from 'node:zlib'

/**
 * Inscrit dans index.html le poids de chaque fichier JS/CSS du build :
 * [poids compressé (gzip), poids décompressé]. Si le navigateur reprend un fichier de son
 * cache mémoire sans en donner la taille, usePageMetrics utilise ces valeurs.
 */
function poidsDesFichiers() {
  return {
    name: 'poids-des-fichiers',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        const poids = {}
        for (const [nom, f] of Object.entries(ctx.bundle ?? {})) {
          if (!/\.(js|css)$/.test(nom)) continue
          const contenu = f.type === 'chunk' ? f.code : f.source
          poids[nom] = [gzipSync(contenu).length, Buffer.byteLength(contenu)]
        }
        return {
          html,
          tags: [{ tag: 'script', attrs: { type: 'application/json', id: 'poids-fichiers' }, children: JSON.stringify(poids), injectTo: 'head' }],
        }
      },
    },
  }
}

// base './' + HashRouter : le site fonctionne sur n'importe quel hébergement statique
// (GitHub Pages, Netlify, clé USB…) sans règle de réécriture serveur.
export default defineConfig({
  base: './',
  plugins: [react(), poidsDesFichiers()],
  // Three.js est chargé en un seul bloc avec React : un seul fichier JS pour tout le site.
  build: { target: 'es2020', sourcemap: false, chunkSizeWarningLimit: 1400 },
})
