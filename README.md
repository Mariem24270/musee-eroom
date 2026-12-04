# Le Musée des réussites de l'Humanité (2006–2046)

Nuit de l'Info 2026. Un musée 3D en React (Vite + React Router + @react-three/fiber) : cinq salles,
des œuvres 100 % procédurales, un thème clair / sombre, la barre EROOM (poids réseau) et une pastille
(taille totale réelle de la page).

## Lancer

```bash
npm install
npm run dev                         # développement
npm run build && npm run preview    # version de production (à utiliser pour mesurer les poids)
```

`npm run salles` régénère les JSON des salles depuis `scripts/contenu.mjs` et vérifie leur poids (appelé par `dev` et `build`).

## Arborescence

```
├── index.html                  thème posé avant l'affichage, favicon inline, polices système
├── vite.config.js              base './' + poids des fichiers du build inscrits dans index.html
├── scripts/
│   ├── contenu.mjs             SOURCE UNIQUE des textes muséaux (à éditer)
│   └── generer-salles.mjs      → JSON minifiés des salles
├── public/data/                téléchargé à la 1re visite d'une salle (généré)
│   ├── salle2.json             Logiciel Libre          — rendu plein (riche, coloré)
│   ├── salle3.json             Low-Tech & Réparabilité — rendu épuré
│   ├── salle4.json             Sobriété Numérique      — rendu filaire
│   ├── salle5.json             Souvenirs Essentiels    — rendu minimaliste
│   ├── salle1-retour.json      Hall, quand on y revient
│   └── salleN-<rendu|seuil>.json  versions plus dépouillées (visite dans le désordre)
└── src/
    ├── main.jsx, App.jsx       HashRouter, une seule <Canvas> pour toute la visite
    ├── salles.js               plan du musée
    ├── data/salle1.json        Hall (embarqué dans le bundle) — généré
    ├── data/variantes.json     poids de chaque version, connu avant téléchargement — généré
    ├── eroom/regles.js         règle des 2/3, seuil 3 Ko, unités
    ├── hooks/useEroomTracker.js  poids réseau par page (barre EROOM)
    ├── hooks/useTheme.js       thème clair / sombre (data-theme + localStorage)
    ├── hooks/usePageMetrics.js taille totale réelle de la page (pastille)
    ├── hooks/useSalleData.js   choix de la version + fetch + cache de session
    ├── styles.css              styles globaux, deux thèmes en variables CSS
    └── components/
        ├── Scene3D.jsx         scène procédurale, suit le thème
        ├── Cartel.jsx          cartel d'exposition + accordéon des inventions
        ├── Navigation.jsx      barre du haut : frise des salles + bouton de thème
        ├── ThemeToggle.jsx     « Mode Sombre » / « Mode Clair »
        ├── EroomHUD.jsx        barre EROOM + journal de visite réseau
        └── PoidsPopup.jsx      pastille + petite carte « Poids réel de la page »
```

## Thème clair / sombre

Bouton dans la barre du haut. Le thème est posé sur `<html data-theme="light|dark">` et retenu dans
`localStorage` (`musee-theme`) ; sans choix enregistré, le réglage du système est suivi. Changer de thème ne
télécharge rien : seules des variables CSS et les couleurs de la scène 3D changent.

## Deux mesures, deux rôles

**Barre EROOM (en bas)** — défi Nuit de l'Info, poids **réseau** de chaque page (`transferSize`,
colonne *Transferred* de l'onglet Réseau) :

| Règle officielle | Dans le site |
|---|---|
| Info visible sur tout le parcours : poids total et poids de la page | barre permanente : poids réseau de la page, plafond, seuil, total réseau |
| Page ≤ 2/3 de la précédente (−33 %) **ou** ≤ seuil | validation de Pn : `poids >= 3000 && poids <= Math.max(3000, poidsPrecedent * (2 / 3))` |
| Seuil choisi | **modifiable** dans le journal (menu « Seuil minimum ») parmi les valeurs de `src/eroom/config.json` (2, 3, 4, 5 Ko ; 3 Ko par défaut), retenu dans `localStorage`. C'est un **minimum** : après P1, toute page pèse au moins le seuil, sinon ligne et voyant rouges. Changer de seuil démarre une nouvelle visite |
| Toujours une version possible | pour **chaque** seuil S, chaque salle a une version de **exactement S octets réseau** (S − 300 de corps + 300 d'en-têtes), compressée et brute (`…-brut.json`). Ajouter un seuil : l'écrire dans `config.json` puis `npm run salles` |
| N'importe quel ordre de visite | avant de télécharger, le site choisit la version la plus riche qui tient sous le plafond (`variantes.json`). `npm run salles` vérifie 12 000 parcours aléatoires (4 seuils, avec et sans compression) |
| P1 non gonflée | HTML + un bundle + CSS + la salle d'entrée, sans police, image ni modèle |

Parcours 1 → 5 (Chromium et Firefox, `npm run preview`) : Hall ≈ 344,93 Ko → Salle 2 6,27 Ko → Salle 3 3,13 Ko →
Salle 4 3,00 Ko → Salle 5 3,00 Ko (seuil atteint à P4). Première visite d'une salle : son fichier est vraiment
téléchargé. Retour sur une salle déjà visitée (↺) : rien n'est re-téléchargé, l'étape pèse 0,00 Ko et n'est pas
jugée ; la page suivante est comparée à la dernière page réellement téléchargée. F5 ou « Réinitialiser la visite (Test Jury) » : nouvelle visite, la page chargée redevient P1.
Toutes les valeurs affichées sont en Ko (1 Ko = 1000 octets), écrites à la française : 345,80 Ko.

**Pastille « Poids réel de la page » (juste au-dessus de la barre, à droite)** — taille totale de la page
en mémoire, pas seulement ce qui passe sur le réseau :
socle HTML + JS + CSS décompressés (`decodedBodySize`) + JSON de la salle + scène 3D (tampons des géométries,
matrices d'instances, textures générées) + DOM rendu. Détail, cumul de la visite, historique et bouton
« Réinitialiser ».

## Éco-conception

- Un seul bundle, aucune police, image, texture ni modèle 3D.
- Une seule `<Canvas>` (un seul contexte WebGL) gardée pendant toute la visite.
- Les salles filaires et minimalistes passent en `frameloop="demand"` : l'image n'est redessinée que si
  quelque chose bouge.
- Respect de `prefers-reduced-motion` et `prefers-reduced-transparency`, `powerPreference: 'low-power'`, DPR ≤ 1,5.

## Contenu

Les salles 2 et 3 relatent des faits réels. Les salles 4 et 5 (2026–2046) sont des **fictions prospectives**.

## Mise en ligne (GitHub Pages)

Le workflow `.github/workflows/deploy.yml` compile le site (`npm ci` puis `npm run build`) et publie `dist/`
sur GitHub Pages à chaque push sur `main`. À activer une fois dans le dépôt : **Settings → Pages → Source :
GitHub Actions**. Le site utilise `base: './'` et un HashRouter : il fonctionne tel quel à l'adresse
`https://<compte>.github.io/<dépôt>/`.
