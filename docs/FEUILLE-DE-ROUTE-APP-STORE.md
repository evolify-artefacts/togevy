# Feuille de route vers l'App Store

Quatre phases. On passe à la suivante quand ses critères de sortie sont remplis, pas à une date : aucune durée n'est donnée ici, parce qu'aucune n'a été mesurée.

Seule la phase 1 a commencé. Le reste est un plan. Les règles et les prix ont été consultés le 26 décembre 2026 et changent : relis les sources avant chaque décision. Ce document n'est pas un avis juridique.

**Le nom.** La disponibilité juridique du nom Togevy n'a **pas été vérifiée** (marques, noms de sociétés, noms d'applis, domaines). À faire avant la phase 2, avec un professionnel si possible. Weavami est gardé en réserve, et n'a pas été vérifié non plus.

## Phase 1 : la page web et les premiers retours

**But.** Savoir si des proches s'en servent vraiment, et de quoi ils se servent.

**Travaux**

- Mettre en ligne la version 1.0.0 et sa fiche.
- La faire essayer à de vrais couples, familles et groupes d'amis, sur de vrais iPhone et Android.
- Recueillir les retours en leur parlant : l'appli n'envoie aucune statistique, et c'est voulu.
- Corriger d'abord l'invitation, l'installation et la perte de données.
- Noter les types de Moments utilisés et ceux qui ne servent pas.
- Vérifier le nom.

**Critères de sortie**

- Plusieurs groupes réels continuent sans qu'on les relance.
- Une personne non technique installe, invite et échange sans aide.
- Aucun défaut connu ne fait perdre des données.
- La demande la plus fréquente est claire : recevoir appli fermée, widget, ou autre chose.
- Le nom est vérifié, ou remplacé.

**Risques**

- L'obligation d'être ouverts en même temps peut décourager avant qu'on ait mesuré l'intérêt. Demander alors si la personne resterait avec cette limite levée.
- Les relais publics peuvent s'arrêter ou changer de règles.
- Le chiffrement n'est pas audité.

**Coûts connus.** Hébergement sur GitHub Pages et relais publics : 0 € aujourd'hui, sans engagement de leur part. Un domaine et une vérification de marque seraient à chiffrer.

## Phase 2 : serveur, comptes, notifications, modération

**But.** Que les Moments arrivent même quand personne d'autre n'est connecté, et qu'un téléphone perdu ne fasse plus tout perdre.

**Travaux**

- **Choisir entre deux modèles.** Soit le serveur lit le contenu : la modération est plus simple, mais il faut annoncer clairement la fin du chiffrement entre téléphones. Soit il ne voit que du contenu chiffré : le filtre doit alors tourner sur l'appareil, le signalement doit joindre une copie du contenu, et la récupération de compte devient plus difficile. Le [brouillon SQL](supabase-brouillon.sql) suit le premier modèle.
- Faire porter par le serveur l'heure, les droits, la fermeture des capsules et l'anonymat des votes.
- Créer les comptes, la récupération, l'usage sur plusieurs appareils et l'export des données.
- Reprendre les groupes créés en phase 1, avec l'accord de leurs membres.
- Ajouter les notifications, sans contenu sensible dans leur texte.
- Construire la modération : filtre, signalement traité par une personne, blocage côté serveur, contact public, trace des décisions.
- Permettre de supprimer son compte et ses contenus depuis l'appli.
- Écrire la politique de confidentialité, les conditions d'usage et le registre des traitements. Choisir une région d'hébergement et signer l'accord de sous-traitance.
- Faire relire la sécurité par quelqu'un d'extérieur, et essayer la restauration des sauvegardes.

**Critères de sortie**

- Un Moment envoyé arrive à un membre hors ligne, une seule fois, après sa reconnexion.
- Des essais automatiques montrent qu'un membre d'un autre groupe, retiré ou bloqué, ne lit ni n'écrit rien d'interdit.
- Supprimer son compte efface les données annoncées, images comprises.
- Un signalement est reçu et traité par une vraie personne, dans un délai écrit.
- La relecture de sécurité ne laisse aucun défaut grave ouvert.
- Les textes légaux ont été relus par un professionnel.

**Risques**

- Evolify devient responsable de données personnelles et de contenus d'utilisateurs.
- Une règle d'accès mal écrite peut exposer des photos privées.
- La modération demande du temps humain, tous les jours.
- Les coûts suivent le nombre d'images et de connexions.

**Coûts connus, Supabase** ([tarifs](https://supabase.com/pricing), consultés le 26 décembre 2026)

| | Gratuit | Pro, à partir de 25 $ par mois |
| --- | --- | --- |
| Base | 500 Mo par projet | 8 Go de disque par projet inclus |
| Fichiers | 1 Go, 50 Mo par fichier | 100 Go inclus |
| Trafic sortant | 5 Go, plus 5 Go en cache | 250 Go, plus 250 Go en cache |
| Utilisateurs actifs par mois | 50 000 | 100 000 inclus |
| Temps réel | 200 connexions, 2 millions de messages par mois | 500 connexions, 5 millions de messages par mois |
| Sauvegardes automatiques | non | gardées 7 jours |
| Mise en pause | après une semaine sans activité, 2 projets actifs au plus | non |

L'offre gratuite convient aux essais. L'absence de sauvegarde automatique et la mise en pause la rendent inadaptée à de vrais souvenirs. À vérifier encore : dépassements, envoi d'e-mails, outil de modération, relecture de sécurité, conseil juridique, taxes et taux de change.

### Données personnelles et âge en France

- L'âge du consentement numérique est de **15 ans**. En dessous, pour les traitements fondés sur le consentement, il faut l'accord de l'enfant et celui d'un parent (article 45 de la loi Informatique et Libertés). Source : [CNIL, recommandation 4](https://www.cnil.fr/fr/recommandation-4-rechercher-le-consentement-dun-parent-pour-les-mineurs-de-moins-de-15-ans), page du 9 juin 2021, consultée le 26 décembre 2026.
- L'interdiction générale des réseaux sociaux avant 15 ans, votée en 2026, a été **censurée** le 14 août 2026. Source : [Conseil constitutionnel, décision 2026-911 DC](https://www.conseil-constitutionnel.fr/decision/2026/2026911DC.htm), consultée le 26 décembre 2026. Un nouveau texte peut arriver : à revérifier avant l'ouverture des comptes.
- Le choix de l'âge minimum reste à faire. Une ouverture à partir de 15 ans évite de construire l'accord parental en France, mais ne règle ni les autres pays ni la protection des 15 à 17 ans.
- À préparer avec un professionnel : base légale de chaque traitement, durée de conservation, droits des personnes, analyse d'impact, règles européennes sur les services en ligne.

## Phase 3 : l'appli iPhone

**But.** Apporter ce qu'une page web ne peut pas faire, d'abord un vrai widget.

**Travaux**

- Une appli **SwiftUI**, pas une page web emballée. L'extension de widget est elle aussi en SwiftUI.
- **WidgetKit** : écran d'accueil et écran verrouillé, avec choix du groupe ou de la personne et contenu masquable.
- **App Intents** : [boutons dans les widgets](https://developer.apple.com/documentation/widgetkit/adding-interactivity-to-widgets-and-live-activities), par exemple envoyer un Ping ou cocher une ligne, et actions dans Raccourcis.
- **Extension de partage** : envoyer une photo ou un lien depuis une autre appli.
- **App Groups** : [un espace commun](https://developer.apple.com/documentation/xcode/configuring-app-groups) entre l'appli, le widget et l'extension de partage, avec peu de données dedans.
- Connexion, notifications, liens d'invitation, suppression du compte, usage sans réseau.
- Accessibilité : VoiceOver, grandes tailles de texte, contrastes, animations réduites.
- **TestFlight** : équipe d'abord, testeurs extérieurs ensuite.
- Fiche App Store, réponses sur la confidentialité et l'âge, compte d'essai pour l'équipe de validation.

**Critères de sortie**

- L'appli marche sur les iPhone et versions d'iOS annoncés, y compris sans réseau et avec une connexion lente.
- Le widget montre le bon groupe et ne révèle rien quand le masquage est activé.
- Une action faite dans le widget se retrouve une seule fois dans l'appli.
- Supprimer son compte, signaler et bloquer marchent dans l'appli.
- Des testeurs extérieurs l'utilisent sur TestFlight sans défaut bloquant connu.
- Chaque ligne du tableau ci-dessous est cochée, avec une preuve.

### Règles Apple à respecter

Sources Apple consultées le 26 décembre 2026.

| Sujet | Ce que ça demande à Togevy | Source |
| --- | --- | --- |
| Contenus d'utilisateurs, règle 1.2 | Filtrer les contenus choquants, permettre de signaler et répondre vite, bloquer les personnes abusives, publier un contact | [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/) |
| Simple site emballé, règle 4.2 | Offrir plus qu'un site remis dans une boîte | [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/) |
| Suppression de compte, règle 5.1.1(v) | Pouvoir lancer dans l'appli la suppression du compte et des contenus, pas une simple désactivation | [Guide Apple](https://developer.apple.com/support/offering-account-deletion-in-your-app/) |
| Connexion, règle 4.8 | Si la connexion principale passe par Google ou un autre service, proposer aussi une option qui limite les données et permet de cacher son e-mail. Sign in with Apple est le candidat naturel. Un système de compte propre à l'appli en est dispensé | [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/) |
| Sign in with Apple | Révoquer le jeton quand le compte est supprimé | [Guide Apple](https://developer.apple.com/support/offering-account-deletion-in-your-app/) |
| Confidentialité | Adresse publique de la politique, et déclaration de tout ce qui est collecté, outils tiers compris : sans doute photos, textes, messages, nom, e-mail, identifiant, et position si elle est ajoutée | [Détails de confidentialité](https://developer.apple.com/app-store/app-privacy-details/) |
| Âge | Répondre au questionnaire. Niveaux généraux : 4+, 9+, 13+, 16+, 18+. Le tableau d'Apple range les réseaux sociaux en 13+ ; le résultat dépendra des réponses | [Classification par âge](https://developer.apple.com/help/app-store-connect/reference/app-information/age-ratings-values-and-definitions/) |
| Position partagée | Nouvelle déclaration à remplir par toutes les applis avant le 12 janvier 2027. Le Brésil impose A16 en cas de partage de position | [Annonce du 2 novembre 2026](https://developer.apple.com/news/?id=yxkh08us) |
| Notifications, règle 4.5.4 | Ne pas les rendre obligatoires, ne rien y mettre de sensible | [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/) |
| Outils à jour | Depuis le 28 avril 2026, utiliser Xcode 26 et le SDK iOS 26 au minimum | [Exigences Apple](https://developer.apple.com/news/upcoming-requirements/) |

### Le widget ne sera pas instantané

Selon la [documentation WidgetKit](https://developer.apple.com/documentation/widgetkit/keeping-a-widget-up-to-date), consultée le 26 décembre 2026 :

- un widget souvent regardé a en général droit à **40 à 70 rafraîchissements par jour**, soit environ un toutes les 15 à 60 minutes ;
- les étapes prévues d'avance doivent être espacées d'au moins 5 minutes environ ;
- certaines mises à jour ne comptent pas, par exemple quand l'appli est au premier plan ou quand on touche un bouton du widget ;
- les [notifications destinées aux widgets](https://developer.apple.com/documentation/widgetkit/updating-widgets-with-widgetkit-push-notifications) complètent ce système, mais elles sont aussi limitées et distribuées au mieux.

Il ne faut donc jamais promettre un widget « en direct ».

**Risques**

- Refus en validation si la modération est faible ou si l'appli ressemble à un site emballé.
- Attentes trop fortes sur la vitesse du widget.
- Deux applis à maintenir, web et iPhone, qui doivent donner le même résultat.
- Règles d'âge différentes selon les pays et changeantes.

**Coûts connus**

- Programme développeur Apple : **99 $ par an**, ou l'équivalent local. Source : [Inscription Apple](https://developer.apple.com/programs/enroll/), 26 décembre 2026. Au nom d'une personne, son nom légal devient le nom du vendeur. Une société doit avoir un numéro D-U-N-S.
- TestFlight : jusqu'à 100 testeurs internes et 10 000 externes, chaque version étant utilisable 90 jours. Source : [aide TestFlight](https://developer.apple.com/help/app-store-connect/test-a-beta-version/testflight-overview/), 26 décembre 2026.
- À chiffrer : un Mac avec un Xcode récent, des iPhone d'essai, le développement, la relecture d'accessibilité.

## Phase 4 : lancement et Android

**But.** Ouvrir au public sans perdre la qualité, puis servir les groupes où tout le monde n'a pas un iPhone.

**Travaux**

- Ouvrir par étapes, en surveillant les pannes, les signalements et les coûts.
- Préparer l'aide, l'adresse de contact, une page d'état et une marche à suivre en cas de fuite ou de contenu grave.
- Vérifier les captures et les textes de la fiche : ils doivent montrer la vraie appli.
- Déclarer le statut de commerçant demandé dans l'Union européenne.
- Garder la page web pour les personnes sans iPhone.
- Faire l'appli Android et ses widgets, puis le test fermé de Google Play.
- Décider plus tard d'un modèle payant, sans l'ajouter en douce.

**Critères de sortie**

- L'appli est acceptée et installable depuis l'App Store.
- Les signalements sont traités dans le délai annoncé, y compris les jours chargés.
- Une restauration complète a été réussie avec de vraies tailles de données.
- Le coût par groupe actif est connu et supportable.
- Un groupe avec iPhone, Android et web échange sans perte ni doublon.

**Risques**

- Un pic d'usage qui fait monter la facture ou bloque le service.
- Un contenu illégal ou une personne harcelée par un membre de son groupe.
- Un nom contesté après le lancement.
- Android et iPhone qui divergent.

**Coûts connus**

- Compte Google Play : **25 $ une seule fois**. Source : [aide Play Console](https://support.google.com/googleplay/android-developer/answer/6112435?hl=fr), 26 décembre 2026.
- Pour un compte personnel créé après le 13 novembre 2023 : test fermé avec au moins **12 testeurs pendant 14 jours de suite** avant de publier. C'est un minimum fixé par Google, pas une estimation. Source : [exigences de test](https://support.google.com/googleplay/android-developer/answer/14151465?hl=fr), 26 décembre 2026.
- À chiffrer : modération, support, serveur à l'usage réel, assurance, communication, et commissions des magasins si l'appli devient payante.
