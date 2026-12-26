# Rapport d'essais

26/12/2026, version 1.0.0. Essais dans un vrai Chrome sur ordinateur, à la taille d'un téléphone (390 × 844), avec `node tools/essais.mjs <scénario>`. Chaque « téléphone » a son propre rangement. Les échanges passent par un petit relais local.

**Résultat : 180 vérifications réussies, 1 ratée**, sur 15 scénarios. Ce total additionne le dernier passage de chacun. Il n'y a pas eu de passage complet sur la version finale.

| Scénario | Réussies | Ce qu'il couvre |
| --- | --- | --- |
| `creation` * | 38 | les vingt types, deux groupes, modifier, épingler, supprimer, brouillon, rechargement |
| `trois` * | 12 | invitation par lien, historique ou non, image, vote, retrait, changement de clé |
| `plein` * | 4 | rangement plein : annoncé, puis rattrapé |
| `injection` * | 7, et 1 ratée | HTML dans les noms, notes et liens, textes très longs |
| `groupes` | 14 | rôles, épingle refusée, transfert, quitter, supprimer pour tous |
| `invitations` | 10 | refusée, expirée, annulée, retirée, une seule place, usurpation |
| `pirate` | 9 | événements forgés, signés pour un autre ou antidatés après un retrait |
| `historique` | 8 | anciens Moments illisibles pour une nouvelle venue, clés croisées |
| `absents` | 5 | rattrapage après une absence, départ appris plus tard, retour |
| `moderation` | 22 | bloquer, masquer, signaler, sourdine, archive, heures calmes, avis |
| `temps` | 16 | envoi programmé, durée limitée, capsule, groupe temporaire |
| `images` | 4 | image effacée à l'échéance |
| `votes` | 16 | anonyme, définitif, dates, plusieurs choix, clos, sortie complète, « Ma liste » |
| `fichiers` | 6 | sauvegarde, reprise, mauvais fichier, tout effacer |
| `onglets` | 9 | deux onglets, rechargement pendant l'écriture, bouton retour |

\* Passé sur une copie du 26/12 à 18 h 40, au début de la refonte visuelle. Les autres sont passés avant la refonte, et quelques-uns avant les toutes dernières corrections de `js/store.js` et `js/sync.js`.

## Raté

`injection` : une recommandation dont le texte fait 300 caractères sans espace déborde de sa feuille en largeur. Corrigé depuis dans le style, pas encore rejoué.

## Pas vérifié

- **L'appli complète à travers les relais publics.** Le 26/12 au soir, `js/relay.js` a fait passer 20 000 octets par chacun des trois relais (de 2 à 8 secondes, connexion comprise). L'essai `trois public`, avec invitation et vrais Moments, n'a pas encore été lancé.
- `reponses`, `widgets` et `sauvegarde` n'ont pas été rejoués après les corrections. Ils passaient avant.
- Les essais sur la version finale de la refonte. Ses écrans ont été vus en 36 captures sans erreur (clair, sombre, français, anglais, 360 et 390 px), mais les scénarios restent à rejouer.
- Vrais iPhone et Android, Safari, Firefox, installation sur l'écran d'accueil.
- Les vrais avis du système : le passage par le service worker est essayé avec une imitation.
- L'usage sans réseau, l'appareil photo, la position, le partage, les vibrations et les sons.
- Les lecteurs d'écran, les grands groupes, les longs historiques et les connexions lentes.
- La fermeture automatique du Chrome d'essai quand un scénario se bloque : ajoutée à la fin, relue mais pas exécutée.
- La sécurité par un expert. Les essais montrent que les attaques prévues échouent, pas qu'il n'en existe pas d'autres. Les limites connues sont dans [ARCHITECTURE.md](ARCHITECTURE.md).
