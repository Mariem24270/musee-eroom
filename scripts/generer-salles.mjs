// Génère les JSON des salles à partir de scripts/contenu.mjs et vérifie la règle EROOM.
// Usage : node scripts/generer-salles.mjs (lancé automatiquement par `npm run dev` et `npm run build`).
//
//   src/data/salle1.json              Hall de P1, embarqué dans le bundle
//   public/data/salle1-retour.json    Hall quand on y revient (téléchargé)
//   public/data/salleN.json           rendu normal de chaque salle 2 à 5
//   public/data/salleN-<rendu>.json   versions plus dépouillées, servies si le plafond l'exige
//                                     (visite dans le désordre)
//   src/data/variantes.json           poids de chaque version, connu avant le téléchargement
//
// Règle appliquée (src/eroom/regles.js), pour Pn avec n > 1 :
//   valide = poids >= S && poids <= max(S, 2/3 × P(n−1))      (S = seuil choisi)
// Le seuil est un MINIMUM, modifiable par le visiteur parmi src/eroom/config.json → seuils.
// Dès que P(n−1) ≤ 1,5 × S, le plafond vaut S : la page doit peser EXACTEMENT S octets réseau.
// Pour CHAQUE seuil S, chaque salle a donc une version « seuil » de exactement S octets réseau
// (S − 300 de corps + 300 d'en-têtes), en deux exemplaires : pour un serveur qui compresse
// (gzip = S − 300) et pour un serveur qui ne compresse pas (fichier brut = S − 300).
//   seuil 3 Ko : salle4.json, salle5.json, salle1-retour.json, salleN-seuil.json (+ -brut)
//   autres     : mêmes noms suivis de -2ko, -4ko, -5ko… (+ -brut)
// Les poids réseau sont prévus pour les deux cas : serveur qui compresse (gzip) ou non.
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { fileURLToPath } from 'node:url'
import { hall, salles } from './contenu.mjs'
import { readFileSync } from 'node:fs'

const racine = join(dirname(fileURLToPath(import.meta.url)), '..')
const dossierPublic = join(racine, 'public', 'data')
const dossierSrc = join(racine, 'src', 'data')

const config = JSON.parse(readFileSync(new URL('../src/eroom/config.json', import.meta.url), 'utf8'))
const SEUILS = config.seuils
const ENTETES = 300 // Resource Timing : transferSize = corps reçu + 300 octets d'en-têtes
const NIVEAUX = ['plein', 'epure', 'filaire', 'essentiel']
const DECOR = { plein: 330, epure: 150, filaire: 0, essentiel: 0 }
// ---- Contenu -------------------------------------------------------------------------

function prng(graine) {
  let s = graine >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}
const r2 = (n) => Math.round(n * 100) / 100

/** Points de décor procéduraux (étoiles, pièces détachées). */
function genererDecor(type, n, graine) {
  const rnd = prng(graine)
  const points = []
  const arrondi = r2
  for (let i = 0; i < n; i++) {
    if (type === 'etabli') {
      // Établi : pièces détachées posées au sol autour des œuvres.
      const angle = rnd() * Math.PI * 2
      const rayon = 9 + rnd() * 6
      const y = 0.1 + rnd() * 0.3
      const t = 0.15 + rnd() * 0.45
      points.push([arrondi(rayon * Math.cos(angle)), arrondi(y), arrondi(rayon * Math.sin(angle)), arrondi(t)])
    } else {
      // Voûte d'étoiles / poussière lumineuse.
      const theta = rnd() * Math.PI * 2
      const phi = 0.15 + rnd() * 1.1
      const rayon = 16 + rnd() * 4
      const t = 0.05 + rnd() * 0.15
      points.push([
        arrondi(rayon * Math.cos(theta) * Math.sin(phi)),
        arrondi(2 + rayon * Math.cos(phi) * 0.6),
        arrondi(rayon * Math.sin(theta) * Math.sin(phi)),
        arrondi(t),
      ])
    }
  }
  return points
}

function placer(oeuvres) {
  const n = oeuvres.length
  const ouverture = Math.min(Math.PI * 0.9, 0.38 * n)
  return oeuvres.map((o, i) => {
    const angle = (n === 1 ? 0 : i / (n - 1) - 0.5) * ouverture
    return {
      ...o,
      pos: [r2(6.5 * Math.sin(angle)), r2(1.4 + (i % 2) * 0.5), r2(-6.5 * Math.cos(angle) + 2)],
      taille: r2(0.75 - Math.min(0.25, n * 0.015)),
    }
  })
}

function selectionner(oeuvres, rendu) {
  if (rendu === 'plein' || rendu === 'epure') return oeuvres
  const prioMax = rendu === 'filaire' ? 2 : 1
  return oeuvres.filter((o) => o.p <= prioMax).slice(0, rendu === 'filaire' ? 6 : 5)
}

/** JSON d'une salle (2 à 5) pour un rendu donné. */
function salleEnJson(salle, rendu) {
  const json = {
    id: salle.id,
    titre: salle.titre,
    periode: salle.periode,
    rendu,
    couleur: salle.couleur,
    intro: rendu === 'plein' ? salle.intro : salle.introCourte,
    oeuvres: placer(selectionner(salle.oeuvres, rendu)).map((o) => ({
      annee: o.annee,
      nom: o.nom,
      forme: o.forme,
      couleur: o.couleur,
      pos: o.pos,
      taille: o.taille,
      texte: rendu === 'plein' ? o.texte : rendu === 'essentiel' ? o.mot : o.court,
    })),
  }
  const n = salle.decor ? (salle.decorN?.[rendu] ?? DECOR[rendu]) : 0
  if (n) json.decor = genererDecor(salle.decor, n, salle.id * 7919)
  return json
}


// ---- Poids ---------------------------------------------------------------------------

const brut = (texte) => Buffer.byteLength(texte)
const gz = (texte) => gzipSync(texte).length
// Poids réseau prévu : les serveurs ne compressent pas les fichiers de moins de 1 Ko.
const reseau = (v, compresse) => (compresse && v.octets >= 1024 ? v.gzip : v.octets) + ENTETES

// ---- Versions « seuil » : exactement S octets réseau ----------------------------------

/** Contenus de base d'une salle, du plus riche au plus léger (sans décor). */
function basesSeuil(salle) {
  const rendu = salle.naturel === 'plein' ? 'epure' : salle.naturel
  const base = (champ, n) => ({
    id: salle.id,
    titre: salle.titre,
    periode: salle.periode,
    rendu,
    couleur: salle.couleur,
    intro: salle.intro || salle.introCourte,
    oeuvres: placer(salle.oeuvres.slice(0, n)).map((o) => ({
      annee: o.annee, nom: o.nom, forme: o.forme, couleur: o.couleur, pos: o.pos, taille: o.taille,
      texte: (champ === 'texte' && o.texte) || (champ !== 'mot' && o.court) || o.mot,
    })),
  })
  const liste = []
  for (const champ of ['texte', 'court', 'mot'])
    for (let n = salle.oeuvres.length; n >= 1; n--) liste.push(base(champ, n))
  return liste
}
function basesHall() {
  const visite =
    ' Le parcours : la Salle 2 (2006–2016) raconte le logiciel libre et le partage du code ; la Salle 3 (2016–2026) le low-tech et la réparabilité ; la Salle 4 (2026–2036) imagine un numérique sobre ; la Salle 5 (2036–2046) ne garde que les souvenirs essentiels. Les étoiles du hall sont les souvenirs de toutes les salles.'
  return [{ ...hall, texte: hall.texte + visite }, hall]
}

/**
 * Ajuste un contenu pour que son corps fasse exactement `corps` octets, compressé (gzip) ou brut :
 * on ajoute des points de décor (étoiles / pièces détachées, réellement affichés par la scène)
 * puis, pour le réglage fin, quelques espaces finaux (ignorés par JSON.parse).
 */
function ajuster(bases, typeDecor, compresse, corps) {
  const taille = compresse ? gz : brut
  const avecDecor = (base, k, graine) => JSON.stringify(k ? { ...base, decor: genererDecor(typeDecor, k, graine * 7919) } : base)
  for (const base of bases) {
    if (taille(JSON.stringify(base)) > corps - 20) continue
    for (let graine = 1; graine < 400; graine++) {
      // Recherche dichotomique du plus grand nombre de points qui tient sous `corps`…
      let bas = 0
      let haut = 4000
      while (bas < haut) {
        const m = Math.ceil((bas + haut) / 2)
        if (taille(avecDecor(base, m, graine)) <= corps) bas = m
        else haut = m - 1
      }
      // …puis réglage fin : quelques points de moins et des espaces finaux.
      for (let k = bas; k >= Math.max(0, bas - 3); k--) {
        const texte = avecDecor(base, k, graine)
        for (let espaces = 0; espaces <= (compresse ? 60 : corps); espaces++) {
          const t = taille(texte + ' '.repeat(espaces))
          if (t === corps) return texte + ' '.repeat(espaces)
          if (t > corps) break
        }
      }
      if (!compresse) break
    }
  }
  throw new Error(`impossible d'atteindre exactement ${corps} octets (${compresse ? 'gzip' : 'brut'})`)
}

// ---- Écriture ------------------------------------------------------------------------

mkdirSync(dossierPublic, { recursive: true })
for (const f of readdirSync(dossierPublic)) if (/^salle\d.*\.json$/.test(f)) rmSync(join(dossierPublic, f))
mkdirSync(dossierSrc, { recursive: true })

const catalogue = {}
const lignes = []
const ko = (o) => (o / 1000).toFixed(2).replace('.', ',')
function enregistrer(id, niveau, fichier, texte, seuil) {
  writeFileSync(join(dossierPublic, fichier), texte)
  const v = { niveau, fichier, octets: brut(texte), gzip: gz(texte) }
  if (seuil) v.seuil = seuil // version réservée à ce seuil
  catalogue[id].push(v)
  lignes.push(`  ${fichier.padEnd(26)} réseau ${ko(reseau(v, true)).padStart(6)} Ko avec gzip, ${ko(reseau(v, false)).padStart(6)} Ko sans`)
}
const versionsSeuil = (id, nom, bases, typeDecor) => {
  for (const S of SEUILS) {
    const fichier = S === 3000 ? nom : `${nom}-${S / 1000}ko`
    enregistrer(id, 'seuil', `${fichier}.json`, ajuster(bases, typeDecor, true, S - ENTETES), S)
    enregistrer(id, 'seuil', `${fichier}-brut.json`, ajuster(bases, typeDecor, false, S - ENTETES), S)
  }
}
const MIN = Math.min(...SEUILS)

// Hall : P1 l'embarque dans le bundle ; un retour au Hall télécharge sa version seuil.
catalogue[1] = []
versionsSeuil(1, 'salle1-retour', basesHall(), 'constellation')

for (const salle of salles) {
  catalogue[salle.id] = []
  // Versions riches (au-dessus du plus petit seuil) : servies quand le plafond le permet.
  for (const rendu of NIVEAUX.slice(NIVEAUX.indexOf(salle.naturel))) {
    const texte = JSON.stringify(salleEnJson(salle, rendu))
    if (brut(texte) + ENTETES <= MIN || (rendu !== salle.naturel && gz(texte) + ENTETES <= MIN)) continue
    if (salle.id >= 4) continue // salles 4 et 5 : leur fichier principal est la version seuil enrichie
    enregistrer(salle.id, rendu, rendu === salle.naturel ? `salle${salle.id}.json` : `salle${salle.id}-${rendu}.json`, texte)
  }
  versionsSeuil(salle.id, salle.id >= 4 ? `salle${salle.id}` : `salle${salle.id}-seuil`, basesSeuil(salle), salle.decor ?? 'constellation')
}

writeFileSync(join(dossierSrc, 'salle1.json'), JSON.stringify(hall))
writeFileSync(join(dossierSrc, 'variantes.json'), JSON.stringify(catalogue))

// ---- Vérification : parcours aléatoires, pour chaque seuil, avec et sans compression ----
// Même choix que le site (useSalleData) : versions riches + versions du seuil S, la première
// (la plus riche) avec S ≤ poids ≤ plafond.

const choisir = (id, plafond, compresse, S) =>
  catalogue[id].find(
    (v) => (!v.seuil || v.seuil === S) && reseau(v, compresse) >= S && reseau(v, compresse) <= plafond,
  ) ?? null

let erreurs = 0
const rnd = prng(42)
const resume = []
for (const S of SEUILS) {
  const autoriseApres = (p) => Math.max(S, Math.floor((p * 2) / 3))
  const valide = (poids, precedent) => poids >= S && poids <= Math.max(S, precedent * (2 / 3)) // formule du site
  for (const compresse of [true, false]) {
    for (let essai = 0; essai < 1500; essai++) {
      let salle = 1 + Math.floor(rnd() * 5)
      let precedent = 340000 // P1 : le socle (≈ 340 Ko) + la salle d'entrée
      for (let pas = 0; pas < 14; pas++) {
        let suivante
        do suivante = 1 + Math.floor(rnd() * 5)
        while (suivante === salle)
        const v = choisir(suivante, autoriseApres(precedent), compresse, S)
        if (!v || !valide(reseau(v, compresse), precedent)) {
          erreurs++
          if (erreurs < 5) console.error(`✘ seuil ${S} : salle ${suivante} après ${precedent} octets (${compresse ? 'gzip' : 'brut'})`)
          break
        }
        precedent = reseau(v, compresse)
        salle = suivante
      }
    }
  }
  let p = 340000
  const naturel = []
  for (const id of [2, 3, 4, 5]) {
    const v = choisir(id, autoriseApres(p), true, S)
    naturel.push(`${v.fichier} ${ko(reseau(v, true))}`)
    p = reseau(v, true)
  }
  resume.push(`  seuil ${ko(S)} Ko : ${naturel.join(' → ')}`)
}

console.log(`${lignes.length} versions de salle générées.`)
console.log('Parcours 1 → 5 (gzip), par seuil :\n' + resume.join('\n'))
if (erreurs) {
  console.error(`\n${erreurs} parcours impossible(s).`)
  process.exit(1)
}
console.log(`✔ ${SEUILS.length * 3000} parcours aléatoires valides (${SEUILS.length} seuils, avec et sans compression) : poids ≥ S et ≤ max(S, 2/3 × précédent).`)
