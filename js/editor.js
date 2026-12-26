/* Atelier : choisir et recadrer une photo, dessiner (sur du vide ou sur une photo), composer une mosaïque à enregistrer. */
import { html, useState, useEffect, useRef, cx, L, clamp, buzz, pop } from './lib.js';
import { STICKERS, Sticker, stickerSVG, SHAPES, INK, LIME, Icon, wordSVG } from './art.js';
import { putMedia, db } from './store.js';
import { Btn, IconBtn, Sheet, Colors, Seg, back, register, toast, Field, open } from './ui.js';

const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const svgImg = s => loadImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s));
const toBlob = (c, t = 'image/jpeg', q = .8) => new Promise(r => c.toBlob(r, t, q));
export const mediaImg = async id => { const b = await db.get('media', id); if (!b) return null; const u = URL.createObjectURL(b); try { return await loadImg(u); } finally { setTimeout(() => URL.revokeObjectURL(u), 5000); } };
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

/* ——— photo : choisir, cadrer ——— */
const RATIO = { carre: 1, portrait: .8, large: 1.5 };
function Crop({ src, onDone, onDraw }) {
  const [im, setIm] = useState(null), [r, setR] = useState('carre'), [z, setZ] = useState(1), [o, setO] = useState({ x: 0, y: 0 }), pts = useRef(new Map()), box = useRef(), st = useRef({}); st.current = { im, z, o };
  useEffect(() => { let u = URL.createObjectURL(src); loadImg(u).then(setIm).catch(() => { toast(L('Cette image ne s’ouvre pas. Essaie en JPG ou en PNG.', 'This image won’t open. Try a JPG or PNG.')); back(); }); return () => setTimeout(() => URL.revokeObjectURL(u), 1000); }, [src]);
  if (!im) return html`<div className="crop load"></div>`;
  const ar = RATIO[r], ia = im.width / im.height, w = ia > ar ? ia / ar : 1, h = ia > ar ? 1 : ar / ia; // taille de l'image en unités du cadre
  const lim = (x, y, zz) => ({ x: clamp(x, -(w * zz - 1) / 2, (w * zz - 1) / 2), y: clamp(y, -(h * zz - 1) / 2, (h * zz - 1) / 2) }), p = lim(o.x, o.y, z);
  const mv = e => { if (!pts.current.has(e.pointerId)) return; const b = box.current.getBoundingClientRect(), a = pts.current.get(e.pointerId), l = [...pts.current.values()]; if (l.length === 2) { const q = l.find(v => v !== a), d0 = Math.hypot(a.x - q.x, a.y - q.y), d1 = Math.hypot(e.clientX - q.x, e.clientY - q.y); setZ(v => clamp(v * d1 / (d0 || 1), 1, 4)); } else setO(v => { const c = lim(v.x, v.y, st.current.z); return lim(c.x + (e.clientX - a.x) / b.width, c.y + (e.clientY - a.y) / b.height, st.current.z); }); pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); };
  const end = e => pts.current.delete(e.pointerId);
  const make = async () => { const W = ar >= 1 ? 1080 : Math.round(1080 * ar), H = Math.round(W / ar), c = mk(W, H), g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); const iw = W * w * z, ih = H * h * z; g.drawImage(im, W / 2 - iw / 2 + p.x * W, H / 2 - ih / 2 + p.y * H, iw, ih); return putMedia(await toBlob(c)); };
  return html`<div><div className="cropper" ref=${box} style=${{ aspectRatio: ar }} onPointerDown=${e => { e.currentTarget.setPointerCapture(e.pointerId); pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); }} onPointerMove=${mv} onPointerUp=${end} onPointerCancel=${end}><img src=${im.src} alt="" draggable="false" style=${{ width: w * z * 100 + '%', height: h * z * 100 + '%', left: (50 + p.x * 100) + '%', top: (50 + p.y * 100) + '%' }}/></div>
    <label className="range"><span>${L('Zoom', 'Zoom')}</span><input id="crop-zoom" type="range" min="1" max="4" step="0.01" value=${z} onInput=${e => setZ(+e.target.value)}/></label>
    <${Seg} label=${L('Format', 'Shape')} value=${r} onChange=${v => { setR(v); setO({ x: 0, y: 0 }); }} list=${[['carre', L('Carré', 'Square')], ['portrait', L('Portrait', 'Portrait')], ['large', L('Large', 'Wide')]]}/>
    <div className="duo-btn">${onDraw ? html`<${Btn} kind="soft" icon="draw" onClick=${async () => onDraw(await make())}>${L('Dessiner dessus', 'Draw on it')}<//>` : ''}<${Btn} kind="main" icon="check" onClick=${async () => onDone(await make())}>${L('Utiliser', 'Use it')}<//></div></div>`;
}
function PickPhoto({ title, done }) {
  const [f, setF] = useState(null), cam = useRef(), gal = useRef(), [over, setOver] = useState(false);
  const take = x => { if (!x) return; if (!/^image\//.test(x.type) || /svg/.test(x.type)) return toast(L('Choisis une image (JPG, PNG, WebP ou GIF).', 'Pick an image (JPG, PNG, WebP or GIF).')); if (x.size > 30e6) return toast(L('Cette image dépasse 30 Mo.', 'This image is over 30 MB.')); setF(x); };
  useEffect(() => { const p = e => { const x = [...(e.clipboardData ? e.clipboardData.files : [])][0]; if (x) take(x); }; addEventListener('paste', p); return () => removeEventListener('paste', p); }, []);
  const fin = id => { back(); done(id); };
  return html`<${Sheet} title=${title || L('Ta photo', 'Your photo')} tall=${!!f}>${f ? html`<${Crop} src=${f} onDone=${fin} onDraw=${id => { back(); setTimeout(() => open('canvas', { photo: id, done }), 80); }}/>` : html`<div className=${cx('drop', over && 'on')} onDragOver=${e => { e.preventDefault(); setOver(true); }} onDragLeave=${() => setOver(false)} onDrop=${e => { e.preventDefault(); setOver(false); take(e.dataTransfer.files[0]); }}>
    <button type="button" className="bigpick a" onClick=${() => cam.current.click()}><i className="obtu"><${Icon} n="photo" s=${30}/></i><b>${L('Prendre une photo', 'Take a photo')}</b></button>
    <button type="button" className="bigpick b" onClick=${() => gal.current.click()}><${Icon} n="image" s=${30}/><b>${L('Choisir une image', 'Choose an image')}</b></button>
    <input ref=${cam} id="pick-cam" type="file" accept="image/*" capture="environment" hidden onChange=${e => take(e.target.files[0])}/><input ref=${gal} id="pick-gal" type="file" accept="image/*" hidden onChange=${e => take(e.target.files[0])}/></div>`}<//>`;
}

/* ——— dessin : une liste de gestes, rejouée à chaque fois. Annuler, c'est enlever le dernier. ——— */
const Z = 1080, PENS = { rond: [1, 1], marqueur: [2.6, .45], points: [1, 1] };
const imgs = {}; const stick = async k => imgs[k] || (imgs[k] = await svgImg(stickerSVG(k)));
const clair = c => { const n = parseInt(c.slice(1), 16); return (n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11 > 150; };
function paint(g, a) {
  g.save(); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = g.fillStyle = a.c; g.lineWidth = a.w;
  if (a.t === 'pen' || a.t === 'erase') { if (a.t === 'erase') g.globalCompositeOperation = 'destination-out'; else { const [k, al] = PENS[a.b] || PENS.rond; g.lineWidth = a.w * k; g.globalAlpha = al; if (a.b === 'points') g.setLineDash([.1, a.w * 2]); } const p = a.p; g.beginPath(); g.moveTo(p[0], p[1]); if (p.length < 5) g.lineTo(p[0] + .1, p[1]); for (let i = 2; i < p.length - 2; i += 2) g.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2); if (p.length >= 4) g.lineTo(p[p.length - 2], p[p.length - 1]); g.stroke(); }
  else if (a.t === 'line') { g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(a.X, a.Y); g.stroke(); }
  else if (a.t === 'rect') { g.beginPath(); g.roundRect(Math.min(a.x, a.X), Math.min(a.y, a.Y), Math.abs(a.X - a.x), Math.abs(a.Y - a.y), 24); g.stroke(); }
  else if (a.t === 'oval') { g.beginPath(); g.ellipse((a.x + a.X) / 2, (a.y + a.Y) / 2, Math.abs(a.X - a.x) / 2, Math.abs(a.Y - a.y) / 2, 0, 0, 7); g.stroke(); }
  else if (a.t === 'blob') { const s = Math.max(30, Math.hypot(a.X - a.x, a.Y - a.y)) / 50; g.translate(a.x - 50 * s, a.y - 50 * s); g.scale(s, s); g.fill(new Path2D(SHAPES.fleur)); }
  else if (a.t === 'stk') { const i = imgs[a.k]; if (i && i.width) g.drawImage(i, a.x - a.s / 2, a.y - a.s / 2, a.s, a.s); }
  else if (a.t === 'txt') { g.font = `700 ${a.s}px Figtree, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; a.v.split('\n').forEach((l, i, L) => { const y = a.y + (i - (L.length - 1) / 2) * a.s * 1.1; if (a.bg) { const w = g.measureText(l).width; g.fillStyle = clair(a.c) ? INK : '#fff'; g.beginPath(); g.roundRect(a.x - w / 2 - a.s * .3, y - a.s * .62, w + a.s * .6, a.s * 1.2, a.s * .3); g.fill(); g.fillStyle = a.c; } g.fillText(l, a.x, y); }); }
  g.restore();
}
/* Six teintes franches pour dessiner, puis celles de l'appli. */
const PAL = [INK, '#FFFFFF', '#E5392B', '#2B62E3', '#1F9D57', '#FFC61A', '#FFC4B0', '#BFE0F5', '#BDE8D0', '#FFE3A0', '#CBD0FF', '#8A5A3C'];
const PAPERS = ['#BFE0F5', '#FFE3A0', '#FFC4B0', '#BDE8D0', '#CBD0FF', '#FFD0A8', '#F6C9DC', '#D6E8A8', '#FFB3A7', '#DADFE8', '#FFFFFF', INK];
function Canvas({ photo, done }) {
  const cv = useRef(), lay = useRef(null), ph = useRef(null), cur = useRef(null), grab = useRef(null);
  const [acts, setActs] = useState([]), [redo, setRedo] = useState([]), [tool, setTool] = useState('pen'), [pen, setPen] = useState('rond'), [shape, setShape] = useState('oval'), [c, setC] = useState(INK), [w, setW] = useState(18), [bg, setBg] = useState(PAPERS[0]), [stk, setStk] = useState('coeur'), [txt, setTxt] = useState(''), [busy, setBusy] = useState(false), [, tickle] = useState(0);
  const render = list => { const C = cv.current; if (!C) return; lay.current = lay.current || mk(Z, Z); const l = lay.current.getContext('2d'), g = C.getContext('2d'); l.clearRect(0, 0, Z, Z); list.forEach(a => paint(l, a)); if (cur.current) paint(l, cur.current); g.fillStyle = bg; g.fillRect(0, 0, Z, Z); if (ph.current) { const i = ph.current, s = Math.max(Z / i.width, Z / i.height); g.drawImage(i, Z / 2 - i.width * s / 2, Z / 2 - i.height * s / 2, i.width * s, i.height * s); } g.drawImage(lay.current, 0, 0); };
  useEffect(() => { Promise.all([...Object.keys(STICKERS).map(stick), photo ? mediaImg(photo).then(i => ph.current = i) : 0, document.fonts.load('700 40px Figtree').catch(() => { })]).then(() => tickle(x => x + 1)); }, []);
  useEffect(() => render(acts));
  const at = e => { const b = cv.current.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * Z, (e.clientY - b.top) / b.height * Z]; }, add = a => { setActs(l => [...l, a]); setRedo([]); };
  const hit = (x, y) => { for (let i = acts.length - 1; i >= 0; i--) { const a = acts[i]; if ((a.t === 'stk' && Math.hypot(a.x - x, a.y - y) < a.s / 2) || (a.t === 'txt' && Math.abs(a.y - y) < a.s * .7 && Math.abs(a.x - x) < a.s * a.v.length * .32)) return i; } return -1; };
  const down = e => { e.preventDefault(); cv.current.setPointerCapture(e.pointerId); const [x, y] = at(e), use = tool === 'bg' ? 'pen' : tool; if (use !== tool) setTool(use); if (tool === 'stk' || tool === 'txt') { const i = hit(x, y); if (i >= 0) { grab.current = { i, dx: acts[i].x - x, dy: acts[i].y - y }; return; } if (tool === 'stk') { add({ t: 'stk', k: stk, x, y, s: 150 + w * 5 }); buzz(12); pop(); } else if (txt.trim()) add({ t: 'txt', v: txt.trim(), x, y, c, s: 40 + w * 2.4, bg: !!photo }); else toast(L('Écris ton texte en dessous, puis touche l’image.', 'Type your text below, then tap the picture.')); return; } cur.current = use === 'pen' || use === 'erase' ? { t: use, b: pen, c, w: use === 'erase' ? w * 2.5 : w, p: [x, y] } : { t: shape, c, w, x, y, X: x, Y: y }; render(acts); };
  const move = e => { const [x, y] = at(e); if (grab.current) { const { i, dx, dy } = grab.current; setActs(l => l.map((a, k) => k === i ? { ...a, x: x + dx, y: y + dy } : a)); return; } const a = cur.current; if (!a) return; if (a.p) { const n = a.p.length; if (Math.hypot(a.p[n - 2] - x, a.p[n - 1] - y) < 4) return; a.p.push(x, y); } else { a.X = x; a.Y = y; } render(acts); };
  const up = () => { grab.current = null; const a = cur.current; cur.current = null; if (a) add(a); };
  const undo = () => setActs(l => { if (!l.length) return l; setRedo(r => [...r, l[l.length - 1]]); return l.slice(0, -1); }), again = () => setRedo(r => { if (!r.length) return r; setActs(l => [...l, r[r.length - 1]]); return r.slice(0, -1); });
  const save = async () => { setBusy(true); render(acts); const o = mk(Z, Z); o.getContext('2d').drawImage(cv.current, 0, 0); const id = await putMedia(await toBlob(o, 'image/jpeg', .84)); back(); done(id); };
  return html`<${Sheet} tall title=${photo ? L('Dessiner sur la photo', 'Draw on the photo') : L('Ton dessin', 'Your drawing')} foot=${html`<${IconBtn} n="undo" label=${L('Annuler', 'Undo')} disabled=${!acts.length} onClick=${undo}/><${IconBtn} n="redo" label=${L('Rétablir', 'Redo')} disabled=${!redo.length} onClick=${again}/><${Btn} kind="main grow" icon="check" disabled=${busy || (!acts.length && !photo)} onClick=${save}>${L('Garder ce dessin', 'Keep this drawing')}<//>`}>
    <canvas ref=${cv} width=${Z} height=${Z} className="paper" role="img" aria-label=${L('Zone de dessin', 'Drawing area')} onPointerDown=${down} onPointerMove=${move} onPointerUp=${up} onPointerCancel=${up}></canvas>
    <div className="outils" role="group" aria-label=${L('Outils', 'Tools')}>${[['pen', 'draw', L('Pinceau', 'Brush')], ['erase', 'eraser', L('Gomme', 'Eraser')], ['shape', 'shapes', L('Formes', 'Shapes')], ['stk', 'sticker', L('Stickers', 'Stickers')], ['txt', 'text', L('Texte', 'Text')], ...(photo ? [] : [['bg', 'image', L('Fond', 'Paper')]])].map(([k, i, t]) => html`<button type="button" key=${k} className=${tool === k ? 'on' : ''} aria-pressed=${tool === k} onClick=${() => { buzz(6); setTool(k); }}><${Icon} n=${i} s=${22}/><span>${t}</span></button>`)}</div>
    ${tool !== 'bg' ? html`<label className="range"><span>${L('Taille', 'Size')}</span><input id="pen-size" type="range" min="4" max="60" value=${w} onInput=${e => setW(+e.target.value)}/></label>` : ''}
    ${tool === 'pen' ? html`<${Seg} label=${L('Pinceau', 'Brush')} value=${pen} onChange=${setPen} list=${[['rond', L('Feutre', 'Pen')], ['marqueur', L('Surligneur', 'Highlighter')], ['points', L('Pointillé', 'Dots')]]}/>` : tool === 'shape' ? html`<${Seg} label=${L('Forme', 'Shape')} value=${shape} onChange=${setShape} list=${[['oval', L('Rond', 'Oval')], ['rect', L('Carré', 'Box')], ['line', L('Trait', 'Line')], ['blob', L('Aplat', 'Filled')]]}/>` : tool === 'stk' ? html`<div className="stks">${Object.keys(STICKERS).map(k => html`<button type="button" key=${k} className=${stk === k ? 'on' : ''} aria-label=${k} aria-pressed=${stk === k} onClick=${() => setStk(k)}><${Sticker} k=${k} size=${44}/></button>`)}</div>` : tool === 'txt' ? html`<input id="cv-text" className="alone" value=${txt} maxLength="40" placeholder=${L('Ton texte, puis touche l’image', 'Your text, then tap the picture')} aria-label=${L('Texte à poser', 'Text to place')} onInput=${e => setTxt(e.target.value)}/>` : ''}
    ${tool === 'bg' ? html`<div className="nuancier"><${Colors} label=${L('Couleur du fond', 'Background colour')} list=${PAPERS} value=${bg} onChange=${setBg}/></div>` : tool !== 'erase' && tool !== 'stk' ? html`<div className="nuancier"><${Colors} label=${L('Couleur du trait', 'Ink colour')} list=${PAL} value=${c} onChange=${setC}/></div>` : ''}<//>`;
}
register({ pickPhoto: PickPhoto, canvas: Canvas });

/* ——— mosaïque et récapitulatif en image ——— */
const GRID = { 1: [[0, 0, 6, 6]], 2: [[0, 0, 3, 6], [3, 0, 3, 6]], 3: [[0, 0, 4, 6], [4, 0, 2, 3], [4, 3, 2, 3]], 4: [[0, 0, 4, 4], [4, 0, 2, 2], [4, 2, 2, 4], [0, 4, 4, 2]], 5: [[0, 0, 4, 3], [4, 0, 2, 3], [0, 3, 2, 3], [2, 3, 2, 3], [4, 3, 2, 3]], 6: [[0, 0, 4, 4], [4, 0, 2, 2], [4, 2, 2, 2], [0, 4, 2, 2], [2, 4, 2, 2], [4, 4, 2, 2]] };
const grid9 = Array.from({ length: 9 }, (_, i) => [i % 3 * 2, Math.floor(i / 3) * 2, 2, 2]);
/** Affiche carrée haute (1080 × 1350) avec les images données. */
export async function collage(ids, title, sub) {
  const W = 1080, H = 1350, P = 48, G = 16, c = mk(W, H), g = c.getContext('2d'), list = (await Promise.all(ids.slice(0, 9).map(mediaImg))).filter(Boolean), cells = GRID[list.length] || grid9, u = (W - 2 * P + G) / 6; await document.fonts.load('700 60px Figtree').catch(() => { });
  g.fillStyle = LIME; g.fillRect(0, 0, W, H);
  list.forEach((im, i) => { const [x, y, w, h] = cells[i], X = P + x * u, Y = P + y * u, w2 = w * u - G, h2 = h * u - G, s = Math.max(w2 / im.width, h2 / im.height); g.save(); g.beginPath(); g.roundRect(X, Y, w2, h2, 40); g.clip(); g.drawImage(im, X + w2 / 2 - im.width * s / 2, Y + h2 / 2 - im.height * s / 2, im.width * s, im.height * s); g.restore(); });
  g.fillStyle = INK; let fs = 72; do { g.font = `700 ${fs}px Figtree, sans-serif`; fs -= 3; } while (g.measureText(title).width > W - 2 * P && fs > 30); g.fillText(title, P, 1160); g.font = '500 34px Figtree, sans-serif'; g.fillText(sub, P, 1215);
  const wm = await svgImg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 10 484 152" width="484" height="152">${wordSVG(INK)}</svg>`); g.drawImage(wm, W - P - 190, 1240, 190, 190 * 152 / 484); return toBlob(c, 'image/png');
}
