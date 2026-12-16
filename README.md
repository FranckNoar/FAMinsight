# AFRAM MEDIA — École AFRAM

La plateforme du centre de médias et de communication académique de l'École AFRAM (Libreville, Gabon), d'après le dossier « Projet de création d'AFRAM MEDIA » (Ultimate Factory, décembre 2026).

*The knowledge. The ideas. The future.*

## Ce que contient le site

| Section          | Contenu                                                                                              |
|------------------|------------------------------------------------------------------------------------------------------|
| **Accueil**      | Contenus à la une, accès à TV et Radio, les sept espaces, les quatre domaines, appel au Student Lab, bandeau du direct. |
| **AFRAM TV**     | Lecteur vidéo (MP4, WebM, flux HLS `.m3u8`), sous-titres, direct.                                     |
| **AFRAM RADIO**  | Lecteur audio, podcasts, chapitres cliquables.                                                        |
| **Talks**        | MEET THE CEO, THE AFRAM DEBATE, AFRAM MASTERCLASS, la table ronde, et leurs sessions.                 |
| **Insights**     | Articles, analyses et décryptages, filtrés par domaine.                                               |
| **Student Lab**  | Les six étapes, les émissions du Lab, les projets retenus et le **formulaire de soumission**.         |
| **Programmes**   | Les 22 émissions, filtrables par espace et par domaine, une fiche par émission, la grille du mois pilote. |
| **Événements**   | Agenda à venir et passé, retransmissions en direct.                                                   |
| **À propos**     | Vision, mission, positionnement, piliers éditoriaux, studio, circuit de publication, **formulaire de contact**. |
| **Recherche**    | Dans les émissions, épisodes, articles, événements, projets, espaces et domaines.                      |

Le site est adapté aux téléphones et chaque page a sa propre adresse, que l'on peut partager (`#programmes/startup`, `#radio/s1-question`, `#programmes/domaine/droit`…).

C'est un site statique en HTML, CSS et JavaScript, sans compilation ni serveur applicatif. Il ne charge que ses propres fichiers.

## Voir le site

```sh
python3 -m http.server 8000
```

puis ouvrir http://localhost:8000. (Ouvrir `index.html` directement depuis le disque bloque les sous-titres.)

Pour le mettre en ligne, copier le dossier sur n'importe quel hébergement de fichiers statiques : serveur de l'école, GitHub Pages, Netlify, etc.

## Où modifier quoi

| Fichier           | Contenu                                                                                          |
|-------------------|--------------------------------------------------------------------------------------------------|
| `programmes.js`   | Les **réglages** (date du mois pilote, direct, formulaires, réseaux sociaux) et les **épisodes**. |
| `catalogue.js`    | Les **espaces**, **domaines**, **piliers**, **émissions**, et les listes **articles**, **événements**, **projets retenus**. |
| `media/`          | Les vidéos, sons, sous-titres et images publiés.                                                 |

Chaque liste de `catalogue.js` commence par un exemple en commentaire, à recopier.

### Publier un épisode

Un épisode sans fichier apparaît « À venir » et ne peut pas être lu.

1. Déposer le fichier dans `media/` (ou sur l'hébergement vidéo de l'école).
2. Dans `programmes.js`, renseigner son adresse :

   | Champ       | Pour                      | Formats                         |
   |-------------|---------------------------|---------------------------------|
   | `video`     | AFRAM TV                  | MP4, WebM, ou flux HLS `.m3u8`  |
   | `subtitles` | sous-titres de la vidéo   | WebVTT `.vtt`                   |
   | `poster`    | image avant lecture       | JPG, PNG (facultatif)           |
   | `audio`     | AFRAM RADIO et podcast    | MP3, M4A, OGG                   |

3. Pour un nouvel épisode hors du mois pilote, ajouter une entrée avec une **date** :

   ```js
   { id: "ceo-01", emission: "ceo", date: "2027-02-10", minutes: 30,
     title: "Rencontre avec…", guest: "…", description: "…",
     domaine: "management", video: "media/ceo-01.mp4" },
   ```

   `emission` est la clé d'une émission de `catalogue.js` (`ceo`, `startup`, `jobready`…). L'épisode apparaît alors dans AFRAM TV ou RADIO, sur la fiche de l'émission, dans son espace (Talks, Student Lab…) et à la une.

La publication suit le circuit prévu : fiche sources, accord des invités, vérification par l'enseignant, validation par le référent de l'école.

**Sous-titres.** Si les sous-titres sont sur un autre serveur que le site, ce serveur doit autoriser l'accès (en-tête `Access-Control-Allow-Origin`), pour le `.vtt` **et** pour la vidéo. Le plus simple : tout mettre dans `media/`.

**Chapitres.** Pour un entretien radio, `chapters` donne le début de chaque partie, en secondes. Le serveur qui héberge l'audio doit accepter les requêtes partielles (c'est le cas des serveurs web courants).

### Ajouter une émission

Dans `AFRAM_EMISSIONS` de `catalogue.js`, ajouter une entrée : nom, `espace` (tv, radio, talks, insights, lab, campus, career), `kind`, `pilier` (1 à 5), `domaines`, `concept`, et au besoin `objectif`, `deroulement`, `themes` ou `criteres`. La fiche et les filtres se créent seuls.

L'espace de chaque émission du dossier est une proposition : le dossier ne le précise pas toujours (par exemple AFRAM LAW REVIEW et YOUTH VOICES sont rangées dans AFRAM RADIO). Il suffit de changer `espace` pour les déplacer.

## Réglages (`programmes.js`, `AFRAM_CONFIG`)

- **`pilotStart`** : premier lundi du mois pilote (`"2027-01-04"`). Les dates de diffusion s'affichent alors.
- **`live.url`** : flux HLS `.m3u8` du direct (scénario B). Un bandeau « En direct » apparaît sur l'accueil, l'agenda et en tête d'AFRAM TV. Vide = pas de direct.
- **`lab`** et **`contact`** : où envoyer les formulaires.
  - `endpoint` : une adresse **https** qui reçoit le formulaire en JSON (POST) : service de formulaires ou serveur de l'école. Le visiteur voit « Merci, votre message a bien été envoyé ».
  - `email` : à défaut, le formulaire ouvre la messagerie du visiteur avec le message prérempli, qu'il n'a plus qu'à envoyer.
  - Sans l'un ni l'autre, le formulaire est affiché mais **fermé**, avec un message.
- **`questionsEmail`** : adresse qui reçoit les questions du public pour les invités. Un bouton « Poser une question » apparaît sur les épisodes.
- **`social`** : adresses des pages Facebook, Instagram, YouTube, LinkedIn, TikTok, affichées en pied de page.

## Ce qui demandera un serveur

Le dossier prévoit aussi un **espace d'administration**, la **gestion des utilisateurs autorisés** et des **statistiques de consultation**. Un site statique ne peut pas les assurer seul. Deux voies :

- garder ce site et ajouter les briques extérieures : un service de formulaires pour `endpoint`, un outil de mesure d'audience, et la publication des fichiers par l'équipe (dépôt Git ou dossier partagé) ;
- ou brancher le site sur un CMS ou une application avec base de données, quand le volume de contenus le justifiera.

## Raccourcis des lecteurs

| Touche | Action                          |
|--------|---------------------------------|
| Espace | lecture / pause                 |
| ↑ / ↓  | épisode précédent / suivant     |
| M      | couper le son                   |
| F      | plein écran (AFRAM TV)          |

## Fichiers

```
index.html       le site
styles.css       la mise en forme (charte AFRAM MEDIA)
app.js           lecteurs, pages, filtres, recherche, formulaires
catalogue.js     espaces, domaines, émissions, articles, événements, projets
programmes.js    réglages et épisodes
assets/          le logo de l'école
media/           les fichiers publiés
vendor/          hls.js, pour les flux .m3u8 (licence Apache-2.0)
```
