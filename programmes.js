/*
 * Réglages et épisodes d'AFRAM MEDIA. Les émissions, espaces, articles et
 * événements sont dans catalogue.js.
 *
 * Mois pilote : onze émissions enregistrées sur quatre semaines.
 *
 * Pour publier un épisode, déposez le fichier dans le dossier media/ (ou
 * sur l'hébergement de l'école) et renseignez son adresse :
 *   video     : vidéo MP4/WebM ou flux HLS (.m3u8) pour AFRAM TV
 *   subtitles : sous-titres WebVTT (.vtt) de la vidéo
 *   audio     : fichier MP3/M4A/OGG pour AFRAM RADIO et le podcast
 *   poster    : image d'aperçu de la vidéo (facultatif)
 * Un épisode sans fichier apparaît « À venir » et ne peut pas être lu.
 *
 * Un épisode hors du mois pilote prend une date au lieu de week/day :
 *   { id: "ceo-01", emission: "ceo", date: "2027-02-10", minutes: 30,
 *     title: "…", guest: "…", description: "…", video: "media/ceo-01.mp4" }
 *
 * Une vidéo hébergée sur YouTube prend « youtube » (lien ou identifiant)
 * au lieu de « video ». Indiquez la chaîne d'origine dans « source ».
 */
window.AFRAM_CONFIG = {
  // Date du premier lundi du mois pilote (AAAA-MM-JJ), ou null tant qu'elle
  // n'est pas fixée. Les dates de diffusion sont calculées à partir d'elle.
  pilotStart: null,

  // Flux du direct (HLS .m3u8), scénario B « Studio avec capacité de direct ».
  // Laisser vide tant qu'aucun direct n'est programmé.
  // backupUrl : flux secondaire de secours, utilisé si le principal coupe.
  live: {
    url: "",
    backupUrl: "",
    title: "AFRAM TV en direct",
    description: ""
  },

  // Direct d'AFRAM RADIO (Icecast, AzuraCast…) : adresse du flux MP3/AAC.
  // statusUrl : adresse publique de l'état du flux, pour afficher le titre
  //   diffusé, l'animateur, le programme suivant et l'historique. Formats
  //   reconnus : API « nowplaying » d'AzuraCast, ou status-json.xsl d'Icecast.
  radio: {
    url: "",
    backupUrl: "",
    statusUrl: "",
    name: "AFRAM RADIO"
  },

  // Formulaires (Student Lab, contact, questions aux invités).
  // endpoint : adresse https qui reçoit le formulaire en JSON (POST), par
  //   exemple un service de formulaires ou le serveur de l'école.
  // email    : à défaut, le formulaire ouvre la messagerie du visiteur avec
  //   le message prérempli, adressé à cette adresse.
  // Sans l'un ni l'autre, le formulaire est affiché mais fermé.
  lab: { endpoint: "", email: "" },
  contact: { endpoint: "", email: "" },

  // Adresse qui reçoit les questions du public pour les invités des émissions.
  // Laisser vide pour masquer le bouton « Poser une question ».
  questionsEmail: "",

  // Informations légales et coordonnées (pages Mentions légales, Contact,
  // Confidentialité). À compléter et faire valider avant la mise en ligne.
  site: {
    url: "",                        // adresse définitive, ex. https://media.afram.ga
    editeur: "École AFRAM",
    adresse: "Libreville, Gabon",
    telephone: "",
    email: "",
    directeurPublication: "",
    hebergeur: "",                  // nom et adresse de l'hébergeur
    conservationMois: 12            // durée de conservation des messages reçus
  },

  // Réseaux sociaux : adresses complètes des pages, affichées en pied de page.
  social: {
    facebook: "",
    instagram: "",
    youtube: "",
    linkedin: "",
    tiktok: ""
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
  },

  // Vidéos sur l'École AFRAM publiées sur YouTube par d'autres chaînes.
  { id: "yt-art-oratoire", emission: "campusmag", youtube: "cwJNY1e_LEE",
    title: "Finale du concours d'art oratoire du Bureau des étudiants",
    source: "Télévision Régionale",
    description: "La finale du concours d'art oratoire organisé par le Bureau des étudiants d'AFRAM." },
  { id: "yt-filieres", emission: "campusmag", youtube: "wrl1dCj07FY",
    title: "Synthia Mayidja présente les filières d'AFRAM",
    guest: "Synthia Mayidja",
    source: "Urban FM 104.5",
    description: "Sur Urban FM, Synthia Mayidja parle des filières de formation de l'École AFRAM." },
  { id: "yt-wila", emission: "campusmag", youtube: "35bhzqAeTZA",
    title: "Reportage : WILA Gabon à AFRAM",
    source: "PERALPH FILMS",
    description: "Reportage sur la venue de WILA Gabon à l'École AFRAM." },
  { id: "yt-open-house", emission: "campusmag", youtube: "nnYKGw3kR5g",
    title: "Open House AFRAM",
    source: "UBA Gabon",
    description: "Les portes ouvertes de l'École AFRAM." },
  { id: "yt-presentation", emission: "campusmag", youtube: "O44u0LVvFb4",
    title: "Académie Franco-Américaine de Management (AFRAM)",
    source: "FITZGERALD John",
    description: "Présentation de l'Académie Franco-Américaine de Management." }
];
