# Rapport d'essais

28/12/2026, version 1.0.0. Essais dans un vrai Chrome sur ordinateur, à la taille d'un téléphone (390 × 844), avec `node tools/essais.mjs <scénario>`. Chaque « téléphone » a son propre rangement.

## Rejoués sur le design actuel, le 28/12 entre 19 h 28 et 19 h 32

| Scénario | Réussies | Ce qu'il couvre |
| --- | --- | --- |
| `creation` | 38 | les vingt types, deux groupes, modifier, épingler, supprimer, brouillon, rechargement |
| `reponses` | 25 | votes, sorties, listes, objectifs, réactions, recherche, démonstration, photo repliée |
| `widgets` | 8 | composer, garder, supprimer, anglais, thème sombre |
| `sauvegarde` | 3 | sauvegarde et reprise |
| `injection` | 7 | HTML dans les noms, notes et liens, textes très longs |
| `plein` | 4 | rangement plein : annoncé, puis rattrapé |
| `groupes` | 14 | rôles, épingle refusée, transfert, quitter, supprimer pour tous |
| `trois` | 12 | invitation par lien, historique ou non, image, vote, retrait, changement de clé, par un relais local |
| `invitations` | 10 | liens d'invitation |
| `pirate` | 9 | messages falsifiés refusés |
| `historique` | 8 | partage de l'historique |
| `absents` | 5 | appareils absents, puis de retour |
| `moderation` | 22 | bloquer, signaler, retirer |
| `temps` | 16 | échéances, envois programmés |
| `images` | 4 | images effacées à l'échéance |
| `votes` | 16 | votes et recos |
| `fichiers` | 6 | fichiers reçus et exportés |
| `onglets` | 9 | plusieurs onglets ouverts |
| `trois public` | 12 | la même invitation, par les vrais relais publics gratuits |

**228 vérifications réussies, aucune ratée**, en une seule série, sur le code du 28/12.

Regardé aussi en images, sans essai automatique : 320 × 568, 375 × 667 et 1280 × 800, et une partie des écrans en sombre.

## Pas vérifié

- Vrais iPhone et Android, Safari, Firefox, installation sur l'écran d'accueil.
- Les vrais avis du système : le passage par le service worker est essayé avec une imitation.
- L'usage sans réseau, l'appareil photo, la position, le partage, les vibrations et les sons.
- Les lecteurs d'écran, les grands groupes, les longs historiques et les connexions lentes.
- La sécurité par un expert. Les essais montrent que les attaques prévues échouent, pas qu'il n'en existe pas d'autres. Les limites connues sont dans [ARCHITECTURE.md](ARCHITECTURE.md).
