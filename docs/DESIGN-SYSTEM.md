# Le design de Togevy

## L'idée

Deux petits widgets, Tog et Evy, se tiennent la main. Tout part d'eux : des carrés arrondis, des visages simples, du noir et des pastels.

## Les couleurs

| Rôle | Valeur |
| --- | --- |
| Tog, accueil | `#FFC4B0` pêche |
| Evy, souvenirs | `#BFE0F5` ciel |
| Groupes | `#BDE8D0` menthe |
| Profil, recos | `#CBD0FF` pervenche |
| Dire, réactions | `#FFE3A0` soleil |
| Encre | `#10131A` en clair, `#F3F5F8` en sombre |
| Fond | `#FFFFFF` en clair, `#0B0D12` en sombre |

La règle est dans `css/teintes.css` :

1. **Une teinte par page**, dans `--pt`. Elle remplit la tête de page et les tuiles tendres.
2. Un groupe prend sa propre couleur. Créer un Moment prend celle du geste.
3. Le menu du « + » est le seul endroit où toutes les couleurs se croisent.
4. Le reste est neutre, ou en encre inversée pour les grands mots et les chiffres.
5. Une couleur choisie à la main par la personne est toujours respectée.
6. Pour donner de la profondeur, une humeur prend une nuance plus soutenue, calculée depuis la teinte de la page. Ce n'est jamais une nouvelle couleur.

Pour changer la palette, il suffit de modifier les jetons en haut de `css/app.css` et de `css/teintes.css`, puis les couleurs de `js/types.js` et de `js/art.js`.

## Les pièces

- **La tête de page** (`.tete`) : un bloc plein, collé en haut sur téléphone, arrondi sur ordinateur. Elle garde un texte noir, même en mode sombre.
- **La tuile** (`Face`, dans `js/face.js`) : un seul dessin pour le mur, l'aperçu, le widget et l'export. Ses tailles viennent de son cadre.
- **Le Moment ouvert** : la tuile devient la tête du panneau. Le panneau prend la hauteur de son contenu.
- **La scène** (`.scene`) : quand on crée, la tête du panneau porte la couleur du geste et l'aperçu est posé dedans. Créer ressemble à recevoir.
- **La photo ouverte** : elle monte jusqu'en haut du panneau et reste sous les boutons pendant qu'on lit les réponses. Une fois repliée, elle s'assombrit et sa légende s'efface, pour que le nom reste lisible.
- **Les bandes** (`Bande`, dans `js/art.js`) : une petite scène par type de groupe, pour reconnaître le sien avant de lire.
- **La barre** : l'onglet ouvert porte la teinte de sa page.
- **L'humeur** : elle se pose sur la photo de la personne pendant un jour et demi.

## Les formes et les mots

- Police : Figtree, de 450 à 750.
- Icônes : Lucide, trait de 2,1.
- Arrondis : 20 px pour les tuiles, 16 à 18 pour les boutons, 26 à 30 pour les panneaux et les têtes.
- Zones à toucher : 44 px au moins. Texte : 13 px au moins, et un contraste de 4,5 pour 1.
- Ton : court et parlé, sans emoji, sans majuscules décoratives. Les humeurs s'écrivent sans accord : « À plat », pas « Fatigué ».

## Les mouvements

Un mouvement dit toujours quelque chose : un Moment arrive, un vote se remplit, une réaction part en pluie, Tog et Evy font coucou tant que le signe n'est pas vu. Tout s'arrête si le téléphone demande moins d'animations, ou depuis les réglages.

## Les photos de la démonstration

Elles sont créées par IA ou en images de synthèse. Aucune ne montre une vraie personne. Si l'une d'elles manque, `js/scenes.js` dessine une scène à la place.
