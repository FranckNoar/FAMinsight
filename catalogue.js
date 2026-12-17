/*
 * Catalogue d'AFRAM MEDIA : espaces, domaines, émissions, articles, événements
 * et projets du Student Lab. Les épisodes et les réglages sont dans
 * programmes.js.
 *
 * Les textes viennent du dossier « Projet de création d'AFRAM MEDIA »
 * (Ultimate Factory, décembre 2026). Les listes articles, événements et
 * projets sont vides : elles se remplissent au fil des publications.
 */

// Les entités de la marque (section 5 du dossier).
window.AFRAM_ESPACES = {
  tv: {
    name: "AFRAM TV",
    tagline: "La chaîne audiovisuelle de l'École AFRAM.",
    contents: ["Émissions et magazines", "Interviews", "Reportages", "Débats", "Documentaires", "Couverture des événements", "Présentations de projets étudiants"]
  },
  radio: {
    name: "AFRAM RADIO",
    tagline: "La plateforme audio.",
    contents: ["Podcasts", "Chroniques", "Interviews", "Débats", "Capsules pédagogiques", "Actualités du campus", "Émissions consacrées aux métiers"]
  },
  talks: {
    name: "AFRAM TALKS",
    tagline: "Conférences, discussions et partage d'expériences avec des enseignants, des entrepreneurs, des dirigeants, des experts et des personnalités.",
    contents: ["Conférences", "Masterclass", "Échanges avec des experts"]
  },
  insights: {
    name: "AFRAM INSIGHTS",
    tagline: "L'analyse et la vulgarisation.",
    contents: ["Études", "Décryptages", "Analyses économiques", "Questions de société", "Innovation", "Management", "Technologies", "Environnement"]
  },
  lab: {
    name: "AFRAM STUDENT LAB",
    tagline: "Le laboratoire des idées : collecter, sélectionner, préparer et présenter les projets des étudiants devant des professionnels et des experts.",
    contents: ["Pitchs de projets", "Idées entrepreneuriales", "Innovations environnementales"]
  },
  campus: {
    name: "AFRAM CAMPUS",
    tagline: "La vie étudiante et institutionnelle.",
    contents: ["Actualités de l'école", "Activités pédagogiques", "Associations", "Événements", "Initiatives étudiantes", "Portraits d'étudiants"]
  },
  career: {
    name: "AFRAM CAREER",
    tagline: "L'employabilité : préparer les étudiants au monde du travail.",
    contents: ["Ateliers de rédaction de CV", "Simulations d'entretiens", "Rencontres avec des recruteurs", "Présentation des métiers", "Témoignages de jeunes professionnels", "Découverte des entreprises"]
  }
};

// Les quatre domaines académiques (section 6).
window.AFRAM_DOMAINES = {
  management: {
    name: "Management",
    themes: ["Entrepreneuriat", "Gestion d'entreprise", "Leadership", "Stratégie", "Management des équipes", "Marketing", "Gestion de projets"]
  },
  informatique: {
    name: "Informatique",
    themes: ["Transformation numérique", "Intelligence artificielle", "Développement informatique", "Cybersécurité", "Innovation technologique", "Entrepreneuriat numérique"]
  },
  droit: {
    name: "Droit",
    themes: ["Droit des affaires", "Droit du travail", "Gouvernance", "Réglementation", "Entreprise et responsabilité juridique", "Actualité juridique"]
  },
  environnement: {
    name: "Environnement",
    themes: ["Développement durable", "Économie circulaire", "Gestion des déchets", "Recyclage", "Agriculture durable", "Biodiversité", "Protection des ressources naturelles", "Innovation environnementale"]
  }
};

// Les cinq piliers de la ligne éditoriale (section 7).
window.AFRAM_PILIERS = [
  { name: "Savoirs et expertise", text: "Valoriser les connaissances, les enseignants, les experts et les compétences académiques." },
  { name: "Entrepreneuriat et innovation", text: "Faire émerger les idées, présenter les initiatives et encourager la création d'activités." },
  { name: "Employabilité et monde du travail", text: "Préparer les étudiants aux exigences des entreprises et aux réalités du marché de l'emploi." },
  { name: "Société et développement", text: "Aborder les enjeux économiques, sociaux, technologiques et environnementaux du Gabon." },
  { name: "Vie institutionnelle et campus", text: "Présenter les activités, les événements, les formations et les réussites de l'École AFRAM." }
];

/*
 * Les émissions (section 8, plus les quatre rendez-vous du mois pilote).
 *   espace   : l'entité qui la diffuse (clé de AFRAM_ESPACES)
 *   domaines : clés de AFRAM_DOMAINES ; vide = tous les domaines
 *   pilier   : numéro du pilier éditorial (1 à 5)
 *   pilote   : true pour les rendez-vous du mois pilote
 */
window.AFRAM_EMISSIONS = {
  // ---------- Mois pilote ----------
  agenda: {
    name: "L'agenda AFRAM",
    espace: "campus", kind: "Vidéo", pilier: 5, domaines: [], pilote: true,
    concept: "Chaque lundi, une vidéo de 2 minutes annonce les événements, les échéances et les contacts utiles."
  },
  question: {
    name: "Une question, un métier",
    espace: "career", kind: "Radio", pilier: 3, domaines: [], pilote: true,
    concept: "Chaque mercredi, un entretien radio de 10 minutes part d'une question posée par les étudiants."
  },
  projets: {
    name: "Projets en images",
    espace: "lab", kind: "Reportage", pilier: 2, domaines: [], pilote: true,
    concept: "Les vendredis des semaines 2 et 4, un reportage de 5 minutes suit un projet étudiant, de l'idée à la démonstration."
  },
  tableronde: {
    name: "La table ronde AFRAM",
    espace: "talks", kind: "Vidéo + podcast", pilier: 4, domaines: ["environnement", "informatique"], pilote: true,
    concept: "En semaine 4, un échange filmé de 20 minutes réunit deux invités autour du réemploi informatique, aussi publié en podcast."
  },

  // ---------- Student Lab ----------
  startup: {
    name: "AFRAM STARTUP",
    espace: "lab", kind: "Émission", pilier: 2, domaines: [],
    concept: "Les idées entrepreneuriales des étudiants. Chaque épisode présente un étudiant ou un groupe d'étudiants qui expose une idée d'entreprise ou un projet entrepreneurial.",
    deroulement: [
      "Présentation du porteur de projet.",
      "Présentation du problème identifié.",
      "Explication de la solution proposée.",
      "Présentation du modèle économique envisagé.",
      "Questions d'un panel d'experts.",
      "Recommandations et pistes d'amélioration."
    ],
    objectif: "Encourager l'esprit entrepreneurial et apprendre aux étudiants à défendre leurs idées."
  },
  greeninnovation: {
    name: "AFRAM GREEN INNOVATION",
    espace: "lab", kind: "Émission", pilier: 2, domaines: ["environnement"],
    concept: "Les solutions étudiantes aux défis environnementaux : les étudiants présentent des initiatives répondant aux enjeux environnementaux du Gabon.",
    themes: ["Gestion des déchets", "Recyclage", "Agriculture durable", "Économie circulaire", "Protection de la biodiversité", "Énergies renouvelables", "Assainissement", "Villes propres"],
    objectif: "Faire de l'environnement un terrain d'expérimentation et d'innovation."
  },
  pitch: {
    name: "AFRAM PROJECT PITCH",
    espace: "lab", kind: "Émission", pilier: 2, domaines: [],
    concept: "Un étudiant ou une équipe présente un projet devant un jury d'enseignants, de professionnels et d'entrepreneurs.",
    criteres: ["La pertinence du projet", "La faisabilité", "L'originalité", "Le potentiel économique ou social", "La qualité de la présentation"],
    objectif: "Développer les compétences de présentation, d'argumentation et de gestion de projet."
  },

  // ---------- Career ----------
  career: {
    name: "AFRAM CAREER",
    espace: "career", kind: "Émission", pilier: 3, domaines: [],
    concept: "Préparer les étudiants à la vie active : les réalités du recrutement et les compétences attendues dans les entreprises."
  },
  jobready: {
    name: "JOB READY",
    espace: "career", kind: "Émission", pilier: 3, domaines: [],
    concept: "Les clés pour réussir son entrée dans le monde professionnel.",
    themes: ["Construire un CV", "Rédiger une lettre de motivation", "Préparer un entretien", "Réussir sa recherche de stage", "Développer son réseau professionnel", "Adopter une posture professionnelle"]
  },
  inside: {
    name: "INSIDE THE COMPANY",
    espace: "career", kind: "Émission", pilier: 3, domaines: [],
    concept: "Découvrir les entreprises de l'intérieur : des professionnels présentent leur entreprise, leurs activités, leurs métiers et leurs besoins en compétences."
  },
  recruiter: {
    name: "THE RECRUITER",
    espace: "career", kind: "Émission", pilier: 3, domaines: [],
    concept: "Comprendre les attentes des recruteurs : des responsables des ressources humaines expliquent les critères de sélection, les erreurs fréquentes des candidats et les compétences recherchées."
  },

  // ---------- Talks ----------
  ceo: {
    name: "MEET THE CEO",
    espace: "talks", kind: "Rencontre", pilier: 1, domaines: ["management"],
    concept: "Des dirigeants et entrepreneurs partagent leur parcours, leurs décisions stratégiques, leurs difficultés et leur vision du marché gabonais."
  },
  debate: {
    name: "THE AFRAM DEBATE",
    espace: "talks", kind: "Débat", pilier: 4, domaines: [],
    concept: "Un espace de confrontation d'idées autour des grandes questions économiques, sociales, technologiques et environnementales."
  },
  masterclass: {
    name: "AFRAM MASTERCLASS",
    espace: "talks", kind: "Session pédagogique", pilier: 1, domaines: [],
    concept: "Des sessions pédagogiques courtes animées par des enseignants et des professionnels."
  },

  // ---------- Magazines des domaines ----------
  leadership: {
    name: "AFRAM LEADERSHIP",
    espace: "tv", kind: "Émission", pilier: 1, domaines: ["management"],
    concept: "Le management, le leadership, la stratégie et la gestion des organisations."
  },
  technology: {
    name: "AFRAM TECHNOLOGY",
    espace: "tv", kind: "Magazine", pilier: 1, domaines: ["informatique"],
    concept: "Les nouvelles technologies, le numérique, l'intelligence artificielle et les innovations informatiques."
  },
  lawreview: {
    name: "AFRAM LAW REVIEW",
    espace: "radio", kind: "Émission", pilier: 1, domaines: ["droit"],
    concept: "La vulgarisation juridique : le droit, la réglementation et la gouvernance."
  },
  green: {
    name: "AFRAM GREEN",
    espace: "tv", kind: "Magazine", pilier: 4, domaines: ["environnement"],
    concept: "L'environnement, la durabilité et les initiatives écologiques."
  },

  // ---------- Société ----------
  gabontomorrow: {
    name: "GABON TOMORROW",
    espace: "tv", kind: "Émission", pilier: 4, domaines: [],
    concept: "L'avenir du Gabon, ses opportunités, ses défis et les solutions proposées par la jeunesse et les professionnels."
  },
  youthvoices: {
    name: "YOUTH VOICES",
    espace: "radio", kind: "Émission", pilier: 4, domaines: [],
    concept: "La parole aux étudiants et aux jeunes sur les sujets qui les concernent."
  },
  research: {
    name: "AFRAM RESEARCH",
    espace: "insights", kind: "Rubrique", pilier: 1, domaines: [],
    concept: "La valorisation des travaux académiques, des recherches et des études."
  },
  campusmag: {
    name: "AFRAM CAMPUS",
    espace: "campus", kind: "Magazine", pilier: 5, domaines: [],
    concept: "La vie de l'école, les événements, les étudiants et les initiatives du campus."
  }
};

/*
 * Articles d'AFRAM INSIGHTS. Exemple :
 * {
 *   id: "economie-circulaire-gabon",
 *   title: "…", date: "2027-02-01", author: "…",
 *   domaine: "environnement", emission: "research",
 *   summary: "Deux ou trois phrases.",
 *   url: "https://… (article complet, PDF ou page)"
 * }
 */
window.AFRAM_ARTICLES = [];

/*
 * Événements. Exemple :
 * {
 *   id: "journee-portes-ouvertes",
 *   title: "…", date: "2027-03-15", time: "10:00", place: "Campus AFRAM, Libreville",
 *   description: "…",
 *   live: true   // retransmis dans le direct d'AFRAM TV (programmes.js, live.url)
 * }
 */
window.AFRAM_EVENEMENTS = [];

/*
 * Projets retenus par le Student Lab. Exemple :
 * {
 *   id: "collecte-dechets",
 *   title: "…", team: "…", formation: "…", domaine: "environnement",
 *   summary: "…", etape: "Pitch audiovisuel", episode: "id d'un épisode (facultatif)"
 * }
 */
window.AFRAM_PROJETS = [];

/*
 * Grilles hebdomadaires d'AFRAM TV et d'AFRAM RADIO. Elles servent aussi à
 * afficher « Programme suivant » dans les lecteurs. Exemple :
 * { canal: "tv", jour: "lundi", debut: "18:00", fin: "18:30",
 *   emission: "leadership", animateur: "…", rediffusion: false }
 */
window.AFRAM_GRILLE = [];

/*
 * Équipe et partenaires (page À propos). Exemples :
 * { nom: "…", role: "Directeur de publication", photo: "assets/equipe/…jpg" }
 * { nom: "…", type: "Entreprise partenaire", url: "https://…", logo: "assets/partenaires/…png" }
 * N'ajoutez que des personnes et des partenaires qui ont donné leur accord.
 */
window.AFRAM_EQUIPE = [];
window.AFRAM_PARTENAIRES = [];

// Formats proposés aux annonceurs (page Publicité).
window.AFRAM_PUB_FORMATS = [
  { name: "Parrainage d'émission", text: "Votre organisation présente une émission : mention en ouverture et en clôture, sur la fiche de l'émission et dans les podcasts." },
  { name: "Pré-roll vidéo", text: "Un message court avant les replays d'AFRAM TV, signalé comme publicité." },
  { name: "Spots radio", text: "Des messages diffusés entre les émissions d'AFRAM RADIO et dans les podcasts." },
  { name: "Bannières", text: "Des espaces sur le site, à l'accueil et sur les pages des émissions." },
  { name: "Publireportage identifié", text: "Un reportage consacré à votre organisation, clairement présenté comme un contenu sponsorisé." },
  { name: "Événement sponsorisé", text: "La couverture et, selon les moyens techniques, la retransmission d'un événement que vous soutenez." }
];

// Questions fréquentes.
window.AFRAM_FAQ = [
  { q: "Comment regarder une émission ?", a: "Ouvrez AFRAM TV, choisissez un épisode dans la liste et lancez la lecture. Les replays restent disponibles dans la page Médias." },
  { q: "Les vidéos sont-elles sous-titrées ?", a: "Oui, les vidéos publiées sont accompagnées de sous-titres en français. Activez-les avec le bouton des sous-titres du lecteur." },
  { q: "Puis-je écouter la radio en naviguant sur le site ?", a: "Oui. Le lecteur en bas de l'écran continue de jouer quand vous changez de page." },
  { q: "Ma connexion est lente. Que faire ?", a: "Ouvrez les Préférences et activez l'économie de données : les vidéos se lancent en basse qualité et rien n'est chargé avant que vous appuyiez sur lecture." },
  { q: "Comment proposer un projet au Student Lab ?", a: "Remplissez le formulaire de la page Student Lab. Un comité examine les propositions ; les projets retenus sont préparés puis présentés sur le plateau." },
  { q: "Comment proposer un sujet ou un invité ?", a: "Écrivez-nous depuis la page Contact, en choisissant l'objet « Proposer un sujet ou un invité »." },
  { q: "Peut-on installer AFRAM MEDIA sur son téléphone ?", a: "Oui. Dans le navigateur de votre téléphone, choisissez « Ajouter à l'écran d'accueil » ou « Installer l'application »." },
  { q: "Que faites-vous de mes données ?", a: "Le site ne dépose pas de cookies et ne collecte que ce que vous envoyez dans un formulaire. Tout est expliqué dans la politique de confidentialité." }
];
