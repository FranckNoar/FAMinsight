# AFRAM MEDIA — Conformité au Standard FAMInsight Digital Excellence (FDES) v1.0

État du site au 17 décembre 2026, section par section du cahier des charges.

Légende : ✅ fait dans le site · 🟡 partiel ou prêt à activer · ⛔ demande un serveur, un hébergeur ou un prestataire

Le site actuel est **statique** (HTML, CSS, JavaScript, sans base de données). Il couvre tout ce qui se joue dans le navigateur. Ce qui touche aux comptes, à l'administration, aux paiements, à la diffusion et à la surveillance des flux demande une infrastructure, décrite en fin de document.

## Résultats des audits

| Outil | Résultat |
|---|---|
| Lighthouse (mobile) | Performance 98 · Accessibilité 100 · Bonnes pratiques 100 · SEO 100 |
| Core Web Vitals (labo) | LCP 2,0 s (objectif ≤ 2,5) · CLS 0,031 (≤ 0,1) · TBT 0 ms (INP attendu bien sous 200 ms) |
| axe (WCAG 2.2 AA) | 0 violation sur 20 pages, en thème clair et sombre |
| Playwright | Lecteurs TV/radio, direct et secours, navigation, filtres, recherche (dont tentative d'injection), formulaires, pages légales, PWA : aucune erreur |

Mesures faites en local. À refaire sur l'hébergement définitif (PageSpeed Insights) : compression et cache dépendent du serveur.

## 2. Sécurité informatique

| Exigence | État | Détail |
|---|---|---|
| HTTPS, redirection HTTP → HTTPS, TLS 1.2/1.3 | 🟡 | Prêt dans `deploy/nginx.conf`, `deploy/apache.htaccess`, `_headers` (HSTS). À activer chez l'hébergeur avec un certificat. |
| En-têtes de sécurité, CSP | ✅ | CSP stricte dans la page (aucun script externe, aucun `eval`), plus en-têtes serveur prêts (nosniff, Referrer-Policy, Permissions-Policy, X-Frame-Options, COOP). |
| XSS | ✅ | Tout le contenu est inséré comme texte (jamais `innerHTML`), adresses filtrées (http/https seulement). Testé. |
| Injection SQL | ✅ | Aucune base de données côté site. À garantir dans le futur back-office (requêtes paramétrées). |
| Protection des formulaires, robots | 🟡 | Champ piège anti-robots, limite d'un envoi par 30 s et par formulaire, validation des champs. Un CAPTCHA (Turnstile) et une limite côté serveur restent à mettre sur le récepteur. |
| CSRF, force brute, rate limiting, WAF, DDoS | ⛔ | Concernent le serveur et le back-office : Cloudflare (WAF, anti-DDoS) devant le site. |
| Téléchargements de fichiers | ⛔ | Le formulaire Student Lab n'accepte pas de fichier (liens seulement). Un envoi de fichiers demande un stockage contrôlé et une analyse antivirus. |
| Comptes, 2FA, sessions, journal des connexions | ⛔ | Pas de comptes dans un site statique. Prévu dans le back-office (2FA obligatoire pour les administrateurs). |
| Données : chiffrement, clés API, sauvegardes, journaux | ⛔ | Aucune clé ni donnée personnelle stockée dans le site. Le reste relève du serveur. |
| OWASP Top 10 / ASVS | 🟡 | Le code du site est écrit en ce sens. Un audit OWASP ZAP doit être fait sur l'hébergement réel. |

## 3. Infrastructure et hébergement

| Exigence | État | Détail |
|---|---|---|
| Hébergement, CDN, DNS, équilibrage, monitoring | ⛔ | Voir l'architecture recommandée. |
| Cache | ✅ | Règles de cache prêtes (fichiers longs, pages courtes) et service worker. |
| Page de maintenance | ✅ | `maintenance.html`, activable sur nginx en créant un fichier `.maintenance` (réponse 503). |
| Séparation dev / préproduction / production | 🟡 | Le site se déploie tel quel : une branche Git par environnement suffit (ex. Netlify ou Cloudflare Pages, aperçu par branche). |
| Plan de reprise et de continuité | ⛔ | À rédiger avec l'hébergeur retenu. |

## 4. Performance

| Exigence | État | Détail |
|---|---|---|
| Core Web Vitals | ✅ | Voir les audits. |
| Images optimisées, chargement différé | 🟡 | Logo réduit (96 px), images en `loading="lazy"`. Les futures miniatures seront à produire en WebP/AVIF. |
| Compression | 🟡 | Configurée côté serveur (gzip), à vérifier en production. |
| Peu de scripts externes, polices | ✅ | Aucun script ni police externes ; polices système. hls.js n'est chargé que pour un flux `.m3u8`. |
| Connexions mobiles au Gabon | ✅ | Mode « économie de données » : la vidéo démarre en basse qualité et reste plafonnée à 480p, aucun préchargement. Qualité adaptative automatique sinon. |

## 5. Design et expérience utilisateur

| Exigence | État |
|---|---|
| Identité homogène, palette AFRAM, responsive | ✅ |
| Mode sombre | ✅ (automatique, clair ou sombre, au choix) |
| Animations, transitions, micro-interactions | ✅ (désactivables, et respect de « réduire les animations » du système) |
| Menu, recherche, fil d'Ariane, 404 personnalisée | ✅ |
| Notifications visuelles, indicateurs de chargement | ✅ |
| Navigation au clavier, retour en haut | ✅ |
| Préférences utilisateur | ✅ (thème, données, animations, volume) |

## 6. Protection des données et conformité

| Exigence | État | Détail |
|---|---|---|
| Mentions légales, confidentialité, cookies, CGU | 🟡 | Pages rédigées (projet). Champs « à compléter » : directeur de publication, hébergeur, contacts. **À faire valider par le service juridique**, puis mettre `textesValides: true`. |
| Consentement cookies | ✅ | Le site ne dépose aucun cookie ni traceur : pas de bandeau nécessaire tant qu'aucun outil de mesure n'est ajouté. Les préférences restent dans le navigateur et s'effacent d'un bouton. |
| Droits d'accès, rectification, suppression | 🟡 | Procédure décrite et objet « Données personnelles » dans le formulaire de contact. Traitement à organiser par l'école. |
| Loi gabonaise, CNPDCP, RGPD | 🟡 | Cités dans la politique de confidentialité. Déclaration éventuelle auprès de la CNPDCP à vérifier avant la mise en production. |
| CGV | ⛔ | Seulement si des ventes ou paiements sont ouverts. |

## 7. Référencement

| Exigence | État | Détail |
|---|---|---|
| Title, meta description, Open Graph, Twitter | ✅ | Image de partage 1200×630. |
| Données structurées Schema.org | ✅ | Organisation, et VideoObject / PodcastEpisode générés pour chaque épisode publié. |
| robots.txt | ✅ | |
| Sitemap XML, canonical, URLs propres | 🟡 | Dépendent de l'adresse définitive (`site.url`). Les pages utilisent des adresses `#…` : pour un référencement fin de chaque émission, le futur CMS générera de vraies URLs. |
| Search Console, GA4 | ⛔ | À brancher sur le domaine définitif ; GA4 impose alors un bandeau de consentement. |

## 8 à 12. Accessibilité, WebTV, Webradio, programmation

| Exigence | État | Détail |
|---|---|---|
| WCAG 2.2 AA | ✅ | 0 violation axe ; contrastes, libellés, focus, clavier, sous-titres. |
| Lecteur vidéo : direct, replay, qualité adaptative, plein écran, PiP, sous-titres | ✅ | HLS adaptatif, choix de qualité, image dans l'image, mode cinéma, partage. |
| Reconnexion automatique, flux de secours | ✅ | Testé : bascule sur le flux secondaire puis reprises espacées. |
| Webradio : direct, podcasts, chapitres, mini-lecteur persistant | ✅ | La radio continue pendant la navigation. |
| Titre en cours, historique, programme suivant | ✅ | Via `radio.statusUrl` (AzuraCast/Icecast) et la grille. |
| Grilles TV et radio, rediffusions, « en ce moment » | ✅ | `AFRAM_GRILLE`. |
| Encodage, serveur de streaming, programmation automatique, DRM, jetons d'accès | ⛔ | Côté serveur de diffusion (voir architecture). |

## 13 à 17. Publicité, administration, paiement

| Exigence | État | Détail |
|---|---|---|
| Page annonceurs, formats, demande de contact | ✅ | |
| Régie (campagnes, affichage, statistiques) | ⛔ | Demande le back-office. |
| Back-office, rôles, gestion des contenus et utilisateurs | ⛔ | Aujourd'hui les contenus se modifient dans `catalogue.js` et `programmes.js`. |
| Paiement (Airtel Money, Moov Money, carte) | ⛔ | Demande un prestataire agréé et une vérification côté serveur (PCI DSS pour les cartes). |

## 18 à 22. Surveillance, IA, intégrations, fonctions avancées

| Exigence | État | Détail |
|---|---|---|
| PWA, installation, hors connexion | ✅ | Manifeste, icônes, service worker (pages et fichiers ; les médias ne sont jamais mis en cache). |
| Partage, préférences, version imprimable | ✅ | |
| Réseaux sociaux | ✅ | Liens en pied de page via `social`. |
| Surveillance de disponibilité, des flux, erreurs | ⛔ | UptimeRobot (site et chaque flux séparément), Sentry. |
| Notifications push, chatbot, transcription, CRM, WhatsApp | ⛔ | Demandent un serveur et des services tiers. Les contenus générés par IA devront être validés par un responsable éditorial. |
| Multilingue | ⛔ | Site en français ; une version anglaise demande la traduction des contenus. |

## 23. Organisation du site

Les neuf espaces demandés sont présents : Accueil, WebTV (AFRAM TV), Webradio (AFRAM RADIO), Programmes (grilles, émissions, calendrier), Médias (archives filtrables), Actualités (Insights et Événements), Publicité, À propos (équipe, partenaires), Contact. Le mini-lecteur radio est persistant en bas de l'écran.

## 25. Checklist avant mise en production

| Bloc | Prêt dans le site | Reste à faire |
|---|---|---|
| Sécurité | CSP, XSS, formulaires protégés, en-têtes prêts | HTTPS chez l'hébergeur, audit ZAP, sauvegardes |
| Infrastructure | Configs serveur, cache, maintenance | Hébergeur, CDN, DNS, monitoring, plan de reprise |
| Performance | Audits au vert en local | Re-mesure sur le domaine réel |
| WebTV | Lecteur, qualité adaptative, reconnexion, secours, replay | Serveur de diffusion et test du direct réel |
| Webradio | Lecteur persistant, métadonnées, secours | Serveur radio, programmation automatique |
| Administration | — | Back-office, rôles |
| Conformité | Pages légales rédigées | Validation juridique, champs à compléter, droits de diffusion |

## Niveau FDES atteignable

- **Aujourd'hui (site statique + hébergement HTTPS)** : la partie publique répond au niveau **FDES ESSENTIAL** sur la sécurité fondamentale, le responsive, le SEO technique, la performance, la navigation et les mentions légales. Il manque l'« administration de base », remplacée pour l'instant par l'édition de fichiers.
- **FDES PREMIUM** : ajouter le back-office (CMS headless), la mesure d'audience avec consentement, la surveillance et les automatisations.
- **FDES EXCELLENCE** : ajouter l'architecture audiovisuelle redondante, les tests de charge, la haute disponibilité et les plans de continuité.

## Architecture recommandée

```
Visiteurs ──► Cloudflare (DNS, HTTPS, CDN, WAF, anti-DDoS, Turnstile)
                 │
                 ├──► Site public (ce dépôt) sur Cloudflare Pages ou Netlify
                 │       préproduction = branche Git, production = branche principale
                 │
                 ├──► Back-office : CMS headless (Strapi ou Directus, auto-hébergé)
                 │       rôles, 2FA administrateurs, médias, programmes, publicité,
                 │       journal des actions, sauvegardes quotidiennes externalisées
                 │       → publie les données lues par le site (remplace catalogue.js)
                 │
                 ├──► Formulaires : fonction serveur (Netlify/Cloudflare Functions)
                 │       validation, limite de requêtes, envoi e-mail transactionnel
                 │
                 ├──► Vidéo : OvenMediaEngine ou Ant Media (auto-hébergé)
                 │       ou Mux / Cloudflare Stream (service géré)
                 │       ingest RTMP/SRT depuis la régie → HLS multi-débits
                 │       flux principal + flux de secours → live.url / live.backupUrl
                 │
                 ├──► Radio : AzuraCast (Icecast + programmation automatique)
                 │       → radio.url, radio.backupUrl, radio.statusUrl
                 │
                 └──► Paiement : prestataire agréé Airtel Money / Moov Money / carte,
                         vérification des paiements côté serveur uniquement

Surveillance : UptimeRobot (site, back-office, chaque flux), Sentry (erreurs),
GA4 ou Plausible (audience, avec consentement si GA4).
```

Ordre conseillé : 1) domaine + Cloudflare + hébergement du site ; 2) validation juridique et champs légaux ; 3) récepteur des formulaires ; 4) radio AzuraCast ; 5) serveur vidéo pour le direct (scénario B) ; 6) back-office ; 7) mesure d'audience ; 8) régie publicitaire et paiement.
