/* Démonstration : quatre groupes fictifs et des proches simulés. Tout est marqué « demo » et s'efface d'un geste.
   Rien de tout cela ne part sur le réseau. */
import { L, DAY, HOUR, MIN, uid } from './lib.js';
import { S, addOps, asOp, bus, putMedia, setLocal, setKV, saveKV, forget, findMoment, now, person, emit, active, isMe } from './store.js';
import { sceneBlob, faceBlob } from './scenes.js';
import { newWidget } from './widgets.js';
import { BLUE } from './art.js';

const P = { lea: ['Léa', '#FFC4B0', 'evy', 'heureux'], noah: ['Noah', '#BFE0F5', 'galet', 'detendu'], ines: ['Inès', '#CBD0FF', 'fleur', 'excite'], sam: ['Sam', '#FFE3A0', 'trefle', 'rire'], maman: ['Maman', '#FFD0A8', 'goutte', 'heureux'], papa: ['Papa', '#BDE8D0', 'carre', 'detendu'], jules: ['Jules', '#FFB3A7', 'soleil', 'sortir'] };
const AV = {}; const pid = k => 'demo' + k, who = k => k === 'me' ? S.me.id : pid(k);
const cardOf = k => ({ id: pid(k), name: P[k][0], user: k, ava: { color: P[k][1], shape: P[k][2], face: P[k][3], img: AV[k] } });
const at = (d, h, m = 0) => { const x = new Date(Date.now() + d * DAY); x.setHours(h, m, 0, 0); return +x; };
export async function seedDemo() {
  const N = Date.now(), ops = [], img = {}, G = { nous: uid('g'), bande: uid('g'), fam: uid('g'), lis: uid('g') };
  for (const k of Object.keys(P)) { const b = await faceBlob(k); AV[k] = b ? await putMedia(b) : ''; }
  for (const k of ['mer', 'ramen', 'chat', 'montagne', 'concert', 'cafe', 'lisbonne', 'gateau', 'velo', 'train', 'coeur', 'bar', 'terrasse', 'salon']) img[k] = await putMedia(await sceneBlob(k));
  const my = { id: S.me.id, name: S.me.name, user: S.me.user, bio: S.me.bio, ava: S.me.ava };
  const group = (id, p, l) => { ops.push(asOp(S.me.id, N - 70 * DAY, id, 'g.new', { demo: true, pinAll: true, ...p, me: my })); l.forEach((k, i) => ops.push(asOp(S.me.id, N - 70 * DAY + (i + 1) * MIN, id, 'g.add', { m: cardOf(k), hist: true }))); };
  group(G.nous, { kind: 'duo', name: L('Nous deux', 'Us two'), color: '#FFC4B0', emoji: 'ping', shape: 'evy' }, ['lea']);
  group(G.bande, { kind: 'amis', name: L('La bande', 'The gang'), color: '#FFE3A0', emoji: 'groups', shape: 'trefle' }, ['lea', 'noah', 'ines', 'sam']);
  group(G.fam, { kind: 'famille', name: L('La famille', 'Family'), color: '#FFD0A8', emoji: 'home', shape: 'goutte' }, ['maman', 'papa', 'jules']);
  group(G.lis, { kind: 'voyage', name: L('Lisbonne en mai', 'Lisbon in May'), color: '#BFE0F5', emoji: 'plane', shape: 'fleur' }, ['ines', 'noah']);
  /* m(groupe, auteur, minutes avant maintenant, type, contenu, options) */
  const m = (g, by, ago, type, d, o = {}) => { const t = N - ago * MIN, x = asOp(who(by), t, G[g], 'm.new', { type, d, cap: o.cap, bg: o.bg, exp: o.exp }); ops.push(x); let n = 0; const add = (w, k, p) => { ops.push(asOp(who(w), Math.min(N - 1000, t + ++n * 40000), G[g], k, p, x.id)); }; for (const [w, r] of Object.entries(o.re || {})) add(w, 'm.re', { r }); (o.act || []).forEach(([w, p]) => add(w, 'm.act', p)); (o.com || []).forEach(([w, p]) => add(w, 'm.com', typeof p === 'string' ? { text: p } : p)); if (o.pin) add('me', 'm.pin', { on: true }); return x.id; };
  const h = 60, j = 1440, o1 = uid('a'), o2 = uid('a'), o3 = uid('a'), d1 = uid('a'), d2 = uid('a');
  m('nous', 'lea', 4, 'ping', { p: 'pense' });
  m('bande', 'sam', 11, 'mood', { mood: 'sortir', energy: 4, text: L('Qui descend ?', 'Who’s coming down?') }, { re: { noah: 'envie' } });
  m('bande', 'ines', 24, 'photo', { imgs: [img.mer] }, { cap: L('On est restés jusqu’au bout', 'We stayed till the end'), re: { lea: 'love', sam: 'wow' }, com: [['lea', L('La même demain ?', 'Same tomorrow?')]] });
  m('bande', 'noah', 48, 'poll', { q: L('On mange où vendredi ?', 'Where do we eat on Friday?'), opts: [{ id: o1, t: L('Ramen chez Kodawa', 'Ramen at Kodawa') }, { id: o2, t: L('Pizza sur les quais', 'Pizza by the river') }, { id: o3, t: L('Chez Sam, il cuisine', 'Sam’s, he’s cooking') }], change: true, add: true, until: at(2, 18) }, { act: [['lea', { a: 'vote', v: [o1] }], ['ines', { a: 'vote', v: [o1] }], ['sam', { a: 'vote', v: [o3] }], ['noah', { a: 'vote', v: [o2] }]] });
  m('nous', 'lea', 75, 'draw', { img: img.coeur }, { cap: L('Nous, version stick', 'Us, stick edition') });
  m('fam', 'maman', 95, 'note', { text: L('Le double des clés est sous le pot bleu', 'Spare keys are under the blue pot'), style: 'gros' }, { pin: true, re: { papa: 'fete' } });
  m('bande', 'lea', 140, 'event', { title: L('Pique-nique au parc', 'Picnic in the park'), at: at(3, 12, 30), where: L('Pelouse du kiosque', 'Lawn by the bandstand'), desc: L('Chacun apporte un truc, je prends les verres.', 'Everyone brings something, I’ll do glasses.') }, { act: [['lea', { a: 'rsvp', v: 'yes' }], ['noah', { a: 'rsvp', v: 'yes' }], ['sam', { a: 'rsvp', v: 'yes' }], ['ines', { a: 'rsvp', v: 'maybe' }]] });
  m('lis', 'ines', 170, 'countdown', { title: L('Décollage pour Lisbonne', 'Take-off to Lisbon'), at: at(18, 7, 40) }, { pin: true, re: { noah: 'envie' } });
  m('fam', 'papa', 200, 'stat', { n: 18, unit: L('tomates', 'tomatoes'), title: L('Récolte du matin', 'This morning’s harvest'), delta: 6 }, { re: { maman: 'wow' } });
  m('lis', 'ines', 215, 'mood', { mood: 'excite', energy: 5, text: L('Plus que 18 dodos', '18 sleeps to go') });
  m('fam', 'papa', 222, 'mood', { mood: 'fatigue', energy: 1, text: L('Le jardin a gagné', 'The garden won') }, { re: { maman: 'rire' } });
  const day = m('bande', 'noah', 230, 'mosaic', {}, { act: [['noah', { a: 'pic', img: img.velo }], ['lea', { a: 'pic', img: img.lisbonne }], ['ines', { a: 'pic', img: img.train }], ['sam', { a: 'pic', img: img.ramen }]], re: { lea: 'love' } });
  m('fam', 'jules', j + 20, 'photo', { imgs: [img.chat] }, { cap: L('Il a pris ma place', 'He took my spot'), re: { maman: 'rire', papa: 'rire' } });
  m('bande', 'lea', j + 90, 'reco', { cat: 'resto', title: 'Kodawa', text: L('Le bouillon. Je n’ai pas d’autre mot.', 'The broth. That’s all I can say.'), note: 5, addr: L('Rue des Lilas, Lyon', 'Rue des Lilas, Lyon'), img: img.ramen }, { act: [['noah', { a: 'st', s: ['done', 'liked'], note: 4 }], ['ines', { a: 'st', s: ['todo'] }]] });
  m('bande', 'sam', 4 * j + 50, 'reco', { cat: 'bar', title: L('Le Zinc vert', 'Le Zinc vert'), text: L('Demandez la table du fond, sous les plantes.', 'Ask for the back table, under the plants.'), note: 4, addr: 'Quai Nord, Lyon', img: img.concert });
  m('nous', 'lea', 7 * j, 'reco', { cat: 'resto', title: L('Café Lunette', 'Café Lunette'), text: L('Un chocolat, un livre, et plus personne.', 'A hot chocolate, a book, and nobody else.'), note: 5, addr: 'Place Ronde, Lyon', img: img.gateau });
  m('fam', 'maman', 8 * j, 'reco', { cat: 'livre', title: L('Les étés longs', 'The Long Summers'), text: L('Lu en deux soirs.', 'Read in two evenings.'), note: 5 });
  m('bande', 'ines', 11 * j, 'photo', { imgs: [img.terrasse] }, { cap: L('Dernier soir sur le toit', 'Last night on the roof'), re: { noah: 'love' } });
  m('nous', 'me', j + 130, 'mood', { mood: 'detendu', energy: 2 }, { re: { lea: 'love' } });
  m('bande', 'sam', j + 200, 'music', { title: L('Rouler de nuit', 'Night drive'), artist: 'Les Phares', text: L('En boucle depuis lundi.', 'On repeat since Monday.') }, { re: { noah: 'fete' } });
  m('lis', 'noah', j + 260, 'place', { name: L('Miradouro da Graça', 'Miradouro da Graça'), addr: 'Largo da Graça, Lisboa', text: L('Y être avant le coucher du soleil.', 'Get there before sunset.') });
  m('bande', 'ines', j + 330, 'question', { q: L('Quel est votre meilleur souvenir ensemble ?', 'What’s your best memory together?'), after: true }, { act: [['sam', { a: 'ans', text: L('La tente qui s’envole en Bretagne.', 'The tent flying off in Brittany.') }], ['lea', { a: 'ans', text: L('Le karaoké, à trois sur un micro.', 'Karaoke, three on one mic.') }]] });
  m('fam', 'maman', 2 * j + 40, 'list', { title: L('Courses du dimanche', 'Sunday shopping') }, { act: [['maman', { a: 'item', i: 'liste1', text: L('Pain de campagne', 'Country loaf') }], ['maman', { a: 'item', i: 'liste2', text: L('Citrons', 'Lemons') }], ['papa', { a: 'item', i: 'liste3', text: L('Du bon beurre', 'Good butter') }], ['jules', { a: 'item', i: 'liste4', text: L('Glace vanille', 'Vanilla ice cream') }], ['papa', { a: 'chk', i: 'liste1', on: true }], ['maman', { a: 'chk', i: 'liste2', on: true }]] });
  m('bande', 'noah', 2 * j + 120, 'challenge', { title: L('30 km à vélo cette semaine', '30 km by bike this week'), target: 30, unit: 'km', start: N - 4 * DAY, end: at(3, 23) }, { act: [['noah', { a: 'prog', n: 24 }], ['lea', { a: 'prog', n: 17 }], ['me', { a: 'prog', n: 11 }]] });
  m('nous', 'lea', 2 * j + 200, 'capsule', { text: L('Un an tout pile. Regarde dans le tiroir du haut.', 'One year exactly. Look in the top drawer.'), hint: L('Pour nos un an', 'For our first year'), open: at(9, 20) });
  m('lis', 'me', 3 * j, 'photo', { imgs: [img.cafe] }, { cap: L('On dort là la veille du vol', 'We sleep here before the flight'), re: { ines: 'love', noah: 'envie' } });
  m('bande', 'lea', 3 * j + 90, 'goal', { title: L('Dix livres à nous cinq', 'Ten books between us five'), target: 10, unit: L('livres', 'books') }, { act: [['lea', { a: 'add', n: 3 }], ['ines', { a: 'add', n: 2 }], ['me', { a: 'add', n: 1 }], ['noah', { a: 'add', n: 1 }]] });
  m('fam', 'papa', 3 * j + 200, 'link', { url: 'https://fr.wikipedia.org/wiki/Tomate', title: L('Pourquoi la tomate est un fruit', 'Why a tomato is a fruit'), src: 'wikipedia.org', text: L('J’avais raison depuis 1998.', 'I’ve been right since 1998.') }, { re: { jules: 'rire' } });
  m('bande', 'sam', 4 * j, 'meme', { img: img.chat, top: L('Quand quelqu’un dit', 'When someone says'), bot: L('« on part à l’heure »', '“we’re leaving on time”') }, { re: { lea: 'rire', ines: 'rire', noah: 'rire' } });
  m('bande', 'ines', 6 * j, 'photo', { imgs: [img.montagne] }, { cap: L('Le toit, enfin au soleil', 'The roof, sunny at last') });
  m('bande', 'lea', 9 * j, 'photo', { imgs: [img.bar] }, { cap: L('Première tournée', 'First round'), re: { sam: 'fete' } });
  m('fam', 'maman', 12 * j, 'photo', { imgs: [img.gateau] }, { cap: L('Papa a fini sa bibliothèque', 'Dad finished his library'), re: { jules: 'love', papa: 'love' } });
  m('bande', 'noah', 15 * j, 'reco', { cat: 'film', title: L('Un film sous la pluie', 'A film in the rain'), text: L('Ne lisez rien dessus avant.', 'Read nothing about it first.'), note: 4 });
  m('bande', 'sam', 21 * j, 'poll', { q: L('On part quel week-end ?', 'Which weekend?'), opts: [{ id: d1, at: N - 10 * DAY }, { id: d2, at: N - 7 * DAY }], multi: true, until: N - 14 * DAY }, { act: [['lea', { a: 'vote', v: [d1] }], ['me', { a: 'vote', v: [d1, d2] }]] });
  m('nous', 'me', 33 * j, 'photo', { imgs: [img.salon] }, { cap: L('Notre coin préféré', 'Our favourite corner'), re: { lea: 'love' } });
  window.togevySeeding = true; addOps(ops, true); window.togevySeeding = false;
  const old = [...ops].filter(o => o.k === 'm.new' && N - o.t > 20 * HOUR).map(o => o.id);
  setLocal(l => { l.demo = true; old.forEach(i => l.read[i] = 1); l.notifs = l.notifs.map(n => { const m = findMoment(n.m); return m ? { ...n, at: m.at } : n; }).sort((a, b) => b.at - a.at).slice(0, 6).map((n, i) => ({ ...n, seen: i > 2 })); });
  S.boxes.DEMO = { demo: true, g: G.lis, from: 'Jules', at: N, prev: { id: 'x', name: L('Course du dimanche', 'Sunday run'), color: '#FFB3A7', emoji: 'challenge', shape: 'soleil' } }; saveKV('boxes');
  if (!S.widgets.length) setKV('widgets', [newWidget({ groups: [G.nous], name: L('Nous deux', 'Us two') }), newWidget({ groups: [G.lis], mode: 'countdown', name: L('Lisbonne', 'Lisbon') }), newWidget({ groups: [G.bande], mode: 'photo', size: 'L', name: L('La bande', 'The gang') }), newWidget({ mode: 'event', size: 'M', name: L('Prochaine sortie', 'Next plan') }), newWidget({ size: 'K', groups: [G.nous] })]);
  wire(); emit(); return day;
}
/** Accepte la fausse invitation : un groupe de démonstration de plus. */
function joinDemo() { const id = uid('g'), N = now(), b = S.boxes.DEMO; delete S.boxes.DEMO; saveKV('boxes'); const j = cardOf('jules'); addOps([asOp(j.id, N - 9 * DAY, id, 'g.new', { demo: true, pinAll: true, name: b.prev.name, color: b.prev.color, emoji: b.prev.emoji, shape: b.prev.shape, kind: 'theme', me: j }), asOp(j.id, N, id, 'g.add', { m: { id: S.me.id, name: S.me.name, ava: S.me.ava }, hist: true }), asOp(j.id, N + 1, id, 'm.new', { type: 'note', d: { text: L('Bienvenue ! Dimanche 9 h, devant la mairie.', 'Welcome! Sunday 9 am, by the town hall.'), style: 'gros' } })], true); bus.dispatchEvent(new CustomEvent('joined', { detail: id })); }
let on = false;
/** Les proches simulés répondent, seulement dans les groupes de démonstration. */
export function wire() {
  if (S.boxes.DEMO) S.boxes.DEMO.join = joinDemo; if (on) return; on = true;
  const RE = { photo: 'love', draw: 'love', note: 'love', mood: 'love', event: 'envie', challenge: 'envie', meme: 'rire', stat: 'wow', goal: 'fete' }, SAY = { photo: ['Trop beau', 'So lovely'], draw: ['Je l’encadre', 'I’m framing it'], note: ['Merci, ça fait du bien', 'Thanks, I needed that'], reco: ['Noté pour samedi', 'Saved for Saturday'], music: ['Je lance ça', 'Playing it now'], place: ['On y va quand ?', 'When do we go?'], link: ['Je lis ce soir', 'Reading it tonight'] };
  bus.addEventListener('ops', e => { if (e.detail.remote) return; for (const o of e.detail.ops) { const g = S.groups[o.g]; if (!g || !g.demo || o.k !== 'm.new') continue; const l = active(g).filter(m => !isMe(m.id) && m.id.startsWith('demo')); if (!l.length) continue; const ty = o.p.type, a = l[Math.floor(Math.random() * l.length)], b = l[(l.indexOf(a) + 1) % l.length], act = (w, k, p, ms) => setTimeout(() => { if (findMoment(o.id)) addOps([asOp(w.id, now(), o.g, k, p, o.id)], true); }, ms);
    if (ty === 'ping') act(a, 'm.com', { ping: 'calin' }, 2600); else act(a, 'm.re', { r: RE[ty] || 'love' }, 2400); if (SAY[ty]) act(b, 'm.com', { text: L(...SAY[ty]) }, 5200);
    setTimeout(() => { const m = findMoment(o.id); if (!m) return; l.forEach((w, i) => { const t = 1200 + i * 900; if (ty === 'poll' && m.d.opts) act(w, 'm.act', { a: 'vote', v: [m.d.opts[(i * 7 + 1) % m.d.opts.length].id] }, t); if (ty === 'event') act(w, 'm.act', { a: 'rsvp', v: i % 3 === 2 ? 'maybe' : 'yes' }, t); if (ty === 'challenge') act(w, 'm.act', { a: 'join', on: true }, t); if (ty === 'question' && i < 2) act(w, 'm.act', { a: 'ans', text: i ? L('Bonne question, je réfléchis.', 'Good one, let me think.') : L('Facile : nous, tout simplement.', 'Easy: us, simply.') }, t); }); }, 60); } });
}
export async function clearDemo() { for (const g of Object.values(S.groups).filter(g => g.demo)) await forget(g.id); delete S.boxes.DEMO; saveKV('boxes'); setLocal(l => { l.demo = false; l.notifs = l.notifs.filter(n => S.groups[n.g]); }); setKV('widgets', S.widgets.filter(w => w.groups.length)); }
