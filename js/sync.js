/* Connexion entre téléphones, sans serveur à nous.
   Quand deux membres ont Togevy ouvert en même temps, leurs téléphones comparent leurs journaux et s'envoient ce qui manque.
   Tout est chiffré (AES-GCM) avec la clé du groupe et chaque événement est signé (ECDSA) par son auteur.
   Rejoindre un groupe : le code d'invitation permet seulement de demander. La clé du groupe n'est donnée qu'après accord, enfermée pour cette personne.
   Ce qui est renvoyé à une seule personne (rattrapage, images anciennes) est enfermé pour elle : une nouvelle venue sans l'historique ne peut pas l'entendre passer.
   Quand quelqu'un part, un administrateur change la clé ; si deux clés se croisent, la plus récente gagne partout et ceux qui sont partis n'ont aucune des suivantes. */
import { S, emit, saveKV, setKV, addOps, op, validOp, bus, roleOf, isAdmin, canInvite, active, card, db, mediaOf, putMedia, notify, forget, person, setLocal, okKey, sameKey } from './store.js';
import { uid, hash, inClaude, L, SITE, safeColor } from './lib.js';
import * as K from './crypto.js';
import { createRelay } from './relay.js';

let relay = null, started = false, timer; const topics = new Map(), seenMsg = new Set(), pairs = new Map(), parts = new Map(), wants = new Map(), sending = new Map();
export const canSync = () => !inClaude() && K.available() && 'WebSocket' in window && location.protocol !== 'file:';
const real = g => g && !g.demo && !g.deleted;
const ring = g => (S.keys[g] && S.keys[g].ks) || [];
const top = g => ring(g)[ring(g).length - 1];
const fresh = i => { if (!i || seenMsg.has(i)) return false; seenMsg.add(i); if (seenMsg.size > 4000) seenMsg.delete(seenMsg.values().next().value); return true; };

/* ——— démarrage ——— */
export async function ensureIdent() { if (!S.ident && K.available()) setKV('ident', await K.newIdent()); return S.ident; }
export async function ensureKey(gid) { if (!S.keys[gid]) { S.keys[gid] = { own: S.groups[gid].owner, ks: [K.newKey()] }; saveKV('keys'); } return refresh(); }
const needed = () => Object.keys(S.keys).length || Object.keys(S.invites).length || Object.values(S.pending).some(p => p.state === 'wait') || Object.keys(S.local.bye || {}).length;
export async function start() {
  if (!canSync() || !S.me) return; await ensureIdent(); if (!needed()) return;
  if (!started) { started = true; const old = Date.now() - 30 * 864e5; // les invitations mortes répondent encore un mois « ce lien ne marche plus », puis disparaissent
    for (const [c, v] of Object.entries(S.invites)) if (v.exp && v.exp < old) delete S.invites[c]; if (S.local.bye) for (const [g, b] of Object.entries(S.local.bye)) if (b.at < old) delete S.local.bye[g];
    relay = createRelay((up, of) => { S.net.up = up; S.net.of = of; emit(); if (up) setTimeout(beat, 250); }); timer = setInterval(beat, 20000); addEventListener('online', () => relay.wake()); document.addEventListener('visibilitychange', () => { if (!document.hidden) { relay.wake(); beat(); } }); }
  await refresh();
}
export async function refresh() {
  if (!relay) { if (!started) return start(); return; } const want = new Map();
  for (const [g, b] of Object.entries(S.local.bye || {})) for (const k of b.ks) want.set(await K.topicOf(k), x => onBye(g, k, x));
  for (const [g, r] of Object.entries(S.keys)) { const G = S.groups[g]; if (G && (G.deleted && !G.demo ? false : G.demo)) continue; for (const k of r.ks.slice(-4)) want.set(await K.topicOf(k), b => onGroup(g, k, b)); }
  for (const c of Object.keys(S.invites)) { const i = await K.invite(c); want.set(i.topic, b => onInvite(c, i.key, b, true)); }
  for (const [c, p] of Object.entries(S.pending)) if (p.state === 'wait') { const i = await K.invite(c); want.set(i.topic, b => onInvite(c, i.key, b, false)); }
  for (const t of topics.keys()) if (!want.has(t)) { relay.unsub(t); topics.delete(t); } want.forEach((f, t) => { topics.set(t, f); relay.sub(t, f); });
  setTimeout(beat, 150); Object.keys(S.keys).forEach(tidyKey);
}
bus.addEventListener('keys', () => { refresh().catch(e => console.error(e)); }); // un autre onglet a changé les clés ou les invitations
async function cast(gid, msg, key) { const k = key || top(gid); if (!relay || !k || !relay.up()) return false; return relay.send(await K.topicOf(k), await K.seal(k, { i: uid(), f: S.me.id, ...msg })); }
function beat() {
  if (!relay || !relay.up() || document.hidden && Math.random() < .5) return;
  for (const g of Object.keys(S.keys)) { const G = S.groups[g]; if (G && (!real(G) || !roleOf(G, S.me.id))) continue; for (const k of ring(g).slice(-4)) cast(g, { y: 'hi', d: digest(g) }, k); }
  for (const [c, p] of Object.entries(S.pending)) if (p.state === 'wait') ask(c);
}

/* ——— journaux ——— */
const digest = g => { let x = 0, n = 0; for (const id of (S.ops[g] || new Map()).keys()) { x ^= hash(id); n++; } return n + '.' + (x >>> 0).toString(36); };
const sinceOf = (g, f) => { const m = S.groups[g] && S.groups[g].members[f]; return (m && m.since) || 0; };
const cutFor = (g, f) => Math.max(sinceOf(g, f), sinceOf(g, S.me.id));
/** Date du Moment auquel un événement se rapporte : une réponse d'aujourd'hui à une vieille photo appartient à l'historique. */
const born = (g, o) => { if (!o.k.startsWith('m.') || o.k === 'm.del') return Infinity; const b = o.k === 'm.new' ? o : (S.ops[g] || new Map()).get(o.m); return b ? b.t : 0; };
const visible = (g, f) => { const c = cutFor(g, f); return [...(S.ops[g] || new Map()).values()].filter(o => born(g, o) >= c); };
async function signed(list) { const ch = []; for (const o of list) if (!o.s && o.by === S.me.id && S.ident) { o.s = await K.sign(o, S.ident); if (S.ops[o.g] && S.ops[o.g].has(o.id)) ch.push([o.id, o]); } if (ch.length) db.puts('ops', ch).catch(() => { }); return list.filter(o => o.s); }
/** Envoie des événements à tout le groupe ou, avec `to`, enfermés pour une seule personne. */
async function sendOps(g, list, key, to) {
  const m = to && S.groups[g] && S.groups[g].members[to]; if (to && !(m && m.enc)) return; list = await signed([...list].sort((a, b) => a.t - b.t)); let lot = [], n = 0;
  const go = async () => cast(g, to ? { y: 'ops', to, e: S.ident.encPub, x: await K.box(S.ident, m.enc, lot) } : { y: 'ops', o: lot }, key);
  for (const o of list) { const s = JSON.stringify(o).length; if (n + s > 42000 && lot.length) { await go(); lot = []; n = 0; await new Promise(r => setTimeout(r, 60)); } lot.push(o); n += s; } if (lot.length) await go();
}
/** Ce que je viens de faire part à tout le monde, sauf si cela touche un Moment que certains n'ont pas le droit de voir. */
async function spread(g, list) {
  const G = S.groups[g], l = G ? active(G).filter(m => m.id !== S.me.id) : [], old = list.filter(o => l.some(m => born(g, o) < (m.since || 0)));
  await sendOps(g, list.filter(o => !old.includes(o))); if (old.length) for (const m of l) { const x = old.filter(o => born(g, o) >= (m.since || 0)); if (x.length) await sendOps(g, x, null, m.id); }
}
bus.addEventListener('ops', e => {
  for (const o of e.detail.ops) if (o.k === 'g.add' && o.p && o.p.m) for (const k of Object.keys(S.asks)) if (S.asks[k].g === o.g && S.asks[k].card.id === o.p.m.id) delete S.asks[k];
  if (e.detail.remote) return; const by = {}; e.detail.ops.forEach(o => { if (real(S.groups[o.g]) || o.k === 'g.del' || o.k === 'g.rm') (by[o.g] = by[o.g] || []).push(o); }); for (const g in by) if (S.keys[g]) spread(g, by[g]).catch(e => console.error(e));
});

async function onGroup(gid, key, bytes) {
  const m = await K.open(key, bytes); if (!m || m.f === S.me.id || !fresh(m.i) || typeof m.f !== 'string') return; const G = S.groups[gid], old = key !== top(gid);
  if (G && !real(G) && !G.deleted) return; if (G && !roleOf(G, S.me.id)) return;
  if (m.to && m.to !== S.me.id) { if (m.y === 'pic') calmPic(m.id + m.to); return; }
  if (m.x) { const x = okKey(m.e) && await K.unbox(S.ident, okKey(m.e), m.x); if (!x) return; if (m.y === 'ops') m.o = x; else m.c = x.c; }
  if (old) { // une ancienne clé : quelqu'un qui n'a pas suivi le changement, ou qui a été retiré
    if (m.y === 'ops') return takeOps(gid, m.o, true); const who = G && G.members[m.f]; if (m.y !== 'hi' || !who || m.d === digest(gid)) return;
    const pk = 'old' + gid + m.f, last = pairs.get(pk); if (last && Date.now() - last.t < 45000) return; pairs.set(pk, { t: Date.now() });
    const l = [...S.ops[gid].values()].filter(o => o.k.startsWith('g.')); return sendOps(gid, who.left ? l.filter(o => o.t <= who.left && o.k !== 'g.key' && o.k !== 'g.box') : l, key, m.f);
  }
  if (G && !roleOf(G, m.f) && m.y !== 'ops') return;
  if (m.y === 'hi') {
    const P = S.net.peers[gid] = S.net.peers[gid] || {}, was = P[m.f]; P[m.f] = Date.now(); if (!was || Date.now() - was > 50000) emit();
    const mine = digest(gid); if (m.d === mine) return seen(gid, m.f); const pk = gid + m.f, pv = mine + m.d; const last = pairs.get(pk); if (last && last.v === pv && Date.now() - last.t < 60000) return; pairs.set(pk, { v: pv, t: Date.now() });
    await cast(gid, { y: 'ids', to: m.f, l: visible(gid, m.f).map(o => o.id) });
  } else if (m.y === 'ids' && m.to === S.me.id && Array.isArray(m.l)) {
    const his = new Set(m.l), mine = S.ops[gid] || new Map(), miss = visible(gid, m.f).filter(o => !his.has(o.id)), want = m.l.filter(i => !mine.has(i)).slice(0, 3000);
    if (miss.length) await sendOps(gid, miss, null, m.f); else seen(gid, m.f); if (want.length) await cast(gid, { y: 'want', to: m.f, l: want });
  } else if (m.y === 'want' && m.to === S.me.id && Array.isArray(m.l)) { const w = new Set(m.l); await sendOps(gid, visible(gid, m.f).filter(o => w.has(o.id)), null, m.f); }
  else if (m.y === 'ops') await takeOps(gid, m.o);
  else if (m.y === 'pic?' && Array.isArray(m.l)) { const mine = mediaOf(visible(gid, m.f)), to = G && active(G).some(x => x.since) ? m.f : ''; m.l.slice(0, 40).forEach(id => { const k = id + to; if (mine.has(id) && !sending.has(k)) sending.set(k, setTimeout(() => sendPic(gid, id, to), 80 + Math.random() * 700)); }); }
  else if (m.y === 'pic') takePic(m);
}
function seen(g, f) { const s = S.net.seen[g] = S.net.seen[g] || {}, t = S.groups[g] ? S.groups[g].last : 0; if (s[f] !== t) { s[f] = t; emit(); } }
/** Qui, à ma connaissance, a déjà reçu ce Moment. */
export const receivedBy = m => Object.entries(S.net.seen[m.g] || {}).filter(([f, t]) => t >= m.at && f !== S.me.id).map(([f]) => person(m.g, f).name);
export const online = g => Object.entries(S.net.peers[g] || {}).filter(([, t]) => Date.now() - t < 55000).map(([f]) => f);

let chain = Promise.resolve();
const takeOps = (g, l, old) => chain = chain.then(() => take(g, l, old)).catch(e => console.error(e));
async function take(gid, list, old) {
  if (!Array.isArray(list)) return; const r = S.keys[gid]; if (!r) return; const have = S.ops[gid] || new Map(), G = S.groups[gid], pubs = {}, ok = [], later = [];
  let since = sinceOf(gid, S.me.id); if (G) for (const m of Object.values(G.members)) pubs[m.id] = m.pub;
  for (const o of list.filter(o => validOp(o) && o.g === gid && !have.has(o.id)).sort((a, b) => a.t - b.t)) {
    if (old && G && G.members[o.by] && G.members[o.by].left) continue; // parti : il ne peut plus rien ajouter, même antidaté
    if (o.k === 'g.new') { if (G || !o.p || !o.p.me || o.p.me.id !== o.by || o.p.demo || (r.gen && r.gen !== o.by)) continue; pubs[o.by] = o.p.me.pub; }
    if (!pubs[o.by]) { later.push(o); continue; } if (!await K.verify(o, pubs[o.by])) continue;
    if (!G && o.k === 'g.add' && o.p && o.p.m && o.p.m.id === S.me.id) since = o.p.hist ? 0 : o.t;
    if (since && o.k.startsWith('m.') && o.k !== 'm.del' && !((o.k === 'm.new' ? o : have.get(o.m) || ok.find(x => x.id === o.m) || { t: 0 }).t >= since)) continue; // d'avant mon arrivée
    if (o.k === 'g.add' && o.p && o.p.m && !pubs[o.p.m.id]) pubs[o.p.m.id] = o.p.m.pub; ok.push(o);
  }
  const hadGroup = !!S.groups[gid], wasIn = G && roleOf(G, S.me.id), news = ok.length ? addOps(ok, true) : []; if (later.length) pairs.clear();
  for (const o of news) {
    if (o.k === 'g.box' && o.p && o.p.to === S.me.id && S.groups[gid] && !S.local.blocked[o.by]) { const by = S.groups[gid].members[o.by], x = by && by.enc && await K.unbox(S.ident, by.enc, o.p.box); if (x && typeof x.code === 'string' && /^[A-Z0-9]{10}$/.test(x.code) && !S.pending[x.code]) { x.prev = cleanPrev(x.prev); S.boxes[x.code] = { prev: x.prev, from: by.name, at: o.t }; saveKV('boxes'); notify('group', gid, L(`${by.name} t’invite dans ${x.prev.name}`, `${by.name} invites you to ${x.prev.name}`)); } }
  }
  const N = S.groups[gid];
  if (!hadGroup && N && roleOf(N, S.me.id)) { for (const [c, p] of Object.entries(S.pending)) if (p.g === gid) delete S.pending[c]; saveKV('pending'); bus.dispatchEvent(new CustomEvent('joined', { detail: gid })); refresh(); }
  if (wasIn && N && (N.deleted || !roleOf(N, S.me.id))) { const n = N.name; setLocal(l => { l.notifs = [{ id: uid('n'), kind: 'group', text: N.deleted ? L(`${n} a été supprimé`, `${n} was deleted`) : L(`Tu ne fais plus partie de ${n}`, `You’re no longer in ${n}`), at: Date.now() }, ...l.notifs]; }); bus.dispatchEvent(new CustomEvent('removed', { detail: gid })); if (N.deleted) setTimeout(() => forget(gid).then(refresh), 4000); else forget(gid).then(refresh); return; }
  if (news.length) { await openKeys(gid); wantPics(gid, news); tidyKey(gid); }
}
/** Ouvre les clés que des administrateurs m'ont enfermées, et les range dans l'ordre où elles ont été créées : tout le monde écrit alors avec la même. */
async function openKeys(gid) {
  const r = S.keys[gid], G = S.groups[gid]; if (!r || !G || !S.ident) return; r.done = r.done || {}; r.at = r.at || {}; let n = 0;
  for (const e of G.keys) { if (r.done[e.id]) continue; const o = S.ops[gid].get(e.id), by = G.members[e.by], b = o && o.p.keys[S.me.id]; if (typeof b !== 'string' || !by || !by.enc) continue; const x = await K.unbox(S.ident, by.enc, b); r.done[e.id] = 1; if (x && typeof x.k === 'string' && /^[\w+/]{43}=$/.test(x.k)) addKey(r, x.k, e.t); n++; }
  if (n) { saveKV('keys'); await refresh(); }
}
const addKey = (r, k, t) => { r.at = r.at || {}; if (!r.ks.includes(k)) r.ks.push(k); r.at[k] = t; r.ks.sort((a, b) => (r.at[a] || 0) - (r.at[b] || 0)); };
/** Vrai quand quelqu'un qui est parti connaît encore la clé en cours. */
const leaky = G => { const k = G.keys[G.keys.length - 1]; return Object.values(G.members).some(m => m.left && (!k || m.left > k.t || k.to.includes(m.id))); };
const turning = new Set();
function tidyKey(gid) { const G = S.groups[gid]; if (!real(G) || !isAdmin(G) || !leaky(G) || turning.has(gid)) return; turning.add(gid); setTimeout(() => { turning.delete(gid); const N = S.groups[gid]; if (real(N) && isAdmin(N) && leaky(N)) rotate(gid).catch(e => console.error(e)); }, 300 + Math.random() * 3000); }
/** Change la clé du groupe : ceux qui sont partis ne peuvent plus lire la suite. */
export async function rotate(gid) {
  const G = S.groups[gid], r = S.keys[gid]; if (!r || !real(G) || !isAdmin(G)) return; await ensureIdent(); const k = K.newKey(), keys = {};
  for (const m of active(G)) { const enc = m.id === S.me.id ? S.ident.encPub : m.enc; if (enc) try { keys[m.id] = await K.box(S.ident, enc, { k }); } catch { } }
  const o = op(gid, 'g.key', { keys }); await new Promise(r => setTimeout(r, 400)); r.done = r.done || {}; r.done[o.id] = 1; addKey(r, k, o.t); saveKV('keys'); await refresh();
}
export async function removeMember(gid, id) { op(gid, 'g.rm', { m: id }); if (S.keys[gid] && id !== S.me.id) await rotate(gid); }
/** Quitter : mon départ est gardé un mois et redit à ceux qui n'étaient pas connectés, sinon ils me croiraient encore là. */
export function leave(gid) { const G = S.groups[gid], r = S.keys[gid], o = op(gid, 'g.rm', { m: S.me.id }); if (r && real(G) && active(G).length) setLocal(l => l.bye = { ...l.bye, [gid]: { o, ks: r.ks.slice(-4), at: Date.now(), n: 0 } }); setTimeout(() => forget(gid).then(refresh), 1200); }
async function onBye(gid, key, bytes) { const m = await K.open(key, bytes), b = S.local.bye && S.local.bye[gid]; if (!b || !m || m.y !== 'hi' || m.f === S.me.id || !fresh(m.i) || Date.now() - (b.last || 0) < 15000) return; b.last = Date.now(); if (!b.o.s) b.o.s = await K.sign(b.o, S.ident); await cast(gid, { y: 'ops', o: [b.o] }, key); if (++b.n > 5) delete S.local.bye[gid]; saveKV('local'); }

/* ——— images : par morceaux, vérifiées à l'arrivée ——— */
async function wantPics(gid, ops) { const have = new Set(await db.keys('media')), l = [...mediaOf(ops)].filter(i => !have.has(i) && Date.now() - (wants.get(i) || 0) > 9000); if (l.length) { l.forEach(i => wants.set(i, Date.now())); cast(gid, { y: 'pic?', l }); } }
bus.addEventListener('want', e => { for (const g of Object.keys(S.keys)) if (real(S.groups[g]) && mediaOf([...(S.ops[g] || new Map()).values()]).has(e.detail)) wantPics(g, [{ p: { img: e.detail } }]); });
async function sendPic(gid, id, to) {
  const b = await db.get('media', id), G = S.groups[gid], enc = to && G && G.members[to] && G.members[to].enc, k = id + to; if (!b || (to && !enc)) return sending.delete(k); const s = K.b64(await b.arrayBuffer()), n = Math.ceil(s.length / 40000);
  for (let j = 0; j < n; j++) { const c = s.slice(j * 40000, (j + 1) * 40000), h = { y: 'pic', id, n, j, m: b.type }; await cast(gid, to ? { ...h, to, e: S.ident.encPub, x: await K.box(S.ident, enc, { c }) } : { ...h, c }); await new Promise(r => setTimeout(r, 90)); } setTimeout(() => sending.delete(k), 4000);
}
/** Un autre membre envoie déjà cette image : je me tais. */
const calmPic = k => { if (sending.has(k)) { clearTimeout(sending.get(k)); setTimeout(() => sending.delete(k), 6000); } };
async function takePic(m) {
  if (!m.to && m.j === 0) calmPic(m.id); if (!wants.has(m.id)) return; // seulement ce que j'ai demandé : personne ne remplit mon téléphone
  if (typeof m.id !== 'string' || !/^p[0-9a-f]{24}$/.test(m.id) || !(m.n > 0 && m.n <= 60) || !(m.j >= 0 && m.j < m.n) || !/^image\/(jpeg|png|webp)$/.test(m.m) || typeof m.c !== 'string' || m.c.length > 40000) return; if (await db.get('media', m.id)) return;
  const p = parts.get(m.id) || { l: [], n: m.n }; p.l[m.j] = m.c; parts.set(m.id, p); if (p.l.filter(Boolean).length < p.n) return; parts.delete(m.id);
  try { const u = K.unb64(p.l.join('')), h = 'p' + K.hex(await crypto.subtle.digest('SHA-256', u)).slice(0, 24); if (h === m.id) await putMedia(new Blob([u], { type: m.m }), m.id); } catch { }
}

/* ——— invitations ——— */
const cleanPrev = p => ({ name: String((p && p.name) || '').slice(0, 40), color: safeColor(p && p.color), emoji: String((p && p.emoji) || '').slice(0, 12), shape: String((p && p.shape) || '').slice(0, 12), from: String((p && p.from) || '').slice(0, 30), id: 'x' });
export const preview = g => cleanPrev({ ...g, from: S.prefs.shareName ? S.me.name : '' });
export async function createInvite(gid, { days = 7, max = 0, auto = false, hist = true } = {}) { await ensureIdent(); await ensureKey(gid); const code = K.newCode(); S.invites[code] = { g: gid, at: Date.now(), exp: days ? Date.now() + days * 864e5 : 0, max, used: 0, auto, hist }; saveKV('invites'); await start(); await refresh(); emit(); return code; }
/** Annuler : le lien meurt tout de suite, mais ce téléphone répond encore « il ne marche plus » à ceux qui l'essaient. */
export function revokeInvite(code) { const v = S.invites[code]; if (!v) return; v.exp = Date.now() - 1; for (const k of Object.keys(S.asks)) if (S.asks[k].code === code) { tell(code, { y: 'no', to: S.asks[k].card.id, why: 'gone' }); delete S.asks[k]; } saveKV('invites'); emit(); }
export const inviteLink = (code, g) => { const p = preview(g); const base = location.protocol === 'https:' && !inClaude() ? location.origin + location.pathname.replace(/index\.html$/, '') : inClaude() ? SITE : location.origin + location.pathname; return base + '#join=' + code + '&' + new URLSearchParams({ n: p.name, c: p.color.slice(1), e: p.emoji, s: p.shape, f: p.from }); };
/** Lit un lien ou un code collé. Le contenu du lien reste dans le navigateur : la partie après « # » n'est jamais envoyée à un serveur. */
export function readInvite(s) { s = String(s || ''); const m = s.match(/#join=([A-Za-z0-9]+)(?:&(.*))?$/); if (m) { const q = new URLSearchParams(m[2] || ''); return { code: K.cleanCode(m[1]), prev: cleanPrev({ name: q.get('n'), color: '#' + (q.get('c') || ''), emoji: q.get('e'), shape: q.get('s'), from: q.get('f') }) }; } const c = K.cleanCode(s); return c.length === 10 ? { code: c, prev: null } : null; }
export async function joinWith(code, prev) { await ensureIdent(); S.pending[code] = { at: Date.now(), state: 'wait', prev: prev || null }; delete S.boxes[code]; saveKV('pending'); saveKV('boxes'); emit(); await start(); await refresh(); setTimeout(() => ask(code), 600); }
export function dropPending(code) { if (S.pending[code] && S.pending[code].state === 'wait') tell(code, { y: 'stop' }).catch(() => { }); delete S.pending[code]; delete S.boxes[code]; saveKV('pending'); saveKV('boxes'); emit(); refresh(); }
async function tell(code, msg) { const i = await K.invite(code); return relay && relay.send(i.topic, await K.seal(i.key, { i: uid(), f: S.me.id, ...msg })); }
const ask = async code => S.pending[code] && S.pending[code].state === 'wait' && tell(code, { y: 'ask', card: { ...card(), ava: { ...S.me.ava, img: '' } } });
async function onInvite(code, key, bytes, host) {
  const m = await K.open(key, bytes); if (!m || m.f === S.me.id || !fresh(m.i)) return;
  if (host && m.y === 'stop') { if (S.asks[m.f + code]) { delete S.asks[m.f + code]; emit(); } return; }
  if (host && m.y === 'ask' && m.card && m.card.id === m.f && /^[a-z0-9]{4,40}$/i.test(m.f) && okKey(m.card.enc) && okKey(m.card.pub)) {
    const v = S.invites[code], G = v && S.groups[v.g], no = why => tell(code, { y: 'no', to: m.f, why }); if (S.local.blocked[m.f]) return; if (!v || !real(G) || !canInvite(G)) return no('gone');
    if (Object.values(S.groups).some(x => x.members[m.f] && x.members[m.f].pub && !sameKey(x.members[m.f].pub, m.card.pub))) return; // se présente sous l'identité de quelqu'un que je connais
    if (roleOf(G, m.f)) return grant(code, m.f, G.members[m.f].enc); if ((v.exp && v.exp < Date.now()) || (v.max && v.used >= v.max)) return no('gone'); if (v.no && v.no.includes(m.f)) return no('no');
    const k = m.f + code; await tell(code, { y: 'prev', to: m.f, p: preview(G) }); if (S.asks[k]) { S.asks[k].at = Date.now(); return; } S.asks[k] = { code, g: v.g, card: { ...m.card, name: String(m.card.name).slice(0, 30), ava: { ...m.card.ava } }, at: Date.now() };
    if (v.auto) return accept(k); notify('group', v.g, L(`${S.asks[k].card.name} demande à rejoindre ${G.name}`, `${S.asks[k].card.name} asks to join ${G.name}`)); emit();
  } else if (!host && m.to === S.me.id && S.pending[code]) {
    const p = S.pending[code]; if (m.y === 'prev') { p.prev = cleanPrev(m.p); saveKV('pending'); emit(); }
    if (m.y === 'no') { p.state = m.why === 'gone' ? 'gone' : 'no'; saveKV('pending'); emit(); refresh(); }
    if (m.y === 'ok') { const x = await K.unbox(S.ident, m.enc, m.box); if (x && typeof x.g === 'string' && /^[a-z0-9]{4,40}$/i.test(x.g) && typeof x.k === 'string' && !S.keys[x.g]) { S.keys[x.g] = { gen: x.gen, own: x.own, ks: [x.k], at: { [x.k]: +x.at || 0 } }; if (S.local.bye && S.local.bye[x.g]) { delete S.local.bye[x.g]; saveKV('local'); } p.g = x.g; p.state = 'in'; saveKV('keys'); saveKV('pending'); emit(); refresh(); } }
  }
}
async function grant(code, id, enc) { const v = S.invites[code], G = S.groups[v.g], gen = [...S.ops[v.g].values()].find(o => o.k === 'g.new'); await tell(code, { y: 'ok', to: id, enc: S.ident.encPub, box: await K.box(S.ident, enc, { g: v.g, k: top(v.g), at: (S.keys[v.g].at || {})[top(v.g)] || 0, own: G.owner, gen: gen && gen.by }) }); }
/** Accueille la personne. Faux si l'invitation est déjà pleine ou si je n'ai plus le droit d'inviter. */
export async function accept(k, hist) {
  const a = S.asks[k], v = a && S.invites[a.code], G = v && S.groups[a.g]; if (!a) return false; delete S.asks[k]; emit();
  if (!v || !real(G) || !canInvite(G) || (v.max && v.used >= v.max)) { await tell(a.code, { y: 'no', to: a.card.id, why: 'gone' }); return false; }
  v.used++; saveKV('invites'); if (leaky(G) && isAdmin(G)) await rotate(a.g); op(a.g, 'g.add', { m: a.card, hist: hist == null ? v.hist : hist }); await grant(a.code, a.card.id, a.card.enc); return true;
}
export async function refuse(k) { const a = S.asks[k]; if (!a) return; delete S.asks[k]; const v = S.invites[a.code]; if (v) { v.no = [...(v.no || []), a.card.id]; saveKV('invites'); } emit(); await tell(a.code, { y: 'no', to: a.card.id, why: 'no' }); }
/** Invite quelqu'un que je connais déjà par un autre groupe : l'invitation est enfermée pour cette personne seule. */
export async function inviteDirect(gid, c) { const via = c.groups.find(g => S.keys[g] && real(S.groups[g])); if (!via || !c.enc) return false; const code = await createInvite(gid, { days: 14, max: 1, auto: true }); op(via, 'g.box', { to: c.id, box: await K.box(S.ident, c.enc, { code, prev: preview(S.groups[gid]) }) }); return true; }
