// Plan du musée (embarqué dans le bundle). Le contenu des salles 2 à 5 est téléchargé à chaque visite.
export const SALLES = [
  { id: 1, chemin: '/', titre: 'Hall d’entrée', periode: '2026', couleur: '#f4b860' },
  { id: 2, chemin: '/salle/2', titre: 'Le Logiciel Libre', periode: '2006–2016', couleur: '#7fd1b9' },
  { id: 3, chemin: '/salle/3', titre: 'Low-Tech & Réparabilité', periode: '2016–2026', couleur: '#f4b860' },
  { id: 4, chemin: '/salle/4', titre: 'L’Ère de la Sobriété Numérique', periode: '2026–2036', couleur: '#9aa8ff' },
  { id: 5, chemin: '/salle/5', titre: 'Les Souvenirs Essentiels', periode: '2036–2046', couleur: '#7d8aa8' },
]

export const salle = (id) => SALLES.find((s) => s.id === id)

// État de la mémoire selon le niveau de rendu servi (4 = intact … 1 = fragmentaire).
export const RENDUS = {
  plein: { etat: 'Souvenir intact', niveau: 4 },
  epure: { etat: 'Souvenir estompé', niveau: 3 },
  filaire: { etat: 'Souvenir lointain', niveau: 2 },
  essentiel: { etat: 'Souvenir fragmentaire', niveau: 1 },
}
