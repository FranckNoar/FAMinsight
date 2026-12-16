/*
 * Programmation de la Web TV et de la web radio de l'École AFRAM.
 *
 * Mois pilote : onze émissions enregistrées sur quatre semaines.
 *
 * Pour publier une émission, déposez le fichier dans le dossier media/ (ou
 * sur l'hébergement de l'école) et renseignez son adresse :
 *   video     : vidéo MP4/WebM ou flux HLS (.m3u8) pour la Web TV
 *   subtitles : sous-titres WebVTT (.vtt) de la vidéo
 *   audio     : fichier MP3/M4A/OGG pour la web radio et le podcast
 *   poster    : image d'aperçu de la vidéo (facultatif)
 * Une émission sans fichier apparaît « À venir » et ne peut pas être lue.
 */
window.AFRAM_CONFIG = {
  // Date du premier lundi du mois pilote (AAAA-MM-JJ), ou null tant qu'elle
  // n'est pas fixée. Les dates de diffusion sont calculées à partir d'elle.
  pilotStart: null,

  // Flux du direct (HLS .m3u8) pour l'option B « Studio avec direct ».
  // Laisser vide tant qu'aucun direct n'est programmé.
  live: {
    url: "",
    title: "Direct AFRAM",
    description: ""
  },

  // Adresse de l'école qui reçoit les questions du public pour les invités.
  // Laisser vide pour masquer le bouton « Poser une question ».
  questionsEmail: ""
};

window.AFRAM_EMISSIONS = {
  agenda: {
    name: "L'agenda AFRAM",
    kind: "Vidéo",
    summary: "Chaque lundi, une vidéo de 2 minutes annonce les événements, les échéances et les contacts utiles."
  },
  question: {
    name: "Une question, un métier",
    kind: "Radio",
    summary: "Chaque mercredi, un entretien radio de 10 minutes part d'une question posée par les étudiants."
  },
  projets: {
    name: "Projets en images",
    kind: "Reportage",
    summary: "Les vendredis des semaines 2 et 4, un reportage de 5 minutes suit un projet étudiant, de l'idée à la démonstration."
  },
  tableronde: {
    name: "La table ronde AFRAM",
    kind: "Vidéo + podcast",
    summary: "En semaine 4, un échange filmé de 20 minutes réunit deux invités autour du réemploi informatique, aussi publié en podcast."
  }
};

window.AFRAM_EPISODES = [
  // ---------- Semaine 1 ----------
  {
    id: "s1-agenda",
    emission: "agenda",
    week: 1, day: "lundi", minutes: 2,
    title: "L'agenda de la semaine 1",
    description: "Les événements, les échéances et les contacts utiles de la semaine.",
    video: "", subtitles: "", poster: ""
  },
  {
    id: "s1-question",
    emission: "question",
    week: 1, day: "mercredi", minutes: 10,
    theme: "Management",
    title: "Réparer ou remplacer un ordinateur ?",
    guest: "Un chef de projet",
    question: "Comment décider entre réparer un ordinateur et le remplacer ?",
    description: "Un ordinateur devenu lent : l'invité explique ce qu'il examine en premier, compare le coût, le délai et les usages, puis raconte une décision prise dans son organisation.",
    audio: "",
    chapters: [
      { at: 0, title: "Le cas d'un ordinateur devenu lent : que regarder en premier ?" },
      { at: 60, title: "Réparer ou remplacer : coût, délai et usages attendus" },
      { at: 240, title: "Une décision prise dans l'organisation de l'invité, et son résultat" },
      { at: 420, title: "Question étudiante : l'appareil doit être disponible dès demain" },
      { at: 540, title: "Les critères de décision, et vos questions pour la semaine suivante" }
    ]
  },

  // ---------- Semaine 2 ----------
  {
    id: "s2-agenda",
    emission: "agenda",
    week: 2, day: "lundi", minutes: 2,
    title: "L'agenda de la semaine 2",
    description: "Les événements, les échéances et les contacts utiles de la semaine.",
    video: "", subtitles: "", poster: ""
  },
  {
    id: "s2-question",
    emission: "question",
    week: 2, day: "mercredi", minutes: 10,
    theme: "Informatique",
    title: "Cet ordinateur peut-il encore servir ?",
    guest: "Un technicien",
    question: "Comment évaluer si un ordinateur peut encore servir à un étudiant ?",
    description: "Un technicien décrit ses gestes et ses choix pendant le diagnostic, pour que l'auditeur puisse suivre sans écran.",
    audio: ""
  },
  {
    id: "s2-projets",
    emission: "projets",
    week: 2, day: "vendredi", minutes: 5,
    title: "Projets en images : le diagnostic du matériel",
    description: "Un projet étudiant suivi de l'idée à la démonstration : le diagnostic des ordinateurs remplacés par l'école.",
    video: "", subtitles: "", poster: ""
  },

  // ---------- Semaine 3 ----------
  {
    id: "s3-agenda",
    emission: "agenda",
    week: 3, day: "lundi", minutes: 2,
    title: "L'agenda de la semaine 3",
    description: "Les événements, les échéances et les contacts utiles de la semaine.",
    video: "", subtitles: "", poster: ""
  },
  {
    id: "s3-question",
    emission: "question",
    week: 3, day: "mercredi", minutes: 10,
    theme: "Droit",
    title: "Céder un appareil : quelle confidentialité ?",
    guest: "Un juriste",
    question: "Quelles questions de confidentialité faut-il examiner avant de céder un appareil ?",
    description: "Données personnelles, effacement, responsabilités : ce qu'il faut vérifier avant qu'un ordinateur change de mains.",
    audio: ""
  },

  // ---------- Semaine 4 ----------
  {
    id: "s4-agenda",
    emission: "agenda",
    week: 4, day: "lundi", minutes: 2,
    title: "L'agenda de la semaine 4",
    description: "Les événements, les échéances et les contacts utiles de la semaine.",
    video: "", subtitles: "", poster: ""
  },
  {
    id: "s4-question",
    emission: "question",
    week: 4, day: "mercredi", minutes: 10,
    theme: "Environnement",
    title: "Où vont les composants qu'on ne peut pas réutiliser ?",
    guest: "Un acteur du recyclage",
    question: "Où vont les composants qui ne peuvent plus être réutilisés ?",
    description: "Le devenir des déchets électroniques, de la collecte au traitement des composants.",
    audio: ""
  },
  {
    id: "s4-projets",
    emission: "projets",
    week: 4, day: "vendredi", minutes: 5,
    title: "Projets en images : de l'idée à la démonstration",
    description: "Le deuxième reportage suit un projet étudiant jusqu'à sa démonstration.",
    video: "", subtitles: "", poster: ""
  },
  {
    id: "s4-tableronde",
    emission: "tableronde",
    week: 4, day: "vendredi", minutes: 20,
    title: "Table ronde : le réemploi informatique",
    guest: "Deux invités",
    description: "Deux invités échangent autour du réemploi informatique : réparation, coût, confidentialité et recyclage.",
    video: "", subtitles: "", poster: "",
    audio: ""
  }
];
