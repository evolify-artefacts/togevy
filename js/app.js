/* Togevy : démarrage, accueil des nouveaux, barre de navigation, grands moments. */
import { html, createRoot, useState, useEffect, cx, L, uid, setLang, getLang, pop, buzz, calm, dayKey, inClaude, clamp, VERSION } from './lib.js';
import { S, load, useStore, setKV, setLocal, setMe, setPrefs, saveKV, tick, bus, allMoments, unread, myGroups, createGroup, publish, isMe, emit } from './store.js';
import { N, useNav, go, open, push, back, viewOf, toast, flash, Btn, IconBtn, Field, Seg, Ava, Who } from './ui.js';
import { Icon, Duo, Word, Blob, LIME, PINK, COLORS, SHAPE_KEYS } from './art.js';
import { ping, modeOf } from './types.js';
import { Face, draft } from './face.js';
import './moment.js'; import './editor.js'; import './compose.js';
import { Home, Aside } from './home.js';
import { Groups } from './groups.js';
import { Memories } from './memories.js';
import { Profile } from './profile.js';
import * as Y from './sync.js';

const TABS = [['home', 'home', 'Accueil', 'Home'], ['groups', 'groups', 'Groupes', 'Groups'], null, ['memories', 'memories', 'Souvenirs', 'Memories'], ['me', 'profile', 'Profil', 'Profile']];
const PAGES = { home: Home, groups: Groups, memories: Memories, me: Profile };
function Bar() {
  const nav = useNav(), s = useStore(), wait = Object.keys(s.asks).length + Object.keys(s.boxes).length;
  return html`<nav className="bar" aria-label=${L('Navigation', 'Navigation')}>${TABS.map(t => t ? html`<button type="button" key=${t[0]} className=${nav.tab === t[0] ? 'on' : ''} aria-current=${nav.tab === t[0] ? 'page' : undefined} aria-label=${L(t[2], t[3])} onClick=${() => { buzz(8); go(t[0]); }}><${Icon} n=${t[1]} s=${25}/><span>${L(t[2], t[3])}</span>${t[0] === 'groups' && wait ? html`<i className="dot">${wait}</i>` : ''}</button>` : html`<button type="button" key="new" className="make" aria-label=${L('Partager un Moment', 'Share a Moment')} onClick=${() => { buzz(12); pop(); open('create'); }}><${Icon} n="plus" s=${28} w=${2.6}/></button>`)}</nav>`;
}
const SPARK = Array.from({ length: 18 }, (_, i) => ({ x: Math.cos(i * 2.4) * (26 + i * 2.2), y: Math.sin(i * 2.4) * (26 + i * 2.2), c: [LIME, PINK, '#FFFFFF'][i % 3], r: i * 47 % 90 - 45 }));
/** Un grand moment, toujours sur fond noir : le Duo pour ce qui se passe entre deux personnes, la tuile pour un Moment qui part. */
function Flash() {
  const { flash: f } = useNav(); if (!f) return null; const p = f.ping && ping(f.ping), mo = p && modeOf('ping');
  return html`<div className="flash night" key=${f.id} role="status" onClick=${() => { N.flash = null; emit(); }}>${f.party && !calm() ? html`<div className="conf" aria-hidden="true">${SPARK.map((s, i) => html`<i key=${i} style=${{ '--x': s.x + 'vmin', '--y': s.y + 'vmin', '--r': s.r + 'deg', background: s.c }}></i>`)}</div>` : ''}<div className="fin2">${f.moment ? html`<div className=${'fly s' + f.sz}><${Face} m=${f.moment} sz=${f.sz}/></div>` : html`<${Duo} mood=${p ? p[1] : f.mood || 'fete'} size=${300} className="meet"/>`}${p ? html`<span className="gtag" style=${{ background: mo.c }}><${Icon} n="ping" s=${17}/>${L(...mo.n)}</span>` : ''}<h2>${p ? L(p[2], p[3]) : f.title}</h2>${f.text ? html`<p>${f.who ? html`<${Who} g=${f.who.g} id=${f.who.id} size=${34} live=${false}/>` : ''}${f.text}</p>` : p ? html`<p>${L('C’est parti', 'On its way')}</p>` : ''}</div></div>`;
}
function Layers() { const { layers } = useNav(); return layers.map((l, i) => { const V = viewOf(l.v); return V ? html`<div key=${l.id} className="lay" inert=${i < layers.length - 1 ? '' : undefined}><${V} ...${l.p}/></div>` : null; }); }
function Toast() { const { toast: t } = useNav(); return html`<div className="toasts" aria-live="polite">${t ? html`<div className="toast" key=${t.id}><span>${t.text}</span>${t.act ? html`<button type="button" onClick=${() => { t.do(); N.toast = null; emit(); }}>${t.act}</button>` : ''}</div>` : ''}</div>`; }

/* ——— accueil des nouveaux : trois écrans courts, toujours sur fond noir ——— */
const LOOKS = Array.from({ length: 11 }, (_, i) => ({ shape: SHAPE_KEYS[i % 8], color: COLORS[(i * 4 + 1) % 11], face: ['heureux', 'sortir', 'detendu', 'rire', 'excite'][i % 5], img: '' }));
/** Ce que les proches reçoivent, montré avant d'expliquer : de vraies tuiles, tenues à bout de bras par Tog et Evy. */
const Vitrine = () => html`<div className="vitrine" aria-hidden="true"><i className="v1"><${Face} m=${draft('mood', { mood: 'motive' })} sz="S"/></i><i className="v2"><img src="images/demo/mer.jpg" alt=""/></i><i className="v3"><${Face} m=${draft('note', { text: L('Tu viens ?', 'You in?') }, { bg: '#BDE8D0' })} sz="S"/></i></div>`;
function Onboard({ invite }) {
  const [st, setSt] = useState(0), [name, setName] = useState(''), [a, setA] = useState(LOOKS[0]), [busy, setBusy] = useState(false), from = invite && invite.prev && invite.prev.from;
  const me = n => { setKV('me', { id: uid('u'), name: (n || name).trim() || L('Moi', 'Me'), user: '', bio: '', ava: a, at: Date.now() }); };
  const end = () => setLocal(l => l.onboarded = true);
  const demo = async () => { setBusy(true); me(name || L('Toi', 'You')); try { const { seedDemo } = await import('./demo.js'); await seedDemo(); } catch (e) { console.error(e); } end(); };
  const real = async then => { me(); await Y.ensureIdent().catch(() => { }); end(); if (then) setTimeout(() => open(...then), 120); };
  const look = html`<${Btn} kind="ghost wide" disabled=${busy} onClick=${demo}>${busy ? L('Un instant…', 'One moment…') : L('Juste regarder, avec des amis fictifs', 'Just look, with made-up friends')}<//>`;
  const langs = html`<div className="lang"><${Seg} label="Langue / Language" value=${getLang()} onChange=${v => setPrefs({ lang: v })} list=${[['fr', 'FR'], ['en', 'EN']]}/></div>`, head = html`<header><${IconBtn} n="back" label=${L('Retour', 'Back')} onClick=${() => setSt(st - 1)}/>${langs}</header>`;
  if (st === 0) return html`<div className="onb o1"><header><span></span>${langs}</header><div className="art"><${Vitrine}/><${Duo} mood="ensemble" size=${360} className="meet"/></div><div className="say"><${Word} h=${54}/><h1>${invite ? L(`${from || 'Quelqu’un'} t’attend.`, `${from || 'Someone'} is waiting for you.`) : L('Ensemble, chaque jour.', 'Together, every day.')}</h1><p>${L('Une photo, une humeur, un petit signe : tes proches le voient, et personne d’autre.', 'A photo, a mood, a little sign: your people see it, and nobody else.')}</p></div><footer><${Btn} kind="main wide" onClick=${() => { pop('join'); setSt(1); }}>${L('Commencer', 'Get started')}<//>${invite ? '' : look}</footer></div>`;
  if (st === 1) return html`<form className="onb o2" onSubmit=${e => { e.preventDefault(); if (name.trim()) invite ? real(['join', invite]) : setSt(2); }}>${head}<div className="mid"><h1>${L('On te reconnaît comment ?', 'How will they spot you?')}</h1><div className="look"><${Ava} a=${a} size=${132}/></div><div className="looks" role="group" aria-label=${L('Ton visage', 'Your face')}><button type="button" className=${cx('ph', a.img && 'on')} aria-label=${a.img ? L('Changer la photo', 'Change photo') : L('Mettre une photo', 'Use a photo')} onClick=${() => open('pickPhoto', { title: L('Ta photo de profil', 'Your profile photo'), done: id => setA(x => ({ ...x, img: id })) })}><${Icon} n="photo" s=${23}/></button>${LOOKS.map((x, i) => html`<button type="button" key=${i} className=${!a.img && a.shape === x.shape && a.color === x.color ? 'on' : ''} aria-pressed=${!a.img && a.shape === x.shape && a.color === x.color} aria-label=${L('Petit widget ', 'Little widget ') + (i + 1)} onClick=${() => { buzz(6); setA(x); }}><${Blob} shape=${x.shape} color=${x.color} face=${x.face} size=${42}/></button>`)}</div><${Field} id="ob-name" label=${L('Ton prénom', 'Your first name')} value=${name} max=${30} autoComplete="given-name" onChange=${setName}/></div><footer><${Btn} type="submit" kind="main wide" disabled=${!name.trim()}>${L('C’est moi', 'That’s me')}<//></footer></form>`;
  return html`<div className="onb o3">${head}<div className="mid"><h1>${L(`${name.trim()}, avec qui ?`, `${name.trim()}, who with?`)}</h1><button type="button" className="way first" onClick=${() => real(['newGroup'])}><${Duo} mood="retrouvailles" size=${250}/><span><b>${L('Je crée un groupe', 'I’ll create a group')}</b><small>${L('À deux, entre amis, en famille', 'Two of you, friends, family')}</small></span></button><button type="button" className="way" onClick=${() => real(['join'])}><${Icon} n="link" s=${24}/><span><b>${L('On m’a invité', 'I was invited')}</b><small>${L('J’ai un lien ou un code', 'I have a link or code')}</small></span><${Icon} n="next" s=${20}/></button></div><footer>${look}</footer></div>`;
}
let invited = null;
function App() {
  const s = useStore(), nav = useNav();
  if (!s.ready) return null; if (!s.me || !s.local.onboarded) return html`<div className="night"><${Onboard} invite=${invited}/><${Layers}/><${Toast}/></div>`;
  const P = PAGES[nav.tab] || Home, top = nav.layers.length; document.documentElement.dataset.tab = nav.tab || 'home';
  return html`<div className="app"><div className="under" inert=${top ? '' : undefined}><${Bar}/><main><div className="mainin"><${P}/></div></main><${Aside}/></div><${Layers}/><${Flash}/><${Toast}/></div>`;
}
/* ——— démarrage ——— */
const readHash = () => { if (location.hash.startsWith('#join=')) { invited = Y.readInvite(location.hash); try { history.replaceState(null, '', location.pathname); } catch { } if (S.me && S.local.onboarded && invited) { const i = invited; invited = null; setTimeout(() => open('join', i), 150); } return; } const t = location.hash.slice(1); if (PAGES[t]) { N.tab = t; } };
bus.addEventListener('joined', e => { const g = S.groups[e.detail]; pop('join'); buzz([14, 60, 20]); flash({ mood: 'connecte', title: L('Vous êtes reliés', 'You’re connected'), text: g.name, ms: 2400 }); setTimeout(() => push('group', { id: g.id }), 2100); });
bus.addEventListener('ping', e => { const m = e.detail; if (Date.now() - m.at < 60000 && !document.hidden && S.local.onboarded && !S.local.muted[m.g]) { pop('ping'); buzz([12, 60, 18]); flash({ ping: m.d.p, who: { g: m.g, id: m.by }, text: S.groups[m.g].members[m.by].name, ms: 2400 }); } });
bus.addEventListener('notif', e => { if (!document.hidden && e.detail.kind !== 'ping' && !(e.detail.at < Date.now() - 60000) && !window.togevySeeding) toast(e.detail.text); });
/* Rangement impossible : on le dit clairement, et on le garde dans « Quoi de neuf ». */
let told = 0; bus.addEventListener('full', () => { if (Date.now() - told < 20000) return; told = Date.now(); const text = L('Ton téléphone n’a plus de place : les derniers Moments ne sont pas enregistrés. Libère de la place sans fermer Togevy.', 'Your phone is out of space: the latest Moments aren’t saved. Free some up without closing Togevy.'); setTimeout(() => { S.local.notifs = [{ id: uid('n'), kind: 'group', text, at: Date.now(), seen: false }, ...S.local.notifs.filter(n => n.text !== text)]; toast(text, { act: L('Sauvegarder', 'Back up'), do: () => push('settings') }); }, 1500); });
function digest() { if (!S.prefs.digest || !S.me) return; const k = dayKey(Date.now()); if (S.local.digest === k) return; const n = allMoments().filter(unread).length; setLocal(l => l.digest = k); if (n) toast(L(`${n} Moment${n > 1 ? 's' : ''} depuis ta dernière visite`, `${n} Moment${n > 1 ? 's' : ''} since your last visit`)); }
const badge = () => { try { const n = allMoments().filter(unread).length; navigator.setAppBadge && (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()); } catch { } };
addEventListener('unhandledrejection', e => console.error('promesse', e.reason && e.reason.stack || e.reason));
(async () => {
  await load(); readHash(); addEventListener('hashchange', () => { readHash(); emit(); });
  createRoot(document.getElementById('root')).render(html`<${App}/>`);
  if (Object.values(S.groups).some(g => g.demo) || S.boxes.DEMO) { const d = await import('./demo.js'); d.wire(); emit(); }
  Y.start().catch(e => console.error(e)); if (S.me) { tick(); digest(); badge(); } setInterval(() => { if (S.me) { tick(); badge(); } }, 30000);
  if ('serviceWorker' in navigator && location.protocol === 'https:' && !inClaude()) navigator.serviceWorker.register('sw.js').catch(() => { });
})();
window.TOGEVY = { S, N, VERSION };
