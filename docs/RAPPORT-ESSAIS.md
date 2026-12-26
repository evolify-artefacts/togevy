# Rapport d'essais

26/12/2026, version 1.0.0. Essais dans un vrai Chrome sur ordinateur, à la taille d'un téléphone (390 × 844), avec `node tools/essais.mjs <scénario>`. Chaque « téléphone » a son propre rangement.

## Rejoués sur le nouveau design, le 26/12 vers 21 h 45

| Scénario | Réussies | Ce qu'il couvre |
| --- | --- | --- |
| `creation` | 38 | les vingt types, deux groupes, modifier, épingler, supprimer, brouillon, rechargement |
| `reponses` | 24 | votes, sorties, listes, objectifs, réactions, recherche, démonstration |
| `widgets` | 8 | composer, garder, supprimer, anglais, thème sombre |
| `sauvegarde` | 3 | sauvegarde et reprise |
| `injection` | 7 | HTML dans les noms, notes et liens, textes très longs |
| `plein` | 4 | rangement plein : annoncé, puis rattrapé |
| `groupes` | 14 | rôles, épingle refusée, transfert, quitter, supprimer pour tous |
| `trois` | 12 | invitation par lien, historique ou non, image, vote, retrait, changement de clé, par un relais local |
| `trois public` | 12 | la même chose, par les vrais relais publics gratuits |

**122 vérifications réussies, aucune ratée** au dernier passage de chacun. Au premier passage, `creation` avait échoué parce que l'essai cherchait un ancien nom de classe ; l'essai a été corrigé.

## Passés avant la refonte visuelle, à rejouer

`invitations` (10), `pirate` (9), `historique` (8), `absents` (5), `moderation` (22), `temps` (16), `images` (4), `votes` (16), `fichiers` (6), `onglets` (9) : tous réussis à ce moment-là.

## Pas vérifié

- Vrais iPhone et Android, Safari, Firefox, installation sur l'écran d'accueil.
- Les vrais avis du système : le passage par le service worker est essayé avec une imitation.
- L'usage sans réseau, l'appareil photo, la position, le partage, les vibrations et les sons.
- Les lecteurs d'écran, les grands groupes, les longs historiques et les connexions lentes.
- La sécurité par un expert. Les essais montrent que les attaques prévues échouent, pas qu'il n'en existe pas d'autres. Les limites connues sont dans [ARCHITECTURE.md](ARCHITECTURE.md).
