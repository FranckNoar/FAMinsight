# Web TV + Web Radio — École AFRAM

La page de l'école qui réunit les vidéos sous-titrées et les podcasts du studio étudiant. Premier thème : *« Que deviennent les ordinateurs que nous remplaçons ? »*

La page a quatre onglets :

- **Web TV** : les vidéos (L'agenda AFRAM, Projets en images, la table ronde), avec sous-titres.
- **Web Radio** : les entretiens « Une question, un métier » et le podcast de la table ronde, avec chapitres cliquables.
- **Programmes** : la grille du mois pilote (4 semaines, 11 émissions) et ce qui est déjà publié.
- **Le projet** : le studio, les publics et le circuit de validation.

C'est une page statique en HTML, CSS et JavaScript, sans compilation ni serveur applicatif. Elle charge seulement ses propres fichiers, sans script ni police externes.

## Voir la page

Dans le dossier du projet :

```sh
python3 -m http.server 8000
```

puis ouvrir http://localhost:8000. Ouvrir `index.html` directement depuis le disque ne suffit pas : le navigateur bloque alors les sous-titres.

Pour la mettre en ligne, copier le dossier sur n'importe quel hébergement de fichiers statiques : le serveur web de l'école, GitHub Pages, Netlify, etc.

## Publier une émission

Tout se règle dans **`programmes.js`**. Tant qu'une émission n'a pas de fichier, elle apparaît « À venir » et ne peut pas être lue.

1. Déposer le fichier dans le dossier `media/`, ou sur l'hébergement vidéo de l'école.
2. Dans `programmes.js`, trouver l'émission (par exemple `id: "s1-question"`) et renseigner son adresse :

   | Champ       | Pour                    | Formats                                   |
   |-------------|-------------------------|-------------------------------------------|
   | `video`     | Web TV                  | MP4, WebM, ou flux HLS `.m3u8`            |
   | `subtitles` | sous-titres de la vidéo | WebVTT `.vtt`                             |
   | `poster`    | image avant lecture     | JPG, PNG (facultatif)                     |
   | `audio`     | Web Radio et podcast    | MP3, M4A, OGG                             |

   ```js
   audio: "media/s1-question.mp3",
   ```

3. Publier les fichiers modifiés. L'émission devient lisible et le compteur de l'onglet Programmes avance.

La publication suit le circuit prévu : fiche sources, accord des invités, vérification par l'enseignant, validation par le référent de l'école.

### Sous-titres

Un fichier WebVTT commence par `WEBVTT`, puis une réplique par bloc :

```
WEBVTT

00:00:00.000 --> 00:00:04.000
Bonjour et bienvenue dans l'agenda AFRAM.
```

Si les sous-titres sont sur un autre serveur que la page, ce serveur doit autoriser l'accès (en-tête `Access-Control-Allow-Origin`), pour le fichier `.vtt` **et** pour la vidéo. Le plus simple : mettre les deux dans `media/`.

### Chapitres

Pour les entretiens radio, `chapters` donne le début de chaque partie, en secondes. Ils reprennent le déroulé de 10 minutes du dossier (0, 1, 4, 7 et 9 minutes) et peuvent être ajustés au montage réel. Pour que les chapitres fonctionnent, le serveur qui héberge l'audio doit permettre de se déplacer dans le fichier (requêtes partielles, ce que font les serveurs web courants).

## Réglages

En haut de `programmes.js`, dans `AFRAM_CONFIG` :

- **`pilotStart`** : date du premier lundi du mois pilote, par exemple `"2027-01-04"`. Les dates de diffusion s'affichent alors à côté de chaque émission. Avec `null`, la page indique seulement la semaine et le jour.
- **`live.url`** : adresse d'un flux HLS `.m3u8` pour l'option B (studio avec direct). Une entrée « Direct » apparaît en tête de la Web TV. Vide = pas de direct.
- **`questionsEmail`** : adresse de l'école qui reçoit les questions du public pour les invités. Un bouton « Poser une question » apparaît sur les entretiens. Vide = pas de bouton.

Les titres, les invités, les questions des étudiants et les descriptions de chaque émission se modifient au même endroit.

## Raccourcis clavier

| Touche     | Action                          |
|------------|---------------------------------|
| Espace     | lecture / pause                 |
| ↑ / ↓      | émission précédente / suivante  |
| M          | couper le son                   |
| F          | plein écran (Web TV)            |

Chaque émission a sa propre adresse (`#tv/s1-agenda`, `#radio/s1-question`), que l'on peut partager.

## Fichiers

```
index.html       la page
styles.css       la mise en forme (couleurs AFRAM)
app.js           le lecteur, les listes et la grille
programmes.js    la programmation et les réglages
assets/          le logo de l'école
media/           les vidéos, sons et sous-titres publiés
vendor/          hls.js, pour lire les flux .m3u8 (licence Apache-2.0)
```
