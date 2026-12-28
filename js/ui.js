/* Togevy : pièces d'interface partagées, et la navigation (onglets, écrans, panneaux). */
import { html, useState, useEffect, useRef, useSyncExternalStore, cx, L, buzz, pop, calm } from './lib.js';
import { Blob, Icon, Duo, COLORS, SHAPE_KEYS } from './art.js';
import { S, person, latestMood, mediaUrl, isMe, bus, emit } from './store.js';
import { mood as moodOf } from './types.js';

/* ——— navigation ——— */
export const N = { tab: 'home', layers: [], toast: null, filter: { g: '', who: '', type: '', fav: false }, flash: null };
const subs = new Set(); let ver = 0; const ping = () => { ver++; subs.forEach(f => f()); };
export const useNav = () => { useSyncExternalStore(f => (subs.add(f), () => subs.delete(f)), () => ver); return N; };
const VIEWS = {}; export const register = o => Object.assign(VIEWS, o); export const viewOf = k => VIEWS[k];
let n = 0, moving = 0, hashTo = '';
/* L'historique du navigateur suit les panneaux : une entrée par panneau, marquée de sa profondeur, et une seule traversée à la fois.
   Sans cela, fermer puis rouvrir vite faisait dériver l'historique et le bouton « retour » sortait de l'appli. */
const depth = () => (history.state && history.state.d) || 0;
function settle() {
  if (moving) return; const want = N.layers.length;
  try {
    if (depth() > want) { moving = setTimeout(() => { moving = 0; try { history.replaceState({ d: N.layers.length }, ''); } catch { } }, 1500); history.go(want - depth()); return; }
    for (let d = depth(); d < want;) history.pushState({ d: ++d }, '');
    if (!want && hashTo) { history.replaceState({ d: 0 }, '', hashTo); hashTo = ''; }
  } catch { }
}
export const go = tab => { N.layers = []; N.tab = tab; ping(); pop(); const m = document.querySelector('main'); if (m) m.scrollTop = 0; hashTo = '#' + tab; settle(); };
const layer = (kind, v, p) => { N.layers = [...N.layers, { kind, v, p: p || {}, id: ++n }]; settle(); ping(); };
export const push = (v, p) => layer('screen', v, p);
export const open = (v, p) => layer('sheet', v, p);
const drop = () => { N.layers = N.layers.slice(0, -1); ping(); };
export const back = () => { if (!N.layers.length) return; drop(); settle(); };
export const closeAll = () => { N.layers = []; ping(); settle(); };
addEventListener('popstate', () => { if (moving) { clearTimeout(moving); moving = 0; } else if (N.layers.length > depth()) { N.layers = N.layers.slice(0, depth()); ping(); } settle(); });
export const setFilter = f => { N.filter = { ...N.filter, ...f }; ping(); };
let tt; export const toast = (text, o = {}) => { clearTimeout(tt); N.toast = { text, ...o, id: ++n }; ping(); tt = setTimeout(() => { N.toast = null; ping(); }, o.act ? 6000 : 3200); };
/** Grand moment plein écran : envoi, Ping, connexion, objectif, capsule. */
export const flash = f => { const id = ++n; N.flash = { ...f, id }; ping(); setTimeout(() => { if (N.flash && N.flash.id === id) { N.flash = null; ping(); } }, f.ms || (calm() ? 900 : 1700)); };
export const ask = (title, text, yes, danger) => new Promise(ok => open('confirm', { title, text, yes, danger, ok }));

/* ——— pièces ——— */
export const Btn = ({ children, kind = '', icon, onClick, disabled, label, type = 'button', className, ...r }) => html`<button type=${type} className=${cx('btn', kind, className)} disabled=${disabled} aria-label=${label} onClick=${e => { buzz(8); onClick && onClick(e); }} ...${r}>${icon ? html`<${Icon} n=${icon} s=${20}/>` : ''}${children ? html`<span>${children}</span>` : ''}</button>`;
export const IconBtn = ({ n, label, onClick, on, kind = '', badge, s = 22, disabled }) => html`<button type="button" className=${cx('ib', kind, on && 'on')} aria-label=${label} aria-pressed=${on == null ? undefined : !!on} disabled=${disabled} onClick=${e => { e.stopPropagation(); buzz(6); onClick && onClick(e); }}><${Icon} n=${n} s=${s}/>${badge ? html`<i className="dot">${badge > 9 ? '9+' : badge}</i>` : ''}</button>`;
export const Chip = ({ on, onClick, children, icon, color, label }) => html`<button type="button" className=${cx('chip', on && 'on')} aria-pressed=${!!on} aria-label=${label} onClick=${() => { buzz(6); onClick(); }}>${color ? html`<i className="sw" style=${{ background: color }}></i>` : ''}${icon ? html`<${Icon} n=${icon} s=${17}/>` : ''}<span>${children}</span></button>`;
export const Chips = ({ list, value, onChange, multi, label }) => html`<div className="chips" role="group" aria-label=${label}>${list.map(([k, t, ic, c]) => html`<${Chip} key=${k} icon=${ic} color=${c} on=${multi ? value.includes(k) : value === k} onClick=${() => onChange(multi ? (value.includes(k) ? value.filter(x => x !== k) : [...value, k]) : k)}>${t}<//>`)}</div>`;
export const Seg = ({ list, value, onChange, label }) => html`<div className="seg" role="tablist" aria-label=${label}>${list.map(([k, t, ic]) => html`<button type="button" key=${k} role="tab" aria-selected=${value === k} className=${value === k ? 'on' : ''} onClick=${() => { buzz(6); onChange(k); }}>${ic ? html`<${Icon} n=${ic} s=${18}/>` : ''}<span>${t}</span></button>`)}</div>`;
export const Switch = ({ on, onChange, label, sub, icon }) => html`<button type="button" className="row sw-row" role="switch" aria-checked=${!!on} onClick=${() => { buzz(8); onChange(!on); }}>${icon ? html`<${Icon} n=${icon}/>` : ''}<span className="grow"><b>${label}</b>${sub ? html`<small>${sub}</small>` : ''}</span><i className="switch"></i></button>`;
export const Row = ({ icon, lead, title, sub, onClick, right, danger }) => { const T = onClick ? 'button' : 'div'; return html`<${T} type=${onClick ? 'button' : undefined} className=${cx('row', danger && 'danger')} onClick=${onClick}>${lead || (icon ? html`<${Icon} n=${icon}/>` : '')}<span className="grow"><b>${title}</b>${sub ? html`<small>${sub}</small>` : ''}</span>${right !== undefined ? right : onClick ? html`<${Icon} n="next" s=${18}/>` : ''}<//>`; };
/** Prend la main sans faire défiler : l'aperçu au-dessus du champ reste visible. */
const prendre = e => { if (e) e.focus({ preventScroll: true }); };
export const Field = ({ label, id, value, onChange, area, max, hint, autoFocus, ...r }) => html`<label className="field" htmlFor=${id}><span>${label}</span>${area ? html`<textarea id=${id} rows=${r.rows || 3} value=${value || ''} maxLength=${max} onInput=${e => onChange(e.target.value)} placeholder=${r.placeholder}></textarea>` : html`<input id=${id} ref=${autoFocus ? prendre : null} value=${value == null ? '' : value} maxLength=${max} onInput=${e => onChange(e.target.value)} autoComplete="off" ...${r}/>`}${hint ? html`<small>${hint}</small>` : ''}</label>`;
export const Colors = ({ value, onChange, list = COLORS, label, none }) => html`<div className="colors" role="group" aria-label=${label}>${none ? html`<button type="button" className=${cx('none', !value && 'on')} aria-label=${none} aria-pressed=${!value} onClick=${() => onChange('')}><${Icon} n="shuffle" s=${17}/></button>` : ''}${list.map(c => html`<button type="button" key=${c} className=${value === c ? 'on' : ''} aria-pressed=${value === c} aria-label=${L('Couleur ', 'Colour ') + c} style=${{ background: c }} onClick=${() => { buzz(6); onChange(c); }}></button>`)}</div>`;
export const Empty = ({ mood = 'attend', title, text, children }) => html`<div className="empty"><${Duo} mood=${mood} size=${170}/><h3>${title}</h3>${text ? html`<p>${text}</p>` : ''}${children}</div>`;
export const Img = ({ id, alt, className, style }) => { const u = mediaUrl(id); return u ? html`<img src=${u} alt=${alt || ''} className=${className} style=${style} draggable="false"/>` : html`<span className=${cx('noimg', className)} style=${style}><${Icon} n="image" s=${28}/><small>${L('Image en route', 'Image on its way')}</small></span>`; };

/** Avatar : photo si la personne en a une, sinon sa forme ; et si elle a partagé son humeur, son visage la montre. */
export function Ava({ a = {}, id, size = 40, name, live = true }) {
  const m = live && id ? latestMood(id) : null, u = a.img ? mediaUrl(a.img) : '';
  if (u) return html`<img className="ava" src=${u} width=${size} height=${size} alt=${name || ''}/>`;
  return html`<${Blob} shape=${SHAPE_KEYS.includes(a.shape) ? a.shape : 'carre'} color=${a.color} face=${m ? moodOf(m.d.mood)[1] : a.face || 'heureux'} size=${size} label=${name}/>`;
}
export const Who = ({ g, id, size, live }) => { const p = isMe(id) && S.me ? S.me : person(g, id); return html`<${Ava} a=${p.ava} id=${id} size=${size} name=${p.name} live=${live}/>`; };
export const Pile = ({ g, ids, size = 26, max = 5 }) => html`<span className="pile">${ids.slice(0, max).map(i => html`<${Who} key=${i} g=${g} id=${i} size=${size}/>`)}${ids.length > max ? html`<em>+${ids.length - max}</em>` : ''}</span>`;

/* ——— panneau et écran ——— */
export function useTrap(ref) {
  useEffect(() => {
    const el = ref.current, was = document.activeElement; if (!el) return; if (!el.contains(document.activeElement)) el.focus({ preventScroll: true });
    const k = e => { const top = [...document.querySelectorAll('[data-layer]')].pop(); if (top !== el) return; if (e.key === 'Escape') { e.preventDefault(); back(); } if (e.key === 'Tab') { const f = [...el.querySelectorAll('button:not([disabled]),input,textarea,select,a[href]')].filter(x => x.offsetParent); if (!f.length) return; const a = f[0], z = f[f.length - 1]; if (e.shiftKey && (document.activeElement === a || document.activeElement === el)) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } } };
    addEventListener('keydown', k); return () => { removeEventListener('keydown', k); try { was && was.focus({ preventScroll: true }); } catch { } };
  }, []);
}
export function Sheet({ title, children, foot, color, tall, onClose, head, tint }) {
  const ref = useRef(), y = useRef(null); useTrap(ref);
  const close = onClose || back;
  const down = e => { if (e.target.closest('button')) return; y.current = e.clientY; e.currentTarget.setPointerCapture(e.pointerId); };
  const move = e => { if (y.current == null) return; const d = Math.max(0, e.clientY - y.current); ref.current.style.transform = `translateY(${d}px)`; };
  const up = e => { if (y.current == null) return; const d = e.clientY - y.current; y.current = null; ref.current.style.transform = ''; if (d > 110) close(); };
  return html`<div className="veil" onClick=${e => { if (e.target === e.currentTarget) close(); }}><section ref=${ref} data-layer tabIndex="-1" role="dialog" aria-modal="true" aria-label=${title} className=${cx('sheet', tall && 'tall', color && 'flood')} style=${color ? { '--c': color } : tint ? { '--pt': tint } : undefined}>
    <header onPointerDown=${down} onPointerMove=${move} onPointerUp=${up} onPointerCancel=${up}><i className="grab"></i>${head || html`<h2>${title}</h2>`}<${IconBtn} n="close" label=${L('Fermer', 'Close')} onClick=${close}/></header>
    <div className="body">${children}</div>${foot ? html`<footer>${foot}</footer>` : ''}</section></div>`;
}
export function Screen({ title, children, right, foot, color, big, className, tint }) {
  const ref = useRef(); useTrap(ref);
  return html`<section ref=${ref} data-layer tabIndex="-1" className=${cx('screen', color && 'flood', className)} aria-label=${title} style=${color ? { '--c': color } : tint ? { '--pt': tint } : undefined}><header><${IconBtn} n="back" label=${L('Retour', 'Back')} onClick=${back}/>${big ? html`<span className="grow"></span>` : html`<h2 className="grow">${title}</h2>`}${right}</header><div className="body">${big ? html`<h1>${title}</h1>` : ''}${children}</div>${foot ? html`<footer>${foot}</footer>` : ''}</section>`;
}
register({ confirm: ({ title, text, yes, danger, ok }) => { const end = v => { back(); ok(v); }; return html`<${Sheet} title=${title} onClose=${() => end(false)} foot=${html`<${Btn} kind="ghost" onClick=${() => end(false)}>${L('Annuler', 'Cancel')}<//><${Btn} kind=${danger ? 'danger' : 'main'} onClick=${() => end(true)}>${yes}<//>`}><p className="lead">${text}</p><//>`; } });
/** Rappelle le composant quand le temps passe (comptes à rebours, « il y a 3 min »). */
export const useClock = (ms = 30000) => { const [, f] = useState(0); useEffect(() => { const t = setInterval(() => f(x => x + 1), ms); return () => clearInterval(t); }, [ms]); };
