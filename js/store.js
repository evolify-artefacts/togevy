/* Togevy : les données.
   Chaque groupe est un journal d'événements (« ops »). L'état affiché est recalculé à partir du journal, dans l'ordre du temps,
   en vérifiant les droits à chaque pas. Conséquences : rien n'écrase rien, rejouer deux fois le même événement ne change rien,
   et deux téléphones qui ont les mêmes événements affichent la même chose.
   Rangement : IndexedDB, sinon la mémoire. Le transport (js/sync.js) est séparé : on peut le remplacer par un vrai serveur. */
import { uid, uniq, safeUrl, safeColor, clamp, useSyncExternalStore, setLang, fx, L, DAY, MIN, dayStart } from './lib.js';
import { TYPES, ACTS } from './types.js';

/* ——— rangement ——— */
let idb = null; const mem = { ops: new Map(), kv: new Map(), media: new Map() };
const openDb = () => new Promise(ok => { let done = false; const end = v => { if (!done) { done = true; ok(v); } }; try { const r = indexedDB.open('togevy', 1); r.onupgradeneeded = () => { for (const s of ['ops', 'kv', 'media']) if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s); }; r.onsuccess = () => { if (done && !S.me) location.reload(); end(r.result); }; r.onerror = r.onblocked = () => end(null); setTimeout(() => end(null), 12000); /* un appareil lent n'est pas un appareil vide */ } catch { end(null); } });
const tx = (s, mode, f) => new Promise((ok, no) => { const t = idb.transaction(s, mode), q = f(t.objectStore(s)); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => no(t.error); });
export const db = {
  kind: () => idb ? 'local' : 'memory',
  async all(s) { if (!idb) return [...mem[s].values()]; return tx(s, 'readonly', o => o.getAll()); },
  async get(s, k) { if (!idb) return mem[s].get(k); return tx(s, 'readonly', o => o.get(k)); },
  async keys(s) { if (!idb) return [...mem[s].keys()]; return tx(s, 'readonly', o => o.getAllKeys()); },
  async put(s, k, v) { return db.puts(s, [[k, v]]); },
  async puts(s, list) { if (!list.length) return; if (!idb) { list.forEach(([k, v]) => mem[s].set(k, v)); return; } try { await tx(s, 'readwrite', o => { list.forEach(([k, v]) => o.put(v, k)); }); } catch (e) { if (s !== 'kv') unsaved.push([s, list]); S.saveError = true; say('full'); emit(); throw e; } },
  async del(s, keys) { if (!idb) { keys.forEach(k => mem[s].delete(k)); return; } return tx(s, 'readwrite', o => { keys.forEach(k => o.delete(k)); }); },
  async wipe(quiet) { for (const s of ['ops', 'kv', 'media']) { mem[s].clear(); if (idb) await tx(s, 'readwrite', o => o.clear()); } if (!quiet) tabs({ reload: 1 }); },
};

const unsaved = [];
/** Le téléphone était plein : on retente, pour ne rien perdre au prochain rechargement. */
async function retrySave() { if (!idb || !S.saveError) return; const l = unsaved.splice(0); S.saveError = false; for (const [s, x] of l) await db.puts(s, x).catch(() => { }); if (!S.saveError) KV.forEach(k => saveKV(k)); emit(); }

/* ——— plusieurs onglets ouverts : chacun prévient les autres, sinon le dernier qui écrit efface les clés ou les réglages des autres ——— */
const chan = (() => { try { return new BroadcastChannel('togevy'); } catch { return null; } })();
export const tabs = m => { if (chan && idb) try { chan.postMessage(m); } catch { } };
if (chan) chan.onmessage = ({ data: m }) => {
  if (!S.ready || !m) return; if (m.reload) return location.reload();
  if (m.forget) { delete S.ops[m.forget]; delete S.groups[m.forget]; say('forget', m.forget); return emit(); }
  if (m.ops) return void addOps(m.ops, true, true);
  if (KV.includes(m.k)) { const j = m.k === 'boxes' && S.boxes.DEMO && S.boxes.DEMO.join; S[m.k] = m.v; if (j && S.boxes.DEMO) S.boxes.DEMO.join = j; if (m.k === 'prefs') applyPrefs(); if (['keys', 'invites', 'pending', 'me'].includes(m.k)) say('keys'); emit(); }
};

/* ——— état ——— */
const PREFS = { lang: null, theme: 'auto', motion: true, sound: true, haptic: true, notif: {}, quiet: [22, 8], quietOn: true, digest: false, favTypes: null, lockHide: true, pingMute: false, shareName: true };
export const S = { ready: false, me: null, ident: null, prefs: { ...PREFS }, groups: {}, ops: {}, local: { read: {}, fav: {}, archived: {}, muted: {}, blocked: {}, hidden: {}, used: {}, saved: {}, notifs: [], last: 0, demo: false, onboarded: false }, widgets: [], drafts: {}, queue: [], keys: {}, asks: {}, invites: {}, pending: {}, boxes: {}, net: { up: 0, of: 0, peers: {}, seen: {} }, saveError: false };
const subs = new Set(); let ver = 0;
export const emit = () => { ver++; subs.forEach(f => f()); };
export const useStore = () => { useSyncExternalStore(f => (subs.add(f), () => subs.delete(f)), () => ver); return S; };
export const bus = new EventTarget();
const say = (k, detail) => bus.dispatchEvent(new CustomEvent(k, { detail }));
const KV = ['me', 'ident', 'prefs', 'local', 'widgets', 'drafts', 'queue', 'keys', 'invites', 'pending', 'boxes'];
export const saveKV = k => { const v = JSON.parse(JSON.stringify(S[k] ?? null)); tabs({ k, v }); return db.put('kv', k, v).catch(() => { }); };
export const setKV = (k, v) => { S[k] = v; saveKV(k); emit(); };
export function setLocal(f) { f(S.local); saveKV('local'); emit(); }
export function setPrefs(p) { S.prefs = { ...S.prefs, ...p }; applyPrefs(); saveKV('prefs'); emit(); }
export function applyPrefs() {
  const p = S.prefs; setLang(p.lang || ((navigator.language || 'fr').startsWith('fr') ? 'fr' : 'en')); fx.motion = p.motion; fx.sound = p.sound; fx.haptic = p.haptic;
  const h = document.documentElement; h.dataset.motion = p.motion ? 'on' : 'off';
  if (p.theme === 'auto') { if (h.dataset.mine) { delete h.dataset.theme; delete h.dataset.mine; } } else { h.dataset.theme = p.theme; h.dataset.mine = 1; }
}
export async function load() {
  idb = await openDb(); if (idb) idb.onversionchange = () => idb.close();
  for (const k of KV) { const v = await db.get('kv', k).catch(() => null); if (v != null) S[k] = k === 'prefs' ? { ...PREFS, ...v } : k === 'local' ? { ...S.local, ...v } : v; }
  applyPrefs();
  for (const o of await db.all('ops').catch(() => [])) (S.ops[o.g] = S.ops[o.g] || new Map()).set(o.id, o);
  Object.keys(S.ops).forEach(rebuild); S.ready = true; emit();
  try { navigator.storage && navigator.storage.persist && S.me && navigator.storage.persist(); } catch { }
}

/* ——— validation : tout ce qui arrive d'un autre téléphone passe ici ——— */
const str = (v, n = 400) => typeof v === 'string' ? v.slice(0, n) : '';
const num = (v, a = -1e15, b = 1e15) => { const n = Number(v); return Number.isFinite(n) ? clamp(n, a, b) : 0; };
const okId = v => typeof v === 'string' && /^[a-z0-9]{4,40}$/i.test(v);
const LONG = { text: 1200, desc: 1200, com: 600, q: 200 };
/** Nettoie le contenu d'un Moment : types simples, tailles bornées, adresses http(s) seulement. */
export function cleanData(d, depth = 0) {
  if (!d || typeof d !== 'object' || depth > 2) return {};
  const o = {};
  for (const [k, v] of Object.entries(d).slice(0, 40)) {
    if (!/^[a-z][a-z0-9]{0,15}$/i.test(k)) continue;
    if (k === 'url') o.url = safeUrl(str(v, 1500)); else if (/^(img|imgs|pic)$/.test(k)) o[k] = Array.isArray(v) ? v.filter(okId).slice(0, 6) : okId(v) ? v : '';
    else if (typeof v === 'string') o[k] = str(v, LONG[k] || 300); else if (typeof v === 'number') o[k] = num(v, -1e15, 1e15); else if (typeof v === 'boolean') o[k] = v;
    else if (Array.isArray(v)) o[k] = v.slice(0, 60).map(x => typeof x === 'string' ? str(x, 200) : typeof x === 'number' ? num(x) : cleanData(x, depth + 1));
    else if (v) o[k] = cleanData(v, depth + 1);
  }
  return o;
}
export const cleanAva = a => ({ shape: str(a && a.shape, 12), color: safeColor(a && a.color), face: str(a && a.face, 12), img: a && okId(a.img) ? a.img : '' });
const cleanGroup = p => { const o = {}; if ('name' in p) o.name = str(p.name, 40) || '…'; if ('desc' in p) o.desc = str(p.desc, 200); if ('color' in p) o.color = safeColor(p.color); if ('emoji' in p) o.emoji = str(p.emoji, 12); if ('shape' in p) o.shape = str(p.shape, 12); if ('kind' in p) o.kind = str(p.kind, 12); if ('img' in p) o.img = okId(p.img) ? p.img : ''; if ('pinAll' in p) o.pinAll = !!p.pinAll; if ('inviteAll' in p) o.inviteAll = !!p.inviteAll; if ('end' in p) o.end = p.end ? num(p.end) : null; return o; };
/** Une clé publique bien formée, ou rien : une clé abîmée ne doit pas bloquer le chiffrement des autres. */
export const okKey = k => k && typeof k.x === 'string' && typeof k.y === 'string' && /^[\w-]{42,44}$/.test(k.x) && /^[\w-]{42,44}$/.test(k.y) ? { kty: 'EC', crv: 'P-256', x: k.x, y: k.y } : null;
export const sameKey = (a, b) => !!a && !!b && a.x === b.x && a.y === b.y;
const cleanMember = m => ({ id: m.id, name: str(m.name, 30) || '?', user: str(m.user, 24), ava: cleanAva(m.ava), bio: str(m.bio, 140), pub: okKey(m.pub), enc: okKey(m.enc) });
export const validOp = o => !!(o && okId(o.id) && okId(o.g) && okId(o.by) && Number.isFinite(o.t) && o.t < Date.now() + 10 * MIN && typeof o.k === 'string' && JSON.stringify(o).length < 60000);

/* ——— le journal devient un état ——— */
const RANK = { owner: 3, admin: 2, member: 1 };
export const roleOf = (g, id) => { const m = g && g.members[id]; return m && !m.left ? m.role : null; };
export const isAdmin = (g, id = S.me && S.me.id) => (RANK[roleOf(g, id)] || 0) >= 2;
export const isOwner = (g, id = S.me && S.me.id) => roleOf(g, id) === 'owner';
export const canPin = g => !!g && (isAdmin(g) || (g.pinAll && !!roleOf(g, S.me.id)));
export const canInvite = g => !!g && (isAdmin(g) || (g.inviteAll && !!roleOf(g, S.me.id)));

function apply(g, o) {
  if (o.k === 'g.new') { if (g.id) return g; return { id: o.g, ...cleanGroup(o.p), at: o.t, demo: !!o.p.demo, owner: o.by, members: { [o.by]: { ...cleanMember({ ...o.p.me, id: o.by }), role: 'owner', at: o.t, since: 0 } }, moments: new Map(), keys: [], reports: [], deleted: false }; }
  if (!g.id || g.deleted) return g;
  const by = g.members[o.by], role = by && !by.left ? RANK[by.role] : 0; if (!role) return g;
  const p = o.p || {};
  switch (o.k) {
    case 'g.set': if (role >= 2) Object.assign(g, cleanGroup(p)); return g;
    case 'g.add': { const old = p.m && okId(p.m.id) && g.members[p.m.id]; if (old && old.pub && !sameKey(old.pub, p.m.pub)) return g; // une identité garde sa clé : personne ne revient sous le nom d'un autre
      if ((role >= 2 || g.inviteAll) && p.m && okId(p.m.id) && !(g.members[p.m.id] && !g.members[p.m.id].left)) g.members[p.m.id] = { ...cleanMember(p.m), role: 'member', at: o.t, since: p.hist ? 0 : o.t }; return g; }
    case 'g.key': if (role >= 2 && p.keys && typeof p.keys === 'object') g.keys.push({ id: o.id, t: o.t, by: o.by, to: Object.keys(p.keys) }); return g;
    case 'g.role': if (role === 3 && g.members[p.m] && p.m !== o.by && ['admin', 'member'].includes(p.role)) g.members[p.m].role = p.role; return g;
    case 'g.own': if (role === 3 && roleOf(g, p.m) && p.m !== o.by) { g.members[p.m].role = 'owner'; by.role = 'admin'; g.owner = p.m; } return g;
    case 'g.rm': { const m = g.members[p.m]; if (!m || m.left) return g; if (p.m === o.by ? (m.role !== 'owner' || Object.values(g.members).filter(x => !x.left).length === 1) : role > RANK[m.role]) m.left = o.t; return g; }
    case 'g.del': if (role === 3) { g.deleted = true; g.moments = new Map(); } return g;
    case 'u.set': Object.assign(by, { name: str(p.name, 30) || by.name, user: str(p.user, 24), bio: str(p.bio, 140), ava: cleanAva(p.ava) }); return g;
    case 'm.new': if (!g.moments.has(o.id) && TYPES[p.type]) g.moments.set(o.id, { id: o.id, g: o.g, by: o.by, at: o.t, type: p.type, d: cleanData(p.d), cap: str(p.cap, 300), bg: p.bg ? safeColor(p.bg, '') : '', exp: p.exp ? num(p.exp) : 0, rep: okId(p.rep) ? p.rep : '', re: {}, com: [], act: init(p.type) }); return g;
  }
  const m = g.moments.get(o.m); if (!m || m.gone) return g; const mine = m.by === o.by;
  switch (o.k) {
    case 'm.set': if (mine) { if (p.d) m.d = { ...m.d, ...cleanData(p.d) }; if ('cap' in p) m.cap = str(p.cap, 300); if ('bg' in p) m.bg = p.bg ? safeColor(p.bg, '') : ''; if ('exp' in p) m.exp = p.exp ? num(p.exp) : 0; m.edited = o.t; } break;
    case 'm.del': if (mine || role >= 2) g.moments.delete(o.m); break;
    case 'm.pin': if (role >= 2 || g.pinAll) m.pin = p.on ? o.t : 0; break;
    case 'm.re': if (p.r) m.re[o.by] = str(p.r, 10); else delete m.re[o.by]; m.reAt = o.t; break;
    case 'm.com': m.com.push({ id: o.id, by: o.by, at: o.t, text: str(p.text, 300), img: okId(p.img) ? p.img : '', ping: str(p.ping, 12) }); break;
    case 'm.comdel': m.com = m.com.filter(c => c.id !== p.c || (c.by !== o.by && role < 2)); break;
    case 'm.rep': g.reports.push({ m: o.m, by: o.by, at: o.t, why: str(p.why, 200) }); break;
    case 'm.act': if ((ACTS[m.type] || []).includes(p.a)) act(m, o, p, mine || role >= 2); break;
  }
  return g;
}
const init = t => ({ poll: { votes: {}, opts: [], closed: 0 }, event: { rsvp: {} }, goal: { log: [] }, question: { ans: {} }, challenge: { log: [], done: {}, in: {} }, reco: { st: {} }, list: { items: {} }, mosaic: { pics: {} } })[t] || {};
function act(m, o, p, boss) {
  const a = m.act, by = o.by, d = m.d;
  switch (p.a) {
    case 'vote': { if (a.closed || (d.until && o.t > d.until) || (a.votes[by] && !d.change)) return; const ids = [...(d.opts || []), ...a.opts].map(x => x.id); const v = uniq((p.v || []).filter(x => ids.includes(x))).slice(0, d.multi ? 30 : 1); if (v.length) a.votes[by] = v; else delete a.votes[by]; return; }
    case 'opt': if (d.add && !a.closed && a.opts.length < 20 && str(p.text, 80)) a.opts.push({ id: o.id, t: str(p.text, 80), at: num(p.at), by }); return;
    case 'close': if (boss) a.closed = p.on === false ? 0 : o.t; return;
    case 'rsvp': if (d.until && o.t > d.until) return; if (p.v === 'yes' && d.max && a.rsvp[by] !== 'yes' && Object.values(a.rsvp).filter(v => v === 'yes').length >= d.max) return; if (['yes', 'maybe', 'no'].includes(p.v)) a.rsvp[by] = p.v; else delete a.rsvp[by]; return;
    case 'add': if (d.solo && !boss) return; a.log.push({ id: o.id, by, n: num(p.n, -1e9, 1e9), at: o.t }); return;
    case 'undo': a.log = a.log.filter(x => x.id !== p.i || (x.by !== by && !boss)); return;
    case 'ans': if (str(p.text, 300)) a.ans[by] = { text: str(p.text, 300), at: o.t }; else delete a.ans[by]; return;
    case 'join': if (p.on) a.in[by] = 1; else delete a.in[by]; return;
    case 'prog': a.in[by] = 1; a.log.push({ id: o.id, by, n: num(p.n, -1e9, 1e9), at: o.t }); return;
    case 'done': a.in[by] = 1; if (p.on) a.done[by] = o.t; else delete a.done[by]; return;
    case 'st': a.st[by] = { s: (p.s || []).filter(x => typeof x === 'string').slice(0, 5), note: num(p.note, 0, 5), com: str(p.com, 200) }; return;
    case 'item': { const i = okId(p.i) ? p.i : o.id, was = a.items[i]; if (was ? (was.by !== by && !boss && d.locked) : (d.locked && !boss)) return; if (!str(p.text, 120)) return; a.items[i] = { ...(was || { by, at: o.t, done: '' }), text: str(p.text, 120) }; return; }
    case 'chk': if (a.items[p.i]) a.items[p.i] = { ...a.items[p.i], done: p.on ? by : '' }; return;
    case 'del': if (a.items[p.i] && (!d.locked || boss || a.items[p.i].by === by)) delete a.items[p.i]; return;
    case 'pic': if (okId(p.img)) a.pics[by] = { img: p.img, at: o.t }; else delete a.pics[by]; return;
  }
}
const sorted = m => [...m.values()].sort((a, b) => a.t - b.t || (a.id < b.id ? -1 : 1));
export function rebuild(gid) {
  let g = {}, last = 0; for (const o of sorted(S.ops[gid] || new Map())) { try { g = apply(g, o); } catch (e) { console.error('op', o.k, e); } last = o.t; }
  if (g.id) { g.last = last; S.groups[gid] = g; } else delete S.groups[gid];
}
/** Les Moments supprimés le sont vraiment : le contenu quitte aussi le journal de ce téléphone. */
function scrub(gid, o) {
  const M = S.ops[gid], hit = [];
  for (const x of M.values()) if (o.k === 'm.del' ? (x.id === o.m || x.m === o.m) && x.id !== o.id && x.k !== 'm.del' : o.k === 'g.del' ? x.k.startsWith('m.') : false) hit.push(x);
  if (!hit.length) return; hit.forEach(x => M.delete(x.id)); db.del('ops', hit.map(x => x.id)).catch(() => { }); setTimeout(sweepMedia, 1500);
}
/** Un Moment à durée limitée est vraiment effacé d'ici à l'échéance : contenu, réponses, avis et images. */
function purge() {
  const n = Date.now(), dead = []; for (const g of Object.values(S.groups)) for (const m of g.moments.values()) if (m.exp && m.exp <= n) dead.push(m); if (!dead.length) return; const ids = new Set(dead.map(m => m.id)), out = [];
  for (const gid of new Set(dead.map(m => m.g))) { const M = S.ops[gid]; for (const o of [...M.values()]) if (ids.has(o.id) || ids.has(o.m)) { M.delete(o.id); out.push(o.id); } rebuild(gid); }
  setLocal(l => { l.purged = Object.fromEntries(Object.entries(l.purged || {}).filter(([, t]) => t > n - 60 * DAY)); ids.forEach(i => { l.purged[i] = n; for (const k of ['fav', 'saved', 'read', 'hidden']) delete l[k][i]; }); l.notifs = l.notifs.filter(x => !ids.has(x.m)); });
  db.del('ops', out).catch(() => { }); setTimeout(() => sweepMedia().catch(() => { }), 200);
}
let clock = 0;
export const now = () => (clock = Math.max(Date.now(), clock + 1));
const delOf = (M, id) => { for (const x of M.values()) if (x.k === 'm.del' && x.m === id) return x; };
/** Ajoute des événements (les miens ou ceux reçus). Renvoie ceux qui sont nouveaux. `tab` : ils viennent d'un autre onglet, déjà rangés. */
export function addOps(list, remote, tab) {
  const fresh = [], touched = new Set();
  for (const o of list) {
    const M = S.ops[o.g] = S.ops[o.g] || new Map(); if (M.has(o.id)) continue;
    if (S.local.purged && (S.local.purged[o.id] || S.local.purged[o.m])) continue; // sa durée est finie : il ne revient pas
    if (o.m && o.k !== 'm.del' && !M.has(o.m) && delOf(M, o.m)) continue; // la suite d'un Moment déjà effacé ici
    M.set(o.id, o); fresh.push(o); const g = S.groups[o.g];
    if (g && o.t > (g.last || 0) && !touched.has(o.g)) { try { apply(g, o); g.last = o.t; } catch (e) { console.error(e); } } else touched.add(o.g);
    clock = Math.max(clock, o.t);
  }
  touched.forEach(rebuild); if (!fresh.length) return fresh;
  if (!tab) { db.puts('ops', fresh.map(o => [o.id, o])).catch(() => { }); tabs({ ops: fresh }); }
  // On n'efface que si la suppression a vraiment eu lieu : un « supprimer » sans en avoir le droit ne touche à rien.
  for (const o of fresh) { const g = S.groups[o.g], M = S.ops[o.g]; if (!g) continue; if (g.deleted) scrub(o.g, { k: 'g.del' }); else if (o.k === 'm.del' ? !g.moments.has(o.m) : o.k === 'm.new' && !g.moments.has(o.id)) { const d = o.k === 'm.del' ? o : delOf(M, o.id); if (d) scrub(o.g, d); } }
  if (remote && !tab) fresh.forEach(o => { try { notifyFrom(o); } catch (e) { console.warn('avis', o.k, e); } });
  say('ops', { ops: fresh, remote: !!remote }); emit(); return fresh;
}
/** Crée un événement signé de moi. */
export function op(g, k, p, m) { const o = { id: uid('o'), g, by: S.me.id, t: now(), k, p }; if (m) o.m = m; addOps([o]); return o; }
const asOp = (by, t, g, k, p, m) => ({ id: uid('o'), g, by, t, k, p, ...(m ? { m } : {}) });
export { asOp };

/* ——— gestes ——— */
export const card = () => { const m = S.me; return { id: m.id, name: m.name, user: m.user, bio: m.bio, ava: m.ava, pub: S.ident && S.ident.pub, enc: S.ident && S.ident.encPub }; };
export function setMe(p) { S.me = { ...S.me, ...p }; saveKV('me'); for (const g of myGroups(true)) op(g.id, 'u.set', { name: S.me.name, user: S.me.user, bio: S.me.bio, ava: S.me.ava }); emit(); }
export function createGroup(p) { const id = uid('g'); op(id, 'g.new', { pinAll: true, inviteAll: false, ...p, me: card() }); return id; }
/** Publie le même contenu dans plusieurs groupes : une copie indépendante par groupe, sans aucun lien visible entre elles.
    `items` : les lignes d'une liste. Celui qui propose une sortie ou un défi y participe d'office. */
export function publish({ groups, type, d, cap, bg, exp, rep, items }) {
  const out = groups.map(g => { const id = op(g, 'm.new', { type, d, cap, bg, exp, rep }).id; if (type === 'list') (items || []).forEach(text => op(g, 'm.act', { a: 'item', text }, id)); if (type === 'event') op(g, 'm.act', { a: 'rsvp', v: 'yes' }, id); if (type === 'challenge') op(g, 'm.act', { a: 'join', on: true }, id); return id; });
  setLocal(l => { l.used[type] = (l.used[type] || 0) + 1; }); return out;
}
export const setMoment = (m, p) => op(m.g, 'm.set', p, m.id);
export const delMoment = m => op(m.g, 'm.del', {}, m.id);
export const pinMoment = (m, on) => op(m.g, 'm.pin', { on }, m.id);
export const react = (m, r) => op(m.g, 'm.re', { r: m.re[S.me.id] === r ? null : r }, m.id);
export const comment = (m, p) => op(m.g, 'm.com', p, m.id);
export const actOn = (m, a, p) => op(m.g, 'm.act', { a, ...p }, m.id);
export const toggleFav = m => setLocal(l => { if (l.fav[m.id]) delete l.fav[m.id]; else l.fav[m.id] = Date.now(); });
export const markRead = ids => { const n = ids.filter(i => !S.local.read[i]); if (n.length) setLocal(l => n.forEach(i => l.read[i] = 1)); };

/* ——— lectures ——— */
const alive = m => (!m.exp || m.exp > Date.now()) && !S.local.blocked[m.by] && !S.local.hidden[m.id];
export const myGroups = all => Object.values(S.groups).filter(g => !g.deleted && S.me && roleOf(g, S.me.id) && (all || !S.local.archived[g.id])).sort((a, b) => lastAt(b) - lastAt(a));
const lastAt = g => Math.max(g.at, ...[...g.moments.values()].map(m => m.at));
export const groupMoments = g => [...g.moments.values()].filter(alive).sort((a, b) => b.at - a.at);
export const allMoments = o => myGroups(o && o.archived).flatMap(groupMoments).sort((a, b) => b.at - a.at);
export const findMoment = id => { for (const g of Object.values(S.groups)) { const m = g.moments && g.moments.get(id); if (m) return m; } return null; };
export const active = g => Object.values(g.members).filter(m => !m.left);
export const person = (gid, id) => { const g = S.groups[gid], m = g && g.members[id]; return m || { id, name: '?', ava: {} }; };
export const isMe = id => S.me && id === S.me.id;
export const nameOf = (gid, id) => isMe(id) ? L('Toi', 'You') : person(gid, id).name;
export const unread = m => !isMe(m.by) && !S.local.read[m.id];
export const contacts = () => { const o = {}; for (const g of myGroups(true)) for (const m of active(g)) if (!isMe(m.id)) (o[m.id] = o[m.id] || { ...m, groups: [] }).groups.push(g.id); return Object.values(o).sort((a, b) => a.name.localeCompare(b.name)); };
export const latestMood = id => { let b = null; for (const g of Object.values(S.groups)) if (g.moments) for (const m of g.moments.values()) if (m.type === 'mood' && m.by === id && Date.now() - m.at < DAY * 1.5 && (!b || m.at > b.at)) b = m; return b; };
export const pollOpts = m => [...(m.d.opts || []), ...m.act.opts];
export const pollClosed = m => !!m.act.closed || !!(m.d.until && m.d.until < Date.now());
export const total = log => log.reduce((s, x) => s + x.n, 0);
export const isSealed = m => m.type === 'capsule' && m.d.open > Date.now() && !isMe(m.by);
export const upcoming = () => allMoments().filter(m => (m.type === 'event' || m.type === 'countdown') && m.d.at > Date.now() - 3 * 36e5).sort((a, b) => a.d.at - b.d.at);
export const daily = g => groupMoments(g).find(m => m.type === 'mosaic' && dayStart(m.at) === dayStart(Date.now()));

/* ——— notifications : dans l'appli, et sur l'écran quand elle est ouverte en arrière-plan ——— */
export const quietNow = () => { const p = S.prefs; if (!p.quietOn) return false; const h = new Date().getHours(), [a, b] = p.quiet; return a > b ? h >= a || h < b : h >= a && h < b; };
export function notify(kind, gid, text, m) {
  if (S.prefs.notif[kind] === false) return; const mu = S.local.muted[gid]; if (mu && (mu === 1 || mu > Date.now())) return; if (kind === 'ping' && S.prefs.pingMute) return;
  const n = { id: uid('n'), kind, g: gid, m, text, at: Date.now(), seen: false }; setLocal(l => { l.notifs = [n, ...l.notifs].slice(0, 80); }); say('notif', n);
  if (!quietNow() && document.hidden) { const hide = S.prefs.lockHide; popup(!hide && S.groups[gid] ? S.groups[gid].name : 'Togevy', hide ? L('Il y a du nouveau pour toi', 'Something new for you') : text, n.id); }
}
/** Avis du système. Les navigateurs de téléphone exigent de passer par le service worker ; ailleurs, l'ancienne méthode suffit.
    Renvoie faux, et le note pour les réglages, si aucune des deux ne marche. */
export async function popup(title, body, tag) {
  if (!window.Notification || Notification.permission !== 'granted') return false; const o = { body, tag, icon: 'icons/icon-192.png' }; let ok = false;
  try { const r = navigator.serviceWorker && await navigator.serviceWorker.getRegistration(); if (r && r.active && r.showNotification) { await r.showNotification(title, o); ok = true; } } catch { }
  if (!ok) try { const x = new Notification(title, o); x.onclick = () => { try { window.focus(); x.close(); } catch { } }; ok = true; } catch { }
  if (!!S.local.popKo === ok) setLocal(l => { l.popKo = !ok; }); return ok;
}
function notifyFrom(o) {
  const g = S.groups[o.g]; if (!g || g.deleted || isMe(o.by) || S.local.blocked[o.by] || Date.now() - o.t > 3 * DAY) return; const who = person(o.g, o.by).name, m = o.m && g.moments.get(o.m), mine = m && isMe(m.by);
  if (o.k === 'm.new') { const M = g.moments.get(o.id); if (!M || (M.exp && M.exp <= Date.now())) return; const T = L(...TYPES[M.type].n).toLowerCase(); if (M.type === 'ping') { notify('ping', o.g, L(`Ptite attention de ${who}`, `${who} is thinking of you`), M.id); say('ping', M); } else notify(M.type === 'poll' ? 'poll' : M.type === 'event' ? 'event' : 'moment', o.g, M.type === 'event' ? L(`${who} : on se capte ? ${M.d.title}`, `${who}: you around? ${M.d.title}`) : ['reco', 'place', 'music', 'link'].includes(M.type) ? L(`Ptite reco de ${who}`, `${who} says: try this`) : `${who} · ${T}`, M.id); }
  else if (o.k === 'm.re' && mine && o.p.r) notify('react', o.g, L(`${who} a réagi à ton Moment`, `${who} reacted to your Moment`), m.id);
  else if (o.k === 'm.com' && mine) notify('reply', o.g, L(`${who} t’a répondu`, `${who} replied`), m.id);
  else if (o.k === 'g.add' && !isMe(o.p.m.id) && g.members[o.p.m.id] && g.members[o.p.m.id].at === o.t) notify('group', o.g, L(`${o.p.m.name} rejoint ${g.name}`, `${o.p.m.name} joined ${g.name}`));
  else if (o.k === 'm.act' && m && mine && o.p.a === 'rsvp' && o.p.v === 'yes') notify('event', o.g, L(`${who} vient : ${m.d.title}`, `${who} is coming: ${m.d.title}`), m.id);
  else if (o.k === 'm.act' && m && o.p.a === 'add' && m.type === 'goal' && m.d.target && total(m.act.log) >= m.d.target && total(m.act.log) - o.p.n < m.d.target) notify('goal', o.g, L(`Objectif atteint : ${m.d.title}`, `Goal reached: ${m.d.title}`), m.id);
}
/** Toutes les 30 s : capsules qui s'ouvrent, sorties qui approchent, sondages finis, publications programmées, groupes temporaires. */
export function tick() {
  purge(); const n = Date.now(), done = S.local.done = S.local.done || {}, once = (k, f) => { if (!done[k]) { done[k] = n; saveKV('local'); f(); } };
  for (const m of allMoments()) {
    if (m.type === 'capsule' && m.d.open <= n && n - m.d.open < 7 * DAY && m.at < m.d.open) once('c' + m.id, () => notify('capsule', m.g, L('Une capsule vient de s’ouvrir', 'A capsule just opened'), m.id));
    if (m.type === 'event' && m.d.at > n && m.d.at - n < DAY && m.act.rsvp[S.me.id] !== 'no') once('e' + m.id, () => notify('event', m.g, L(`Bientôt : ${m.d.title}`, `Coming up: ${m.d.title}`), m.id));
    if (m.type === 'poll' && pollClosed(m) && m.d.until && n - m.d.until < 2 * DAY) once('p' + m.id, () => notify('poll', m.g, L(`Vote terminé : ${m.d.q}`, `Poll closed: ${m.d.q}`), m.id));
  }
  for (const g of myGroups()) if (g.end && g.end < n) once('g' + g.id + g.end, () => setLocal(l => { l.archived[g.id] = 1; })); // une seule fois : on peut le ressortir ensuite
  retrySave(); return S.queue.some(q => q.when <= n) ? (navigator.locks ? navigator.locks.request('togevy-envoi', flushQueue) : flushQueue()) : Promise.resolve();
}
/** Envoie ce qui était programmé, une seule fois même avec plusieurs onglets ouverts. */
async function flushQueue() {
  const n = Date.now(), saved = idb && !S.saveError ? await db.get('kv', 'queue').catch(() => null) : null, due = S.queue.filter(q => q.when <= n && (!saved || saved.some(x => x.id === q.id)));
  S.queue = S.queue.filter(q => q.when > n); await saveKV('queue');
  due.forEach(q => publish({ ...q.p, exp: q.p.exp ? q.p.exp + (n - q.when) : 0, groups: q.p.groups.filter(g => S.groups[g] && roleOf(S.groups[g], S.me.id)) }));
}

/* ——— images ——— */
const urls = new Map(), loading = new Set();
export function mediaUrl(id) {
  if (!id) return ''; if (urls.has(id)) return urls.get(id);
  if (!loading.has(id)) { loading.add(id); db.get('media', id).then(b => { loading.delete(id); if (b) { urls.set(id, URL.createObjectURL(b)); emit(); } else say('want', id); }).catch(() => loading.delete(id)); }
  return '';
}
export async function putMedia(blob, id) {
  if (!id) { const buf = await blob.arrayBuffer(); if (crypto.subtle) id = 'p' + Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', buf)).slice(0, 12), b => b.toString(16).padStart(2, '0')).join(''); else id = uid('p'); }
  await db.put('media', id, blob); if (!urls.has(id)) urls.set(id, URL.createObjectURL(blob)); loading.delete(id); emit(); return id;
}
const idsIn = (o, out) => { if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) { if (/^(img|imgs|pic)$/.test(k)) (Array.isArray(v) ? v : [v]).forEach(x => x && out.add(x)); else if (typeof v === 'object') idsIn(v, out); } return out; };
export const mediaOf = ops => { const s = new Set(); ops.forEach(o => idsIn(o.p, s)); return s; };
/** Efface les images que plus rien n'utilise. */
export async function sweepMedia() { const keep = idsIn(S.me, new Set()); for (const M of Object.values(S.ops)) for (const x of mediaOf([...M.values()])) keep.add(x); idsIn(S.drafts, keep); S.queue.forEach(q => idsIn(q, keep)); const dead = (await db.keys('media')).filter(k => !keep.has(k)); if (dead.length) { await db.del('media', dead); dead.forEach(k => { const u = urls.get(k); if (u) URL.revokeObjectURL(u); urls.delete(k); }); } }
/** Quitte ce téléphone : retire un groupe et ses données locales. */
export async function forget(gid) { const M = S.ops[gid]; if (M) await db.del('ops', [...M.keys()]); delete S.ops[gid]; delete S.groups[gid]; delete S.keys[gid]; saveKV('keys'); for (const k of Object.keys(S.invites)) if (S.invites[k].g === gid) delete S.invites[k]; saveKV('invites'); S.widgets = S.widgets.map(w => ({ ...w, groups: w.groups.filter(x => x !== gid) })); saveKV('widgets'); tabs({ forget: gid }); say('forget', gid); emit(); await sweepMedia(); }

/* ——— sauvegarde ——— */
const b64 = b => new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); });
export async function exportAll() { const media = {}; for (const k of await db.keys('media')) media[k] = await b64(await db.get('media', k)); const kv = {}; KV.forEach(k => kv[k] = S[k]); return JSON.stringify({ app: 'togevy', v: 1, at: new Date().toISOString(), kv, ops: Object.values(S.ops).flatMap(m => [...m.values()]), media }); }
export async function importAll(text) {
  const j = JSON.parse(text); if (!j || j.app !== 'togevy' || !j.kv || !j.kv.me || !okId(j.kv.me.id) || !Array.isArray(j.ops)) throw new Error('format');
  const ops = j.ops.filter(validOp), media = []; for (const [k, v] of Object.entries(j.media || {})) if (okId(k) && /^data:image\/(png|jpeg|webp);base64,/.test(v)) media.push([k, await (async () => { const [h, c] = v.split(','), bin = atob(c); return new Blob([Uint8Array.from(bin, x => x.charCodeAt(0))], { type: h.slice(5, h.indexOf(';')) }); })()]);
  await db.wipe(true); await db.puts('kv', KV.filter(k => j.kv[k] != null).map(k => [k, j.kv[k]])); await db.puts('ops', ops.map(o => [o.id, o])); await db.puts('media', media); tabs({ reload: 1 });
}
