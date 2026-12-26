# Architecture de Togevy

Version décrite : 1.0.0. Ce document explique ce que fait le code, avec ses faiblesses.

## En bref

Togevy est une page web sans serveur propre et sans étape de compilation. React et htm sont chargés depuis `vendor/`, le reste est en modules JavaScript dans `js/`. Chaque appareil garde sa copie des groupes et l'échange avec celle des autres membres quand ils sont connectés en même temps.

| Fichier | Rôle |
| --- | --- |
| `js/app.js` | démarrage, accueil des nouveaux, navigation principale |
| `js/lib.js` | langue, dates, sons, export de fichiers, adresse publique `SITE` |
| `js/types.js` | les vingt types de Moments et les actions permises pour chacun |
| `js/store.js` | rangement, journal d'événements, droits, notifications, sauvegarde |
| `js/crypto.js` | clés, signatures, chiffrement, codes d'invitation |
| `js/relay.js` | connexion aux relais MQTT |
| `js/sync.js` | échange des journaux et des images, invitations |
| `js/ui.js`, `js/art.js`, `js/face.js` | composants, dessins, rendu d'un Moment |
| `js/home.js`, `js/groups.js`, `js/memories.js`, `js/profile.js`, `js/widgets.js` | les écrans |
| `js/moment.js`, `js/compose.js`, `js/editor.js` | ouvrir, créer, retoucher |
| `js/demo.js`, `js/scenes.js` | la démonstration et ses images |
| `sw.js` | copie des fichiers de l'appli pour l'ouvrir sans réseau, après une première visite complète |

## Le journal d'événements

Un groupe est une liste d'événements. On n'enregistre pas « le sondage a trois votes », mais « Léa a voté A », « Sam a voté B ». L'écran affiche le résultat de cette liste, relue dans l'ordre.

Un événement contient :

| Champ | Sens |
| --- | --- |
| `id` | identifiant tiré au hasard |
| `g` | groupe |
| `by` | auteur |
| `t` | heure, donnée par l'appareil de l'auteur |
| `k` | nature |
| `p` | contenu |
| `m` | Moment visé, s'il y en a un |
| `s` | signature, ajoutée au premier envoi |

Natures d'événements :

- **Groupe** : `g.new` (créer), `g.set` (régler), `g.add` (ajouter un membre), `g.role`, `g.own` (transmettre), `g.rm` (retirer ou quitter), `g.del` (supprimer), `g.key` (nouvelle clé), `g.box` (invitation directe).
- **Profil** : `u.set`.
- **Moment** : `m.new`, `m.set` (modifier), `m.del`, `m.pin`, `m.re` (réagir), `m.com` (répondre), `m.comdel`, `m.rep` (signaler), `m.act` (voter, cocher, compter, répondre à une sortie, etc.).

Les événements sont triés par heure, puis par identifiant en cas d'égalité. Le même événement reçu deux fois n'est compté qu'une fois. Deux appareils qui ont les mêmes événements affichent donc le même état.

Publier dans plusieurs groupes crée une copie indépendante par groupe. Aucun groupe ne voit que les autres l'ont reçue.

Supprimer un Moment retire vraiment son contenu et ses réponses du journal de l'appareil. L'événement `m.del` reste, pour que les autres fassent pareil. Les images que plus rien n'utilise sont ensuite effacées. Un Moment à durée limitée est effacé de la même façon à l'échéance, par chaque appareil ouvert, ou à sa prochaine ouverture. L'appareil garde seulement son identifiant pendant soixante jours, pour ne pas le reprendre d'un autre membre.

## Les droits

Il y a trois rôles : propriétaire, administrateur, membre. Chaque appareil vérifie les droits à chaque événement et ignore ceux qui ne sont pas permis.

| Action | Qui peut |
| --- | --- |
| Publier, réagir, répondre, signaler | tout membre |
| Modifier un Moment | son auteur |
| Supprimer un Moment ou une réponse | son auteur, un administrateur, le propriétaire |
| Épingler | administrateurs, et tous si le réglage est ouvert |
| Changer le nom et les réglages du groupe | administrateurs et propriétaire |
| Ajouter un membre | administrateurs, et tous si le réglage est ouvert |
| Retirer un membre | un rôle strictement supérieur |
| Nommer un administrateur, transmettre, supprimer le groupe | propriétaire |

Un propriétaire doit transmettre le groupe avant de le quitter, sauf s'il est seul. Le blocage est personnel : il masque les Moments et les réponses de quelqu'un sur ton appareil, sans retirer cette personne du groupe ni la prévenir.

## Le rangement

Tout est dans une base IndexedDB nommée `togevy`, avec trois parties :

- `ops` : les événements ;
- `kv` : profil, clés, réglages, favoris, brouillons, envois programmés, invitations ;
- `media` : les images. Leur nom vient de leur empreinte SHA-256.

Si le navigateur refuse IndexedDB, l'appli marche en mémoire et perd tout à la fermeture. L'écran **Où vont mes données** le dit.

Les photos sont redessinées avant d'être rangées, en JPEG, 1080 points de large au plus. Les informations cachées du fichier d'origine, comme le lieu de prise de vue, ne sont pas conservées.

La sauvegarde est un fichier JSON avec les événements, les images, le profil et les **clés privées, en clair**. L'import remplace tout ce qui est sur l'appareil.

## La liaison entre téléphones, pas à pas

### 1. L'identité

Au premier lancement, l'appareil crée deux paires de clés P-256 : une pour signer (ECDSA), une pour recevoir un secret (ECDH). Il n'y a ni compte, ni e-mail, ni numéro de téléphone.

### 2. L'invitation

Le groupe reçoit une clé AES de 256 bits tirée au hasard. L'invitation est un code de dix caractères. Le code, passé dans PBKDF2 (150 000 tours), donne un canal et une clé qui servent uniquement à la demande.

Le lien contient le code et un aperçu : nom, couleur et signe du groupe, et ton prénom si tu l'as permis. Cette partie est après le `#` : le navigateur ne l'envoie pas au site. L'application qui transporte ton message, elle, voit le lien entier.

### 3. La demande

L'invité envoie sa carte (prénom, avatar sans photo, clés publiques). Seul l'appareil qui a créé l'invitation peut répondre, et il faut donc qu'il soit ouvert. La personne qui invite accepte ou refuse, sauf si elle a choisi l'entrée directe.

### 4. L'accord

L'acceptation ajoute un événement `g.add` au journal et envoie la clé du groupe, enfermée pour cette seule personne avec ECDH puis AES-GCM. Le code seul ne donne donc pas accès aux Moments.

### 5. L'échange

Le nom du canal du groupe est calculé à partir de sa clé. Toutes les vingt secondes environ, chaque appareil ouvert annonce un résumé de son journal. Si les résumés diffèrent :

1. il envoie la liste de ses identifiants ;
2. l'autre envoie ce qui manque et demande ce qu'il n'a pas ;
3. chaque événement reçu est contrôlé : format, taille, signature de l'auteur, droits.

Ce rattrapage est enfermé pour la personne qui le demande, comme les images quand un membre n'a pas accès à l'historique. Un nouvel arrivant sans l'historique ne reçoit donc pas les anciens Moments, ni les réponses qu'on y fait, même en écoutant le canal. Un membre actif est affiché « en ligne » pendant environ une minute après son dernier signe.

### 6. Les images

Elles partent par morceaux chiffrés et sont recomposées à l'arrivée. L'image n'est gardée que si son empreinte est la bonne.

### 7. Le départ

Quand un administrateur retire quelqu'un, le groupe change de clé et la nouvelle est enfermée pour chaque membre restant. Si quelqu'un part de lui-même, un appareil d'administrateur fait ce changement quand il l'apprend. Si deux changements se croisent, la clé la plus récente gagne partout, et on recommence si une personne partie connaît encore la clé en cours. La personne partie garde ce qu'elle avait déjà reçu. Un départ est redit pendant un mois aux membres qui n'étaient pas connectés.

Ce qui arrive encore sur un ancien canal est refusé si son auteur est parti, quelle que soit la date annoncée.

## Les relais

Togevy se connecte en même temps à trois relais MQTT publics et gratuits : EMQX, HiveMQ et Mosquitto. Un seul suffit pour échanger. Togevy ne leur demande pas de garder les messages : **il faut que deux membres soient ouverts au même moment**.

Ces relais sont faits pour des essais. Ils peuvent ralentir, limiter, couper ou changer de règles sans prévenir. Togevy n'a aucun accord avec eux.

La liaison est désactivée dans Claude, sur une page ouverte comme simple fichier, et sur une adresse qui n'est pas sécurisée (`localhost` fait exception, pour les essais).

## Sécurité : ce qui protège et ce qui ne protège pas

**Le chiffrement n'a pas été audité.** Il utilise les fonctions du navigateur (WebCrypto), mais leur assemblage n'a été vérifié par aucun expert indépendant. Ne l'utilise pas pour des secrets, des données de santé ou une situation dangereuse.

Ce qui est en place :

- contenu, noms et images chiffrés avec AES-GCM avant de quitter l'appareil ;
- événements signés, donc un relais ne peut ni les modifier ni en inventer ;
- clé donnée après accord, et changée après un départ ;
- textes et liens reçus nettoyés, adresses web limitées à `http` et `https`.

Limites à connaître :

- **Métadonnées.** Un relais voit les adresses IP, les horaires, la taille des messages, les noms de canaux et qui écoute le même canal. Il peut en déduire que des appareils se parlent.
- **Pas de secret pour le passé.** Qui obtient une clé de groupe peut lire les messages chiffrés avec cette clé qu'il aurait enregistrés.
- **Une clé partagée.** Un membre peut copier, capturer ou retransmettre ce qu'il reçoit.
- **Des droits vérifiés par les appareils, pas par un arbitre.** L'heure vient de l'appareil de l'auteur. Un membre retiré qui modifie l'appli pourrait encore envoyer un événement antidaté à un appareil qui n'a pas encore appris son retrait, et cet appareil le transmettrait aux autres. Un membre encore présent peut aussi antidater. Seul un serveur qui date et contrôle peut l'empêcher.
- **Capsules, votes et réponses anonymes, signalements.** L'interface cache le contenu ou les noms, mais les données arrivent sur le téléphone des membres. Une personne technique peut les lire.
- **Clés rangées en clair dans le navigateur.** Qui contrôle l'appareil, ou réussit à exécuter du code dans la page, peut les copier.
- **Code d'invitation.** Qui l'obtient peut lire l'aperçu du groupe et les cartes des personnes qui demandent à entrer. Avec l'entrée directe, il entre aussi dans le groupe. Il pourrait aussi répondre à la place de la personne qui invite et attirer un nouveau venu dans un autre groupe.
- **Identité non vérifiée.** Chacun choisit son prénom. Avant d'accepter, assure-toi par un autre moyen que c'est la bonne personne.
- **Appareil perdu.** Sans sauvegarde, les clés sont perdues et personne ne peut les rendre. Il faut être invité à nouveau, avec un nouveau profil.
- **Un seul appareil par identité.** Une sauvegarde restaurée sur un deuxième appareil porte la même identité, et les deux ne s'échangent rien directement.
- **Suppression non garantie.** Elle atteint les autres quand ils se reconnectent. Elle n'efface ni une capture d'écran ni une copie.

## Remplacer le transport

### Changer seulement de relais

Définis la liste avant le chargement de `js/app.js`, dans `index.html` :

```html
<script>window.TOGEVY_RELAYS = ['wss://mon-relais.example/mqtt'];</script>
```

Le relais doit accepter MQTT 3.1.1 sur WebSocket sécurisé, sans mot de passe : le client actuel n'en envoie pas. Tous les membres d'un groupe doivent avoir au moins un relais en commun. `tools/relais.mjs` est un petit relais local pour les essais, pas pour la production.

### Garder le chiffrement et changer de réseau

Réécris `createRelay(onState)` dans `js/relay.js`. Il doit renvoyer :

| Fonction | Rôle |
| --- | --- |
| `sub(canal, fn)` | écouter ; `fn` reçoit un `Uint8Array` |
| `unsub(canal)` | arrêter d'écouter |
| `send(canal, octets)` | envoyer ; renvoie vrai si c'est parti |
| `up()` | nombre de connexions ouvertes |
| `wake()` | se reconnecter tout de suite |
| `close()` | tout fermer |

`onState(ouvertes, total)` est appelé à chaque changement. `js/sync.js` et `js/store.js` n'ont pas besoin de bouger.

### Passer à un serveur

Pour recevoir les Moments appli fermée, il faut remplacer `js/sync.js`. L'interface s'appuie sur ses fonctions exportées : `canSync`, `start`, `refresh`, `ensureIdent`, `online`, `receivedBy`, `createInvite`, `revokeInvite`, `inviteLink`, `readInvite`, `joinWith`, `dropPending`, `accept`, `refuse`, `inviteDirect`, `removeMember`, `rotate` et `leave`.

- Vers le serveur : écouter l'événement `ops` de `bus`, qui donne les événements créés ici.
- Depuis le serveur : appeler `addOps(liste, true)`. Les doublons sont ignorés.
- Pour les images : `putMedia` range un fichier, et l'événement `want` signale une image manquante.

Un schéma de départ, jamais déployé ni testé, est dans [supabase-brouillon.sql](supabase-brouillon.sql). Il déplace les droits et l'heure côté serveur. Il change aussi une promesse : dans ce brouillon, le serveur peut lire le contenu. C'est un choix à faire en phase 2, expliqué dans la [feuille de route](FEUILLE-DE-ROUTE-APP-STORE.md).
