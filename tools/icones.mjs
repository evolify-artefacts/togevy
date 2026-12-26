// Fabrique le logo, l'icône et leurs déclinaisons, sans navigateur. node tools/icones.mjs (sharp requis, voir SHARP)
import { createRequire } from 'node:module';
import { writeFile, mkdir, readdir, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const ROOT = fileURLToPath(new URL('..', import.meta.url)), sharp = createRequire(process.env.SHARP || import.meta.url)('sharp');
globalThis.window = globalThis; globalThis.React = { createElement: () => null }; globalThis.ReactDOM = {}; globalThis.htm = { bind: () => () => null }; globalThis.matchMedia = () => ({ matches: false, addEventListener() { } }); globalThis.addEventListener = () => { }; globalThis.document = { addEventListener() { }, documentElement: { style: {}, dataset: {} } }; globalThis.location = { hash: '', origin: '', pathname: '/', search: '', href: 'http://x/' };
const { markSVG, wordSVG, duoSVG, INK } = await import('../js/art.js');
const NOIR = '#0B0D12', box = (bg, o = {}, r = 0, k = 1) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="${r}" fill="${bg}"/><g transform="translate(256 256) scale(${k}) translate(-256 -256)">${markSVG(o)}</g></svg>`;
const word = c => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 10 484 152">${wordSVG(c)}</svg>`;
const solid = (s, c) => s.replaceAll('var(--limb, currentColor)', c), logo = c => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 820 240"><g transform="translate(0 -14) scale(.56)">${solid(duoSVG('ensemble'), c)}</g><g transform="translate(300 28)">${wordSVG(c)}</g></svg>`;
const duo = (m, c) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="16 56 480 380">${solid(duoSVG(m), c)}</svg>`;
const V = { 'icon': box(NOIR, {}, 116), 'app-icon-principale': box(NOIR), 'app-icon-peche': box('#FFC4B0', { a: '#FFFFFF' }), 'app-icon-ciel': box('#BFE0F5', { b: '#FFFFFF' }), 'app-icon-menthe': box('#BDE8D0', { a: '#FFFFFF', b: '#FFE3A0' }), 'app-icon-claire': box('#FFFFFF'), 'maskable': box(NOIR, {}, 0, .84), 'favicon': box(NOIR, {}, 116, 1.06), 'logo-noir': logo(INK), 'logo-blanc': logo('#FFFFFF'), 'mot-noir': word(INK), 'mot-blanc': word('#FFFFFF'), 'mascotte-main': duo('ensemble', INK), 'mascotte-main-blanc': duo('ensemble', '#FFFFFF'), 'mascotte-check': duo('connecte', INK), 'mascotte-check-blanc': duo('connecte', '#FFFFFF') };
await mkdir(ROOT + 'brand', { recursive: true }); await mkdir(ROOT + 'icons', { recursive: true });
for (const f of await readdir(ROOT + 'brand')) await rm(ROOT + 'brand/' + f); // tout ce dossier est produit ici
const png = (k, w, h, file) => sharp(Buffer.from(V[k]), { density: 300 }).resize(w, h).png({ compressionLevel: 9 }).toFile(ROOT + file);
for (const [k, v] of Object.entries(V)) await writeFile(ROOT + (k === 'icon' ? 'icon.svg' : `brand/${k}.svg`), v);
for (const k of Object.keys(V).filter(k => k.startsWith('app-icon'))) await png(k, 1024, 1024, `brand/${k}-1024.png`);
for (const n of [16, 32, 48]) await png('favicon', n, n, `brand/favicon-${n}.png`);
for (const n of [29, 40, 60, 80, 120, 180]) await png('app-icon-principale', n, n, `brand/app-icon-${n}.png`);
await png('app-icon-principale', 180, 180, 'icons/apple-touch-icon.png'); await png('icon', 192, 192, 'icons/icon-192.png'); await png('icon', 512, 512, 'icons/icon-512.png'); await png('maskable', 512, 512, 'icons/icon-maskable-512.png');
for (const k of ['logo-noir', 'logo-blanc']) await png(k, 1640, 480, `brand/${k}.png`);
for (const k of ['mot-noir', 'mot-blanc']) await png(k, 1452, 456, `brand/${k}.png`);
for (const k of Object.keys(V).filter(k => k.startsWith('mascotte'))) await png(k, 1200, 950, `brand/${k}.png`);
console.log(Object.keys(V).length, 'dessins');
