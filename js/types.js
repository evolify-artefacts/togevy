/* Les vingt Moments : une couleur, une icône, un nom, et la place qu'ils prennent sur le mur. */
import { L } from './lib.js';
/** @typedef {{k:string,c:string,ic:string,n:[string,string],hint:[string,string],size:'S'|'M'|'L'}} TypeDef */
const D = [
  ['photo', '#BFE0F5', 'Photo', 'Photo', 'Ce que tu vois, là', 'What you see, right now', 'L'],
  ['draw', '#BFE0F5', 'Dessin', 'Drawing', 'Gribouille sur leur écran', 'Doodle on their screen', 'S'],
  ['note', '#FFE3A0', 'Note', 'Note', 'Un petit mot', 'A little word', 'S'],
  ['mood', '#FFE3A0', 'Humeur', 'Mood', 'Comment tu vas', 'How you feel', 'S'],
  ['ping', '#FFC4B0', 'Petit signe', 'Little sign', 'Sans rien écrire', 'No typing needed', 'S'],
  ['event', '#BDE8D0', 'Sortie', 'Plan', 'On se voit quand ?', 'When do we meet?', 'M'],
  ['poll', '#BDE8D0', 'Sondage', 'Poll', 'On vote', 'Let’s vote', 'L'],
  ['place', '#CBD0FF', 'Lieu', 'Place', 'Une adresse à garder', 'A spot to keep', 'S'],
  ['reco', '#CBD0FF', 'Reco', 'Tip', 'À tester absolument', 'You have to try this', 'M'],
  ['music', '#CBD0FF', 'Musique', 'Music', 'Le son du moment', 'On repeat', 'S'],
  ['link', '#CBD0FF', 'Article', 'Article', 'Un lien, ton avis', 'A link, your take', 'M'],
  ['question', '#FFE3A0', 'Question', 'Question', 'Fais-les parler', 'Get them talking', 'M'],
  ['list', '#BDE8D0', 'Liste', 'List', 'À cocher ensemble', 'Tick it off together', 'L'],
  ['goal', '#BDE8D0', 'Objectif', 'Goal', 'Un compteur à plusieurs', 'A shared counter', 'M'],
  ['challenge', '#BDE8D0', 'Défi', 'Challenge', 'Chiche ?', 'Dare you', 'M'],
  ['stat', '#FFE3A0', 'Chiffre', 'Number', 'Un nombre qui compte', 'A number that counts', 'S'],
  ['countdown', '#BDE8D0', 'Compte à rebours', 'Countdown', 'Plus que quelques jours', 'Only a few days left', 'S'],
  ['capsule', '#FFE3A0', 'Capsule', 'Capsule', 'S’ouvre plus tard', 'Opens later', 'M'],
  ['mosaic', '#BFE0F5', 'Mosaïque', 'Mosaic', 'La journée de chacun', 'Everyone’s day', 'L'],
  ['meme', '#BFE0F5', 'Mème', 'Meme', 'Pour rire', 'For a laugh', 'M'],
];
/** Les cinq gestes de Togevy. Une couleur chacun, toujours la même, toujours avec une icône et un nom. */
export const MODES = [{ k: 'montrer', c: '#BFE0F5', n: ['Regarde ça', 'Look at this'], hint: ['Photo, dessin, mème', 'Photo, drawing, meme'], l: ['photo', 'draw', 'meme', 'mosaic'] },
  { k: 'dire', c: '#FFE3A0', n: ['Je te raconte', 'So, listen'], hint: ['Un mot, ton humeur, une question', 'A note, your mood, a question'], l: ['note', 'mood', 'question', 'capsule', 'stat'] },
  { k: 'attention', c: '#FFC4B0', n: ['Ptite attention', 'Thinking of you'], hint: ['Un signe, sans rien écrire', 'A little sign, no typing'], l: ['ping'] },
  { k: 'capter', c: '#BDE8D0', n: ['On se capte ?', 'You around?'], hint: ['Sortie, vote, liste, défi', 'Plan, vote, list, challenge'], l: ['event', 'poll', 'list', 'countdown', 'goal', 'challenge'] },
  { k: 'reco', c: '#CBD0FF', n: ['Ptite reco', 'Try this'], hint: ['Une adresse, un son, un article', 'A spot, a song, a read'], l: ['reco', 'place', 'music', 'link'] }];
export const modeOf = t => MODES.find(m => m.l.includes(t)) || MODES[0];
export const TYPES = Object.fromEntries(D.map(([k, c, fr, en, hf, he, size]) => [k, { k, c, ic: k, n: [fr, en], hint: [hf, he], size }]));
export const TYPE_KEYS = D.map(d => d[0]);
export const tName = k => TYPES[k] ? L(...TYPES[k].n) : '';
/** Fonds proposés dans l'éditeur, tous lisibles avec une encre noire. */
export const BGS = ['#BFE0F5', '#FFE3A0', '#FFC4B0', '#BDE8D0', '#CBD0FF', '#FFD0A8', '#F6C9DC', '#D6E8A8', '#F4F5F7', '#FFB3A7'];

export const MOODS = [ // clé, visage, couleur, fr, en
  ['heureux', 'heureux', '#FFE3A0', 'Tout va bien', 'All good'], ['motive', 'excite', '#FFD0A8', 'À bloc', 'Fired up'], ['fatigue', 'dort', '#CBD0FF', 'À plat', 'Tired'], ['stresse', 'stresse', '#FFB3A7', 'Sous pression', 'Stressed'],
  ['triste', 'triste', '#BFE0F5', 'Triste', 'Sad'], ['excite', 'fete', '#FFE3A0', 'Trop hâte', 'Can’t wait'], ['amoureux', 'amoureux', '#FFC4B0', 'Plein d’amour', 'In love'], ['detendu', 'detendu', '#BDE8D0', 'Au calme', 'Chilled'],
  ['concentre', 'concentre', '#CBD0FF', 'À fond', 'Focused'], ['sortir', 'sortir', '#F6C9DC', 'Envie de sortir', 'Want to go out'],
];
export const mood = k => MOODS.find(m => m[0] === k) || MOODS[0];
export const PINGS = [ // clé, duo, fr, en
  ['pense', 'ensemble', 'Je pense à toi', 'Thinking of you'], ['courage', 'excite', 'Bon courage', 'You’ve got this'], ['journee', 'fete', 'Bonne journée', 'Have a good day'], ['manque', 'triste', 'Tu me manques', 'I miss you'],
  ['bientot', 'retrouvailles', 'On se retrouve bientôt', 'See you soon'], ['cava', 'attend', 'Ça va ?', 'You OK?'], ['calin', 'amoureux', 'Petit câlin', 'Little hug'],
];
export const ping = k => PINGS.find(p => p[0] === k) || PINGS[0];
export const RECO_CATS = [ // clé, icône, fr, en, regroupement
  ['resto', 'food', 'Restaurant', 'Restaurant', 'table'], ['bar', 'glass', 'Bar', 'Bar', 'table'], ['hotel', 'bed', 'Hôtel', 'Hotel', 'voyage'], ['visite', 'place', 'Lieu à visiter', 'Place to visit', 'voyage'],
  ['film', 'film', 'Film', 'Film', 'ecran'], ['serie', 'film', 'Série', 'Series', 'ecran'], ['livre', 'book', 'Livre', 'Book', 'livre'], ['musique', 'music', 'Musique', 'Music', 'musique'],
  ['activite', 'ball', 'Activité', 'Activity', 'activite'], ['produit', 'bag', 'Produit', 'Product', 'produit'], ['site', 'link', 'Site internet', 'Website', 'web'], ['appli', 'app', 'Application', 'App', 'web'],
];
export const recoCat = k => RECO_CATS.find(c => c[0] === k) || RECO_CATS[0];
export const RECO_GROUPS = [['table', 'food', 'Restaurants et bars', 'Food and drinks'], ['voyage', 'plane', 'Voyages et lieux', 'Travel and places'], ['ecran', 'film', 'Films et séries', 'Films and series'], ['livre', 'book', 'Livres', 'Books'], ['musique', 'music', 'Musiques', 'Music'], ['activite', 'ball', 'Activités', 'Activities'], ['produit', 'bag', 'Produits', 'Products'], ['web', 'app', 'Sites et applis', 'Sites and apps']];
export const RECO_ST = [['todo', 'À tester', 'To try'], ['done', 'Déjà testé', 'Tried it'], ['liked', 'J’ai aimé', 'Liked it'], ['back', 'Je recommande', 'I recommend it']];
export const QUESTIONS = [['Quel est votre meilleur souvenir ensemble ?', 'What’s your best memory together?'], ['Où aimeriez-vous partir, là, tout de suite ?', 'Where would you go right now?'], ['Quelle chanson résume votre journée ?', 'Which song sums up your day?'], ['Quel restaurant faut-il absolument tester ?', 'Which restaurant is a must?'], ['Qui a ri le plus fort cette semaine, et pourquoi ?', 'Who laughed hardest this week, and why?'], ['Quelle petite chose vous a fait plaisir aujourd’hui ?', 'What small thing made you happy today?']];
export const KINDS = [ // types de groupe
  ['duo', 'ping', 'À deux', 'Just us two', 'Un couple, un meilleur ami, une sœur', 'A partner, a best friend, a sister'], ['trio', 'reco', 'Un trio', 'A trio', 'Trois, et c’est parfait', 'Three is perfect'], ['amis', 'groups', 'Des amis', 'Friends', 'La bande', 'The gang'], ['famille', 'home', 'La famille', 'Family', 'De près ou de loin', 'Near or far'],
  ['evenement', 'challenge', 'Un événement', 'An event', 'Mariage, anniversaire, festival', 'Wedding, birthday, festival'], ['voyage', 'plane', 'Un voyage', 'A trip', 'Avant, pendant, après', 'Before, during, after'], ['theme', 'book', 'Un thème', 'A theme', 'Course, lecture, cuisine', 'Running, reading, cooking'], ['temporaire', 'clock', 'Temporaire', 'Temporary', 'S’archive tout seul', 'Archives itself'],
];
/** Ce qu'un appel « m.act » a le droit de faire, par type de Moment. */
export const ACTS = { poll: ['vote', 'opt', 'close'], event: ['rsvp'], goal: ['add', 'undo'], question: ['ans'], challenge: ['prog', 'done', 'join'], reco: ['st'], list: ['item', 'chk', 'del'], mosaic: ['pic'] };
export const NOTIFS = [['moment', 'Nouveaux Moments', 'New Moments'], ['ping', 'Petits signes', 'Little signs'], ['react', 'Réactions', 'Reactions'], ['reply', 'Réponses', 'Replies'], ['poll', 'Sondages', 'Polls'], ['event', 'Sorties et rappels', 'Plans and reminders'], ['capsule', 'Capsules ouvertes', 'Capsules opened'], ['group', 'Invitations et membres', 'Invites and members'], ['goal', 'Objectifs atteints', 'Goals reached']];
