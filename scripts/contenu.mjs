// Source unique du contenu muséal.
// `npm run salles` transforme ce fichier en JSON minifiés :
//   - src/data/salle1.json  (Hall, embarqué dans le bundle = P1)
//   - public/data/salleN.json téléchargés à chaque entrée dans une salle.
//
// Champs d'une œuvre :
//   annee, nom, forme (primitive Three.js), couleur,
//   p      : priorité de mémoire (1 = souvenir essentiel, 2 = gardé en filaire, 3 = détail)
//   mot    : une ligne (rendu « essentiel »)
//   court  : 1 à 2 phrases (rendus « épuré » et « filaire »)
//   texte  : cartel complet (rendu « plein »)
// Les salles 4 et 5 sont des fictions prospectives (2026–2046).

export const hall = {
  id: 1,
  titre: 'Hall d’entrée — 2026',
  periode: '2026',
  intro:
    'Bienvenue au Musée des réussites de l’Humanité. Nous sommes en 2026 : derrière vous, vingt ans d’inventions partagées ; devant vous, vingt ans d’avenir à écrire.',
  texte:
    'Les souvenirs les plus anciens sont riches et colorés ; plus vous avancez dans le futur, plus la matière s’efface pour ne garder que l’essentiel. La barre EROOM en bas de l’écran suit le poids réseau de chaque page : au moins un tiers de moins à chaque salle, jusqu’au seuil minimum fixé. La pastille juste au-dessus, à droite, donne la taille totale réelle de la page.',
  sculpture: [
    { forme: 'noeud', couleur: '#f4b860', pos: [0, 1.6, 0], taille: 1.1 },
    { forme: 'anneau', couleur: '#7fd1b9', pos: [0, 1.6, 0], taille: 2.2 },
    { forme: 'anneau', couleur: '#9aa8ff', pos: [0, 1.6, 0], taille: 2.8 },
  ],
}

export const salles = [
  {
    id: 2,
    naturel: 'plein',
    titre: 'Le Logiciel Libre',
    periode: '2006–2016',
    couleur: '#7fd1b9',
    intro:
      'Une décennie où le code devient un bien commun. Des millions de personnes apprennent qu’on peut construire ensemble, en public, des outils que tout le monde a le droit d’étudier, de modifier et de partager.',
    introCourte: 'Le code devient un bien commun que chacun peut étudier, modifier et partager.',
    decor: 'constellation',
    oeuvres: [
      {
        annee: 2007, nom: 'La GPL version 3', forme: 'anneau', couleur: '#7fd1b9', p: 3,
        mot: 'Une licence qui protège la liberté des utilisateurs.',
        court: 'Publiée le 29 juin 2007 après dix-huit mois de consultation publique, la GPLv3 protège les libertés des utilisateurs face aux brevets logiciels et aux appareils verrouillés.',
        texte: 'Le 29 juin 2007, la Free Software Foundation publie la version 3 de la licence publique générale GNU, au terme de dix-huit mois de consultation publique ouverte à tous. Le texte répond aux défis de son époque : il interdit d’utiliser les brevets logiciels contre les utilisateurs et s’oppose à la « tivoïsation », ces appareils qui exécutent du code libre tout en empêchant leur propriétaire de le modifier. Une licence est un objet discret, mais celle-ci garantit à des millions de programmes quatre libertés : utiliser, étudier, modifier, redistribuer.',
      },
      {
        annee: 2008, nom: 'La forge sociale', forme: 'icosaedre', couleur: '#9aa8ff', p: 2,
        mot: 'Collaborer sur du code devient un geste quotidien.',
        court: 'En 2008 ouvre GitHub, bâti sur Git, l’outil créé par Linus Torvalds en 2005. Proposer une modification à un projet du bout du monde devient un geste ordinaire.',
        texte: 'En avril 2008 ouvre GitHub, une plateforme construite autour de Git, le gestionnaire de versions décentralisé créé par Linus Torvalds en 2005 pour le noyau Linux. Le « fork » et la « pull request » transforment la contribution : n’importe qui peut copier un projet, l’améliorer et proposer sa modification à ses auteurs. En quelques années, des dizaines de millions de personnes apprennent à relire, discuter et fusionner le travail d’inconnus. La collaboration ouverte change d’échelle.',
      },
      {
        annee: 2010, nom: 'Cartographier Haïti', forme: 'sphere', couleur: '#f4b860', p: 1,
        mot: 'Des bénévoles du monde entier cartographient Haïti en quelques jours.',
        court: 'Après le séisme du 12 janvier 2010, des centaines de bénévoles d’OpenStreetMap cartographient Port-au-Prince en quelques jours ; les secours utilisent leurs cartes libres.',
        texte: 'Le 12 janvier 2010, un séisme dévaste Haïti. Les cartes de Port-au-Prince sont lacunaires. En quelques jours, des centaines de contributeurs d’OpenStreetMap, la carte libre du monde fondée en 2004, tracent depuis des images satellites les rues, les bâtiments effondrés et les camps de réfugiés. Les équipes de secours chargent ces données libres dans leurs GPS. L’épisode donne naissance à l’équipe humanitaire d’OpenStreetMap, mobilisée depuis lors à chaque catastrophe. Une carte partagée peut sauver des vies.',
      },
      {
        annee: 2012, nom: 'Raspberry Pi', forme: 'cube', couleur: '#ff8fa3', p: 2,
        mot: 'Un ordinateur à 35 dollars pour apprendre.',
        court: 'Lancé en février 2012, cet ordinateur de la taille d’une carte de crédit, vendu 35 dollars et animé par Linux, remet la programmation entre les mains des élèves.',
        texte: 'Le 29 février 2012, la fondation britannique Raspberry Pi met en vente un ordinateur de la taille d’une carte de crédit pour 35 dollars. Le projet est né d’un constat : les étudiants n’apprennent plus comment fonctionnent les machines. Animé par un système GNU/Linux, documenté ouvertement, le petit circuit se retrouve dans les salles de classe, les ateliers, les stations météo et les laboratoires. Il s’en vend des dizaines de millions, et toute une génération apprend à programmer en soudant des fils.',
      },
      {
        annee: 2012, nom: 'La circulaire Ayrault', forme: 'cylindre', couleur: '#c3a6ff', p: 3,
        mot: 'L’État français choisit le logiciel libre.',
        court: 'Le 19 septembre 2012, une circulaire du Premier ministre oriente l’administration française vers le logiciel libre et donne naissance au socle interministériel de logiciels libres.',
        texte: 'Le 19 septembre 2012, le Premier ministre Jean-Marc Ayrault signe une circulaire sur l’usage du logiciel libre dans l’administration. Elle recommande de l’envisager systématiquement, de mutualiser les compétences entre ministères et de contribuer en retour aux projets utilisés. Elle donne naissance au socle interministériel de logiciels libres, une liste publique des outils recommandés aux agents de l’État. Le logiciel libre devient une question de souveraineté et de bonne gestion de l’argent public.',
      },
      {
        annee: 2013, nom: 'Le conteneur', forme: 'cube', couleur: '#5ec8f2', p: 3,
        mot: 'Un logiciel emballé fonctionne partout.',
        court: 'En mars 2013, Docker est publié en open source : un logiciel et ses dépendances s’emballent dans un conteneur léger qui fonctionne à l’identique sur n’importe quelle machine.',
        texte: 'En mars 2013, la société dotCloud publie Docker en open source. L’idée reprend celle du conteneur maritime : emballer un logiciel avec tout ce dont il a besoin pour qu’il fonctionne à l’identique partout, sur l’ordinateur d’un étudiant comme dans un centre de données. Plus légers que des machines virtuelles, les conteneurs permettent de faire tourner davantage de services sur moins de serveurs. Un an plus tard, Google publie Kubernetes pour les orchestrer. L’infrastructure du Web se réécrit en commun.',
      },
      {
        annee: 2014, nom: 'Dégooglisons Internet', forme: 'octaedre', couleur: '#ffd166', p: 2,
        mot: 'Des services libres et éthiques pour tous.',
        court: 'En octobre 2014, l’association Framasoft lance des alternatives libres aux services des géants du Web, puis fédère en 2016 le collectif des CHATONS, des hébergeurs de proximité.',
        texte: 'En octobre 2014, l’association française Framasoft lance la campagne « Dégooglisons Internet ». Pendant trois ans, elle met en ligne des dizaines de services libres, gratuits et respectueux de la vie privée : pads collaboratifs, agendas, sondages, cartes, visioconférence. Plutôt que de devenir à son tour un géant, elle fédère en 2016 le collectif des CHATONS, des hébergeurs associatifs, transparents, ouverts, neutres et solidaires. Le message est clair : un autre numérique est possible, et il est à portée de main.',
      },
      {
        annee: 2015, nom: 'Let’s Encrypt', forme: 'noeud', couleur: '#06d6a0', p: 1,
        mot: 'Le chiffrement du Web devient gratuit.',
        court: 'En décembre 2015, Let’s Encrypt ouvre au public une autorité de certification gratuite et automatisée : le chiffrement HTTPS devient la norme du Web.',
        texte: 'En 2015, l’autorité de certification Let’s Encrypt délivre son premier certificat, puis ouvre au public en décembre. Avant elle, sécuriser un site en HTTPS coûtait de l’argent et des heures de configuration ; beaucoup de sites restaient en clair. Grâce à un protocole ouvert et automatisé, n’importe quel site peut désormais obtenir gratuitement un certificat renouvelé tout seul. En quelques années, la majorité du trafic Web devient chiffrée. Un bien commun de sécurité pour tous les internautes.',
      },
      {
        annee: 2016, nom: 'La République numérique', forme: 'tore', couleur: '#ef476f', p: 1,
        mot: 'L’ouverture des données publiques par défaut.',
        court: 'La loi du 7 octobre 2016 fait de l’ouverture des données publiques la règle et demande aux administrations d’encourager l’usage des logiciels libres.',
        texte: 'Le 7 octobre 2016 est promulguée la loi pour une République numérique, rédigée après une consultation en ligne qui a réuni plus de 21 000 participants. Elle fait de l’ouverture des données publiques la règle et non plus l’exception, et demande aux administrations d’encourager l’utilisation des logiciels libres et des formats ouverts. Le code source des algorithmes publics devient un document communicable. La transparence de l’action publique entre dans l’ère numérique.',
      },
    ],
  },
  {
    id: 3,
    naturel: 'epure',
    titre: 'Le Low-Tech & la Réparabilité',
    periode: '2016–2026',
    couleur: '#f4b860',
    intro:
      'Une décennie où l’on redécouvre que l’innovation peut être simple, sobre et durable : réparer plutôt que jeter, faire mieux avec moins.',
    introCourte: 'Réparer plutôt que jeter, faire mieux avec moins.',
    decor: 'etabli',
    oeuvres: [
      {
        annee: 2016, nom: 'Nomade des Mers', forme: 'cone', couleur: '#f4b860', p: 3,
        mot: 'Un tour du monde des technologies simples.',
        court: 'En 2016, le Low-tech Lab part autour du monde à bord d’un catamaran pour recenser et tester des low-tech : utiles, accessibles et durables, documentées en libre accès.',
      },
      {
        annee: 2018, nom: 'Le site qui dort la nuit', forme: 'sphere', couleur: '#ffd166', p: 2,
        mot: 'Un site Web alimenté par le soleil.',
        court: 'En 2018, Low-tech Magazine héberge son site sur un petit serveur solaire à Barcelone. Les pages sont ultra-légères ; quand le ciel reste couvert, le site se met en veille.',
      },
      {
        annee: 2020, nom: 'La loi AGEC', forme: 'tore', couleur: '#7fd1b9', p: 3,
        mot: 'La loi française contre le gaspillage.',
        court: 'La loi anti-gaspillage pour une économie circulaire du 10 février 2020 interdit la destruction des invendus non alimentaires et prépare l’affichage de la réparabilité.',
      },
      {
        annee: 2021, nom: 'L’indice de réparabilité', forme: 'cube', couleur: '#06d6a0', p: 1,
        mot: 'Une note sur 10 pour réparer.',
        court: 'Depuis le 1er janvier 2021, smartphones, ordinateurs et téléviseurs vendus en France affichent une note de réparabilité sur 10. En 2025, l’indice de durabilité prend le relais.',
      },
      {
        annee: 2021, nom: 'L’ordinateur en pièces', forme: 'cube', couleur: '#9aa8ff', p: 3,
        mot: 'Un portable qu’on répare avec un tournevis.',
        court: 'En 2021, le Framework Laptop propose un portable modulaire : écran, clavier, batterie et ports se remplacent avec un seul tournevis fourni dans la boîte.',
      },
      {
        annee: 2021, nom: 'La loi REEN', forme: 'anneau', couleur: '#c3a6ff', p: 2,
        mot: 'Réduire l’empreinte du numérique.',
        court: 'La loi du 15 novembre 2021 vise à réduire l’empreinte environnementale du numérique en France : former à la sobriété, lutter contre l’obsolescence, écoconcevoir les services.',
      },
      {
        annee: 2023, nom: 'Le téléphone qui dure', forme: 'cylindre', couleur: '#5ec8f2', p: 3,
        mot: 'Un smartphone réparable et soutenu longtemps.',
        court: 'En 2023, le Fairphone 5 arrive avec des pièces remplaçables à la maison et des mises à jour promises pendant de longues années : la durée de vie devient un argument.',
      },
      {
        annee: 2024, nom: 'Le RGESN', forme: 'octaedre', couleur: '#ff8fa3', p: 2,
        mot: 'Un référentiel pour écoconcevoir le Web.',
        court: 'En 2024, l’Arcep et l’Arcom publient le référentiel général d’écoconception des services numériques : 78 critères pour des sites plus légers et plus durables.',
      },
      {
        annee: 2024, nom: 'Le droit à la réparation', forme: 'noeud', couleur: '#ef476f', p: 1,
        mot: 'Réparer devient un droit européen.',
        court: 'En 2024, l’Union européenne adopte une directive qui oblige les fabricants à proposer la réparation de nombreux appareils, même après la garantie.',
      },
      {
        annee: 2024, nom: 'Un seul chargeur', forme: 'cylindre', couleur: '#f4b860', p: 3,
        mot: 'L’USB-C pour tous les appareils.',
        court: 'Fin 2024, l’USB-C devient le chargeur commun obligatoire des téléphones et appareils portables vendus dans l’Union européenne : moins de câbles, moins de déchets.',
      },
    ],
  },
  {
    id: 4,
    naturel: 'filaire',
    titre: 'L’Ère de la Sobriété Numérique',
    periode: '2026–2036',
    couleur: '#9aa8ff',
    intro: 'Fiction prospective, 2026–2036 : le numérique apprend à maigrir. Les pages s’allègent, les appareils durent, les logiciels publics deviennent des communs et les serveurs rendent leur chaleur à la ville.',
    introCourte: 'Fiction prospective : le numérique apprend à maigrir.',
    decor: 'constellation',
    decorN: { filaire: 30 }, // quelques points : la mémoire du réseau
    oeuvres: [
      {
        annee: 2026, nom: 'Le défi EROOM', forme: 'anneau', couleur: '#9aa8ff', p: 1,
        mot: 'Chaque clic allège le Web d’un tiers.',
        court: 'Nuit de l’Info 2026 : des étudiants prouvent qu’un site peut s’alléger d’un tiers à chaque clic. La loi de Moore s’inverse.',
        texte: 'Décembre 2026, Nuit de l’Info : des équipes d’étudiants relèvent le défi EROOM, la loi de Moore à l’envers. Leur musée en 3D ne charge son moteur qu’une seule fois, puis chaque salle pèse au moins un tiers de moins que la précédente, jusqu’à un seuil minimum de 3 Ko affiché en direct dans une barre de mesure. La démonstration frappe : la sobriété n’est pas une privation, c’est une contrainte de conception qui oblige à choisir ce qui compte vraiment.',
      },
      {
        annee: 2029, nom: 'La page de 100 Ko', forme: 'cube', couleur: '#7fd1b9', p: 2,
        mot: 'Le Web sobre devient la norme.',
        court: 'Les services publics s’engagent : aucune page ne dépasse 100 Ko. Les vieux téléphones redeviennent de bons navigateurs.',
        texte: 'En 2029, les services publics adoptent une règle simple : aucune page ne dépasse 100 Ko. Les polices décoratives, les vidéos en lecture automatique et les traceurs disparaissent ; le texte, les formulaires et les cartes restent. Les démarches deviennent plus rapides sur les réseaux lents des zones rurales, et les téléphones de dix ans retrouvent une seconde vie de navigateurs parfaitement utilisables.',
      },
      {
        annee: 2030, nom: 'Le grand reconditionnement', forme: 'icosaedre', couleur: '#5ec8f2', p: 2,
        mot: 'Un ordinateur sur deux a déjà vécu une vie.',
        court: 'La moitié des ordinateurs vendus en Europe sont reconditionnés ; les ateliers de réparation rouvrent en centre-ville.',
        texte: 'En 2030, un ordinateur sur deux vendu en Europe a déjà eu une première vie. Les reconditionneurs testent, nettoient et remplacent batteries et disques, puis garantissent les machines comme des neuves. Les ateliers de réparation rouvrent en centre-ville, les écoles s’équipent à moindre coût, et la fabrication, qui représente l’essentiel de l’empreinte d’un appareil, recule enfin.',
      },
      {
        annee: 2032, nom: 'Le téléphone de dix ans', forme: 'cylindre', couleur: '#f4b860', p: 1,
        mot: 'Dix ans de vie garantis.',
        court: 'Mises à jour et pièces détachées garanties dix ans : on transmet son téléphone comme une montre.',
        texte: 'En 2032, les fabricants garantissent dix ans de mises à jour de sécurité et de pièces détachées. Écran, batterie, caméra et connecteur se changent en quelques minutes avec un tournevis ordinaire. Le téléphone cesse d’être un objet de mode renouvelé tous les deux ans : on le répare, on le transmet à un proche, comme une montre ou un outil de qualité.',
      },
      {
        annee: 2033, nom: 'Le catalogue des communs', forme: 'sphere', couleur: '#c3a6ff', p: 2,
        mot: 'Les logiciels publics deviennent des communs.',
        court: 'Les administrations européennes partagent leurs logiciels libres dans un catalogue commun que chaque citoyen peut auditer.',
        texte: 'En 2033, les administrations européennes publient leurs logiciels sous licence libre dans un catalogue commun. Une mairie qui a développé un outil de prise de rendez-vous le partage avec toutes les autres ; une faille corrigée à Lisbonne l’est aussi à Tallinn. Chaque citoyen peut lire le code qui calcule ses droits : la transparence devient une propriété technique et non plus une promesse.',
      },
      {
        annee: 2035, nom: 'Les serveurs chauffent la ville', forme: 'octaedre', couleur: '#ef476f', p: 1,
        mot: 'La chaleur des données chauffe les logements.',
        court: 'Chaque centre de données récupère sa chaleur pour les réseaux de chauffage urbain.',
        texte: 'En 2035, aucun centre de données ne peut plus rejeter sa chaleur dans l’air. Raccordés aux réseaux de chauffage urbain, les serveurs chauffent des logements, des piscines et des serres. Les calculs se déplacent selon les saisons et l’ensoleillement, et l’on mesure désormais un service numérique à l’énergie qu’il consomme comme à celle qu’il rend à la ville.',
      },
    ],
  },
  {
    id: 5,
    naturel: 'essentiel',
    titre: 'Les Souvenirs Essentiels',
    periode: '2036–2046',
    couleur: '#7d8aa8',
    intro: 'Fiction prospective, 2036–2046 : il ne reste que l’essentiel. Une salle claire et presque vide, quatre souvenirs, et la lumière qui suffit à les voir.',
    introCourte: 'Il ne reste que l’essentiel.',
    decor: null,
    oeuvres: [
      { annee: 2038, nom: 'L’archive de verre', forme: 'cube', couleur: '#7d8aa8', p: 1, mot: 'Le savoir commun gravé pour dix mille ans.', texte: 'En 2038, les grandes bibliothèques numériques du monde gravent leurs collections communes sur des plaques de verre de quartz, lisibles avec un simple microscope et stables pendant des millénaires. Encyclopédies, cartes libres, codes sources et archives scientifiques y sont conservés sans électricité ni serveur. On ne garde plus tout : on choisit ensemble ce qui mérite de traverser le temps.' },
      { annee: 2040, nom: 'La sobriété heureuse', forme: 'tore', couleur: '#7d8aa8', p: 1, mot: 'Moins d’écrans, plus de liens.', texte: 'En 2040, le temps passé devant les écrans baisse pour la première fois depuis un demi-siècle. Les applications affichent leur coût en énergie et en attention, les notifications deviennent rares et choisies. Les places, les bibliothèques et les ateliers partagés se remplissent : la sobriété n’est plus vécue comme un renoncement, mais comme du temps rendu.' },
      { annee: 2042, nom: 'Le dernier objet jetable', forme: 'sphere', couleur: '#7d8aa8', p: 1, mot: 'Tout ce qui se fabrique se répare.', texte: 'En 2042, le dernier objet électronique conçu pour être jeté sort du marché européen. Chaque appareil est livré avec ses plans, ses pièces et son mode d’emploi de réparation. Les déchets électroniques diminuent année après année, et les métaux rares déjà extraits circulent d’un objet à l’autre au lieu de finir enfouis.' },
      { annee: 2046, nom: 'Partager', forme: 'anneau', couleur: '#7d8aa8', p: 1, mot: 'Ce qui compte tient en quelques octets.', texte: '2046, vingt ans après le défi EROOM. Le musée lui-même tient en quelques kilooctets : un titre, une date, une phrase. Ce qui compte vraiment se partage librement et se transmet sans effort. La dernière salle est presque vide, et c’est voulu : il reste de la place pour ce que vous inventerez.' },
    ],
  },
]
