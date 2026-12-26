# Togevy

<img src="images/github-banniere-fr.jpg" width="100%" alt="Togevy. Ensemble, chaque jour.">

Ensemble, chaque jour. Une photo, une humeur, un petit signe : tes proches le voient, et personne d'autre. Vingt types de « Moments » à partager dans de petits groupes privés, à deux, entre amis ou en famille.

[English version](README.en.md)

## L'ouvrir

**https://evolify-artefacts.github.io/togevy/**

Gratuit. Pas de compte, pas d'abonnement, et **pas besoin de Claude** ni d'une autre IA : un navigateur récent suffit.

Pour essayer sans personne, touche **Juste regarder, avec des amis fictifs**. Cette démonstration montre quatre groupes inventés dont les réponses sont simulées. Rien n'en sort sur le réseau, et tu l'effaces dans **Réglages > Effacer la démonstration**.

## L'installer comme une app

L'icône arrive sur l'écran d'accueil et l'appli s'ouvre en plein écran. C'est gratuit, sans magasin d'applis et sans Claude.

- **iPhone** : ouvre le lien dans Safari, puis **Partager > Sur l'écran d'accueil**.
- **Android** : ouvre le lien dans Chrome, puis **menu ⋮ > Installer l'application**.
- **Ordinateur** : dans Chrome ou Edge, icône d'installation à droite de la barre d'adresse.

**Sur iPhone, installe Togevy avant de créer ton profil.** L'appli installée range ses données à part de Safari : ce que tu crées dans l'un n'apparaît pas dans l'autre. Si c'est déjà fait, passe par **Réglages > Tout sauvegarder dans un fichier**, puis **Reprendre une sauvegarde** dans l'appli installée.

## Le widget

Dans l'appli, **Profil > Tes widgets** permet de composer des widgets : un groupe ou une personne, un contenu, un format, un style. Ils se mettent à jour dans l'appli, et chacun s'ouvre en plein écran. Une vieille tablette posée dans la cuisine devient alors un cadre pour ton groupe, tant que Togevy y reste ouvert.

**Ce ne sont pas des widgets de l'écran d'accueil du téléphone.** Une page web n'a pas le droit d'en installer : il faudra une appli native, prévue dans la [feuille de route](docs/FEUILLE-DE-ROUTE-APP-STORE.md).

**Sur un site**, le carré cliquable :

<img src="images/widget-carre.png" width="150" alt="Carré Togevy">

```html
<iframe src="https://evolify-artefacts.github.io/togevy/widget/" title="Togevy" style="width:170px;height:170px;border:0"></iframe>
```

ou l'appli entière :

```html
<iframe src="https://evolify-artefacts.github.io/togevy/" title="Togevy" style="width:100%;height:760px;border:0;border-radius:24px" allow="clipboard-write; web-share; screen-wake-lock; geolocation; fullscreen"></iframe>
```

Dans une page de ce genre, le navigateur peut isoler ou effacer les données. Pour un vrai groupe, ouvre plutôt le lien direct.

## Inviter quelqu'un pour de vrai

1. Crée un groupe, puis choisis pour l'invitation sa durée, le nombre de personnes et si tu veux accepter chaque arrivée.
2. Envoie le lien, montre le QR code ou donne le code de dix caractères.
3. L'autre personne ouvre le lien, donne son prénom et demande à rejoindre.
4. **Garde Togevy ouvert** : la demande arrive sur l'appareil qui a créé l'invitation, et lui seul peut répondre. Tu acceptes, avec ou sans les anciens Moments.

Ensuite, les Moments passent d'un téléphone à l'autre quand **deux membres ont Togevy ouvert en même temps**. Sinon, ils attendent sur ton appareil et partent à la prochaine rencontre. Il n'y a pas de notification quand l'appli est fermée. Quand elle est ouverte en arrière-plan, il y en a si tu l'autorises et si ton navigateur sait les afficher.

Un Moment limité à 24 h ou 7 jours est effacé de chaque appareil à l'échéance, ou à sa prochaine ouverture. Une personne retirée du groupe garde ce qu'elle avait reçu, mais ne reçoit plus la suite.

Sur iPhone, un lien reçu s'ouvre dans Safari. Si l'appli est installée, ouvre-la et colle plutôt le code dans **Groupes > Rejoindre avec un code**.

Le contenu est chiffré avant de partir. Ce chiffrement est réel, mais aucun expert indépendant ne l'a vérifié : n'y confie rien de vital. Le détail est dans [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), et tout ce qui manque dans [docs/LIMITES.md](docs/LIMITES.md).

## En faire ta version

Pour utiliser Togevy, aucun compte GitHub. Pour ta version, soit **Code > Download ZIP** (sans compte), à déposer chez l'hébergeur de ton choix, soit, avec un compte GitHub gratuit, une copie du dépôt (**Fork**), puis **Settings > Pages > Deploy from a branch > main > Save**. L'adresse doit commencer par `https://`, sinon la liaison entre téléphones ne marche pas.

Il n'y a rien à compiler. Tu peux modifier les fichiers à la main ou avec l'IA de ton choix. Pense à remplacer l'adresse `SITE` au début de `js/lib.js` et celle de l'image de partage dans `index.html`.

## Les images

<img src="images/ecran-1.jpg" width="180" alt="Togevy, écran 1"> <img src="images/ecran-2.jpg" width="180" alt="Togevy, écran 2"> <img src="images/ecran-3.jpg" width="180" alt="Togevy, écran 3"> <img src="images/ecran-4.jpg" width="180" alt="Togevy, écran 4">

<img src="images/ecran-5.jpg" width="180" alt="Togevy, écran 5"> <img src="images/ecran-6.jpg" width="180" alt="Togevy, écran 6"> <img src="images/ecran-7.jpg" width="180" alt="Togevy, écran 7"> <img src="images/ecran-8.jpg" width="180" alt="Togevy, écran 8">

Dans `images/` : les huit captures, la couverture carrée, le carré cliquable, les bannières, des visuels carrés et verticaux pour les réseaux, et dix affiches au format App Store dans `images/app-store/fr` et `images/app-store/en`. Ces affiches sont préparées d'avance : Togevy n'est pas sur l'App Store. `thumb.png` est l'aperçu du lien. Les personnes montrées sont fictives.

## Où sont les données

Ton profil, tes groupes et tes images sont rangés dans ton navigateur, et chez les membres de tes groupes. Il n'y a pas de serveur Togevy. Les échanges passent par des relais publics gratuits, qui ne reçoivent que du contenu chiffré mais voient ton adresse IP et l'heure des messages.

- Un appareil perdu, c'est un profil et des clés perdus, sauf si tu as une sauvegarde.
- La sauvegarde contient tes clés et n'est pas protégée par un mot de passe : garde-la pour toi.
- Dans Safari sans installation, l'iPhone peut effacer les données d'un site après sept jours d'utilisation sans y revenir. Installe l'appli et fais une sauvegarde.
- La même identité sur deux appareils ne se synchronise pas entre eux.

## Fichiers

- `index.html`, `css/`, `js/` : l'appli
- `js/store.js` : les données et les droits ; `js/sync.js`, `js/crypto.js` et `js/relay.js` : la liaison entre téléphones ; `js/demo.js` : la démonstration
- `brand/`, `icons/` : le logo et les icônes
- `vendor/` : React, htm et le générateur de QR code
- `fonts/` : les polices
- `tools/` : les essais et la fabrication des images
- `docs/` : [architecture](docs/ARCHITECTURE.md), [limites](docs/LIMITES.md), [feuille de route](docs/FEUILLE-DE-ROUTE-APP-STORE.md), [fiche Evolify](docs/FICHE-EVOLIFY.md)

## Licence

[MIT](LICENSE), © 2026 Evolify : tu peux utiliser, modifier et partager cette appli, même pour un usage commercial, en gardant la mention de licence.

React, htm, le générateur de QR code et les polices gardent leur propre licence libre (fichiers `LICENSE-…` dans `vendor/` et `fonts/`).
