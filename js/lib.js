/* Togevy : socle commun (React, langue, dates, petits outils) */
const R = window.React;
export const { useState, useEffect, useRef, useMemo, useCallback, useLayoutEffect, useSyncExternalStore, Fragment } = R;
export const html = window.htm.bind(R.createElement);
export const createRoot = window.ReactDOM.createRoot;

export const SITE = 'https://evolify-artefacts.github.io/togevy/';
export const VERSION = '1.0.0';
/** Vrai quand la page tourne dans Claude : pas de réseau, donc pas de connexion entre téléphones. */
export const inClaude = () => !!(window.claude && window.claude.use);

/* ——— langue ——— */
let lang = 'fr';
export const setLang = l => { lang = l === 'en' ? 'en' : 'fr'; document.documentElement.lang = lang; };
export const getLang = () => lang;
/** Texte dans la langue courante. */
export const L = (fr, en) => lang === 'en' ? en : fr;

/* ——— identifiants et divers ——— */
export const uid = (p = '') => p + Array.from(crypto.getRandomValues(new Uint8Array(9)), b => (b % 36).toString(36)).join('');
export const cx = (...a) => a.filter(Boolean).join(' ');
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const uniq = a => [...new Set(a)];
export const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
export const pick = (a, seed) => a[hash(seed) % a.length];
export const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const plural = (n, un, plus) => `${fmtN(n)} ${Math.abs(n) >= 2 ? plus : un}`;
export const fmtN = n => new Intl.NumberFormat(lang === 'en' ? 'en-GB' : 'fr-FR', { maximumFractionDigits: 2 }).format(+n || 0);
/** Une adresse web sûre, ou une chaîne vide. */
export const safeUrl = u => { let s = String(u || '').trim(); if (!s) return ''; if (!/^[a-z][a-z0-9+.-]*:/i.test(s)) s = 'https://' + s; try { const x = new URL(s); return (x.protocol === 'https:' || x.protocol === 'http:') && x.hostname.includes('.') ? x.href : ''; } catch { return ''; } };
export const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
export const safeColor = (c, d = '#FFE3A0') => /^#[0-9a-f]{6}$/i.test(c || '') ? c : d;

/* ——— dates (toujours à l'heure locale) ——— */
const loc = () => lang === 'en' ? 'en-GB' : 'fr-FR';
const F = (o, t) => new Intl.DateTimeFormat(loc(), o).format(new Date(t));
export const DAY = 864e5, HOUR = 36e5, MIN = 6e4;
export const dayKey = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const dayStart = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return +d; };
export const dayDiff = (a, b = Date.now()) => Math.round((dayStart(a) - dayStart(b)) / DAY);
export const fmtDay = t => F({ weekday: 'long', day: 'numeric', month: 'long' }, t);
export const fmtShort = t => F({ day: 'numeric', month: 'short' }, t);
export const fmtMonth = t => F({ month: 'long', year: 'numeric' }, t);
export const fmtTime = t => F({ hour: '2-digit', minute: '2-digit' }, t);
export const fmtWd = t => F({ weekday: 'short' }, t).replace('.', '');
export const fmtFull = t => `${fmtDay(t)}, ${fmtTime(t)}`;
export const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
export const ago = t => {
  const s = (Date.now() - t) / 1000;
  if (s < 60) return L('à l’instant', 'just now');
  if (s < 3600) return L(`il y a ${Math.floor(s / 60)} min`, `${Math.floor(s / 60)} min ago`);
  const d = -dayDiff(t);
  if (d === 0) return L(`il y a ${Math.floor(s / 3600)} h`, `${Math.floor(s / 3600)} h ago`);
  if (d === 1) return L('hier', 'yesterday');
  return d < 7 ? fmtWd(t) : fmtShort(t);
};
export const untilText = t => {
  const ms = t - Date.now(), d = dayDiff(t);
  if (ms <= 0) return L('c’est passé', 'it’s over');
  if (ms < HOUR) return L(`dans ${Math.max(1, Math.round(ms / MIN))} min`, `in ${Math.max(1, Math.round(ms / MIN))} min`);
  if (d === 0) return L(`dans ${Math.round(ms / HOUR)} h`, `in ${Math.round(ms / HOUR)} h`);
  if (d === 1) return L('demain', 'tomorrow');
  return L(`dans ${d} jours`, `in ${d} days`);
};
/** Date et heure locales pour un champ datetime-local, et l'inverse. */
export const toInput = t => t ? `${dayKey(t)}T${String(new Date(t).getHours()).padStart(2, '0')}:${String(new Date(t).getMinutes()).padStart(2, '0')}` : '';
export const fromInput = s => { if (!s) return null; const t = +new Date(s.length === 10 ? s + 'T00:00' : s); return isNaN(t) ? null : t; };

/* ——— retour tactile et petits sons ——— */
export const fx = { sound: true, haptic: true, motion: true };
export const calm = () => !fx.motion || matchMedia('(prefers-reduced-motion: reduce)').matches;
export const buzz = p => { if (fx.haptic) try { navigator.vibrate && navigator.vibrate(p); } catch { } };
let ac;
export function pop(kind = 'tap') {
  if (!fx.sound) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
    const N = { tap: [[520, 0, .05]], send: [[392, 0, .1], [587, .07, .1], [784, .14, .16]], ping: [[659, 0, .12], [988, .1, .22]], join: [[330, 0, .14], [494, .1, .14], [659, .2, .26]], win: [[523, 0, .1], [659, .09, .1], [784, .18, .1], [1047, .27, .3]] }[kind] || [];
    for (const [f, at, len] of N) { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.03, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(kind === 'tap' ? .04 : .09, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + len + .06); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len + .1); }
  } catch { }
}

/* ——— sortie de fichiers et partage ——— */
let dl;
export async function saveFile(name, data, type = 'application/json') {
  const blob = data instanceof Blob ? data : new Blob([data], { type });
  if (inClaude()) { dl = dl || window.claude.use('downloads').catch(() => null); const d = await dl; if (!d) return false; try { await d.save({ filename: name, data: blob }); return true; } catch (e) { return e && e.code === 'declined' ? null : false; } }
  try { const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); return true; } catch { return false; }
}
export const canShare = () => !inClaude() && !!navigator.share;
export async function shareText(o) { try { await navigator.share(o); return true; } catch { return false; } }
export async function copy(t) { try { await navigator.clipboard.writeText(t); return true; } catch { return false; } }
export const debounce = (f, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => f(...a), ms); }; };
