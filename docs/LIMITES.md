# Ce qui marche, ce qui ne marche pas

État de la version 1.0.0. Quatre réponses possibles :

- **Réel** : ça marche dans la page web.
- **Simulé** : une imitation, dans la démonstration ou à l'écran.
- **Serveur** : il faudrait un serveur, qui n'existe pas.
- **Appli native** : il faudrait une appli iPhone ou Android, qui n'existe pas.

| Fonction | État | Précision |
| --- | --- | --- |
| Vingt types de Moments | Réel | Créer, modifier, supprimer, réagir, répondre |
| Photos, dessins, mèmes, mosaïques | Réel | Recadrage, dessin, autocollants et texte dans l'appli |
| Vidéo et message vocal | Absent | Pas prévu dans cette version |
| Sondages, sorties, listes, objectifs, défis | Réel | Les réponses des autres arrivent quand les appareils se croisent |
| Groupes, rôles, réglages | Réel | Droits contrôlés par chaque appareil, pas par un arbitre central. Une personne retirée ne peut plus écrire à ceux qui ont appris son retrait, même en antidatant |
| Invitation par lien, code ou QR code | Réel | Seul l'appareil qui a créé l'invitation peut répondre, et il doit être ouvert |
| Échange entre téléphones | Réel | Deux membres doivent avoir l'appli ouverte en même temps |
| Recevoir un Moment appli fermée | Serveur | Rien n'est gardé en attente en ligne |
| Relais entre téléphones | Réel, sans garantie | Services publics d'essai, sans accord ni engagement |
| Chiffrement | Réel, non audité | À ne pas utiliser pour des informations vitales |
| Notifications dans l'appli | Réel | Page ouverte |
| Notifications en arrière-plan | Partiel | Seulement si tu les autorises, que le navigateur sait les afficher et que la page reste ouverte. Sur iPhone, il faut d'abord installer l'appli sur l'écran d'accueil. Si c'est impossible, le réglage le dit. Jamais essayé sur un vrai téléphone |
| Notifications appli fermée | Serveur | Et de préférence une appli native |
| Heures calmes, sourdine, résumé du jour | Réel | Le résumé s'affiche à l'ouverture, il n'est pas envoyé |
| Studio de widgets et mode cadre | Réel | Dans la page, écran allumé si le navigateur le permet |
| Widget sur l'écran d'accueil ou l'écran verrouillé | Appli native | Le téléphone et l'écran verrouillé montrés dans l'appli sont un aperçu |
| Envoi programmé | Réel, avec limite | Part à l'heure si Togevy est ouvert, sinon à la prochaine ouverture |
| Moment visible 24 h ou 7 jours | Réel, avec limite | Effacé de chaque appareil à l'échéance, images comprises, ou à sa prochaine ouverture. Les captures d'écran et les sauvegardes déjà faites restent |
| Capsule | Réel, avec limite | Fermée à l'écran, mais son contenu est déjà sur les téléphones. Une vraie fermeture demande un serveur |
| Votes et réponses anonymes | Réel, avec limite | Noms cachés à l'écran, pas dans les données. Un vrai anonymat demande un serveur |
| Suppression pour tout le monde | Réel, avec limite | Chez chacun à sa prochaine connexion. Les captures d'écran restent |
| Signaler et bloquer | Réel, avec limite | Le signalement va aux administrateurs du groupe, le blocage reste sur l'appareil. Personne chez Evolify ne modère |
| Filtre automatique des contenus | Serveur | Demandé par l'App Store pour les contenus d'utilisateurs |
| « Reçu par » | Réel, avec limite | Ce que ton appareil a pu constater, pas une preuve de lecture |
| Position | Réel | Seulement si tu touches le bouton, pour un seul Moment. Pas de suivi |
| Agenda et cartes | Réel | Fichier d'agenda à importer, liens vers Google Maps et Plans |
| Musique et articles | Réel, avec limite | Un lien et un titre à écrire. Pas de lecteur ni d'aperçu automatique |
| Souvenirs, calendrier, recherche, recommandations | Réel | Sur les données de l'appareil |
| Usage sans réseau | Réel, avec limite | Après une première visite complète. Les envois attendent |
| Sauvegarde et reprise | Réel | Fichier non protégé, qui contient les clés. À faire soi-même |
| Compte et récupération | Serveur | Appareil perdu sans sauvegarde : profil et clés perdus |
| Même profil sur deux appareils | Serveur | Pas de synchronisation entre ses propres appareils |
| Vibrations | Selon l'appareil | Rien si le navigateur ne le permet pas |
| Démonstration | Simulé | Personnes fictives, réponses automatiques, invitation inventée. Rien ne part sur le réseau |
| Togevy dans Claude | Local seulement | Pas de réseau : les groupes restent sur l'appareil |
| Présence sur l'App Store ou Google Play | Absent | Voir la [feuille de route](FEUILLE-DE-ROUTE-APP-STORE.md) |

## À savoir avant de l'utiliser avec de vraies personnes

1. Mettez-vous d'accord pour ouvrir l'appli en même temps au moins une fois, pour l'invitation.
2. Sur iPhone, installe l'appli avant de créer ton profil : ses données sont séparées de celles de Safari.
3. Fais une sauvegarde de temps en temps et garde-la pour toi.
4. Dans Safari sans installation, les données d'un site peuvent être effacées après [sept jours d'utilisation du navigateur sans interaction avec ce site](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/).
5. N'y mets rien qui te mettrait en danger si quelqu'un d'autre le lisait.

Le détail technique est dans [ARCHITECTURE.md](ARCHITECTURE.md).
