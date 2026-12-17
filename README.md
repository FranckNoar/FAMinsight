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
| **Médias**       | Toutes les archives (vidéos, podcasts, interviews…), filtrables par type, émission, domaine, disponibilité. |
| **Contact**      | Coordonnées et formulaire de contact (avec objet : question, partenariat, publicité, presse, données). |
| **Publicité**    | Formats proposés aux annonceurs et demande de contact.                                                |
| **Pages légales**| Mentions légales, confidentialité, cookies, conditions d'utilisation, FAQ.                            |
| **Recherche**    | Dans les émissions, épisodes, articles, événements, projets, espaces et domaines.                      |

Partout sur le site : **mini-lecteur radio persistant** en bas de l'écran (la radio continue pendant la navigation), fil d'Ariane, bouton « Haut de page », **Préférences** (thème clair/sombre/automatique, économie de données, animations réduites), page 404, installation sur téléphone (PWA).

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

Chaque liste de `catalogue.js` commence par un exemple en commentaire, à recopier. On y trouve aussi `AFRAM_GRILLE` (grilles hebdomadaires TV et radio, qui alimentent « En ce moment » et « Programme suivant »), `AFRAM_EQUIPE`, `AFRAM_PARTENAIRES`, `AFRAM_PUB_FORMATS` et `AFRAM_FAQ`.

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
   | `youtube`   | vidéo hébergée sur YouTube (au lieu de `video`) | lien ou identifiant YouTube ; ajouter `source` (chaîne d'origine) |

3. Pour un nouvel épisode hors du mois pilote, ajouter une entrée avec une **date** :

   ```js
   { id: "ceo-01", emission: "ceo", date: "2027-02-10", minutes: 30,
     title: "Rencontre avec…", guest: "…", description: "…",
     domaine: "management", video: "media/ceo-01.mp4" },
   ```

   `emission` est la clé d'une émission de `catalogue.js` (`ceo`, `startup`, `jobready`…). L'épisode apparaît alors dans AFRAM TV ou RADIO, sur la fiche de l'émission, dans son espace (Talks, Student Lab…) et à la une.

La publication suit le circuit prévu : fiche sources, accord des invités, vérification par l'enseignant, validation par le référent de l'école.

**Habillage.** Chaque vidéo s'ouvre sur le générique animé AFRAM MEDIA (titre de l'épisode compris) et se termine sur un carton « À suivre » qui enchaîne l'épisode suivant après 8 secondes. Le générique se passe d'un clic et se raccourcit si le visiteur a choisi « animations réduites ».

**Vidéos YouTube.** Elles sont présentées avec une couverture et des commandes aux couleurs d'AFRAM MEDIA. Rien n'est chargé depuis YouTube avant que le visiteur lance la vidéo (mode « confidentialité renforcée »). YouTube peut encore afficher brièvement son propre logo dans l'image : seul un fichier hébergé par l'école (MP4 ou flux HLS) l'évite complètement. Pour une vidéo publiée par une autre chaîne, l'intégrer est permis par YouTube, mais mieux vaut prévenir son auteur, et la créditer avec `source`.

**Sous-titres.** Si les sous-titres sont sur un autre serveur que le site, ce serveur doit autoriser l'accès (en-tête `Access-Control-Allow-Origin`), pour le `.vtt` **et** pour la vidéo. Le plus simple : tout mettre dans `media/`.

**Chapitres.** Pour un entretien radio, `chapters` donne le début de chaque partie, en secondes. Le serveur qui héberge l'audio doit accepter les requêtes partielles (c'est le cas des serveurs web courants).

### Ajouter une émission

Dans `AFRAM_EMISSIONS` de `catalogue.js`, ajouter une entrée : nom, `espace` (tv, radio, talks, insights, lab, campus, career), `kind`, `pilier` (1 à 5), `domaines`, `concept`, et au besoin `objectif`, `deroulement`, `themes` ou `criteres`. La fiche et les filtres se créent seuls.

L'espace de chaque émission du dossier est une proposition : le dossier ne le précise pas toujours (par exemple AFRAM LAW REVIEW et YOUTH VOICES sont rangées dans AFRAM RADIO). Il suffit de changer `espace` pour les déplacer.

## Réglages (`programmes.js`, `AFRAM_CONFIG`)

- **`pilotStart`** : premier lundi du mois pilote (`"2027-01-04"`). Les dates de diffusion s'affichent alors.
- **`live.url`** : flux HLS `.m3u8` du direct (scénario B). Un bandeau « En direct » apparaît sur l'accueil, l'agenda et en tête d'AFRAM TV. Vide = pas de direct. **`live.backupUrl`** : flux de secours, essayé automatiquement si le principal coupe (reconnexion à 2, 4, 8… 30 s).
- **`radio.url`** / **`radio.backupUrl`** : direct d'AFRAM RADIO (Icecast, AzuraCast…). **`radio.statusUrl`** : état public du flux (API « nowplaying » d'AzuraCast ou `status-json.xsl` d'Icecast) pour afficher le titre diffusé, l'animateur et l'historique.
- **`site`** : adresse définitive, éditeur, contacts, directeur de publication, hébergeur, durée de conservation. Ces champs remplissent les pages légales ; un champ vide y apparaît « à compléter ». Une fois les textes relus par le service juridique, ajouter `textesValides: true` pour retirer la mention « Projet de texte ».
- **`lab`** et **`contact`** : où envoyer les formulaires.
  - `endpoint` : une adresse **https** qui reçoit le formulaire en JSON (POST) : service de formulaires ou serveur de l'école. Le visiteur voit « Merci, votre message a bien été envoyé ».
  - `email` : à défaut, le formulaire ouvre la messagerie du visiteur avec le message prérempli, qu'il n'a plus qu'à envoyer.
  - Sans l'un ni l'autre, le formulaire est affiché mais **fermé**, avec un message.
- **`questionsEmail`** : adresse qui reçoit les questions du public pour les invités. Un bouton « Poser une question » apparaît sur les épisodes.
- **`social`** : adresses des pages Facebook, Instagram, YouTube, LinkedIn, TikTok, affichées en pied de page.

## Mise en ligne

- `_headers` (Netlify, Cloudflare Pages), `deploy/nginx.conf` et `deploy/apache.htaccess` : HTTPS obligatoire, en-têtes de sécurité (HSTS, CSP, etc.), compression, cache, page 404 et page de maintenance (`maintenance.html`).
- `sw.js` : à chaque mise en ligne, changer `VERSION` pour renouveler le cache des visiteurs.
- `CONFORMITE-FDES.md` : état du site au regard du cahier des charges FAMInsight (FDES) et architecture recommandée.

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
| C      | mode cinéma (AFRAM TV)          |

## Fichiers

```
index.html       le site
styles.css       la mise en forme (charte AFRAM MEDIA)
app.js           lecteurs, pages, filtres, recherche, formulaires
catalogue.js     espaces, domaines, émissions, articles, événements, projets
programmes.js    réglages et épisodes
assets/          logo, icônes, image de partage
manifest.webmanifest, sw.js   installation et hors-ligne (PWA)
404.html, maintenance.html    pages d'erreur et de maintenance
_headers, deploy/             configurations d'hébergement
robots.txt
media/           les fichiers publiés
vendor/          hls.js, pour les flux .m3u8 (licence Apache-2.0)
```
