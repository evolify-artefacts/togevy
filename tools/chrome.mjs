// Pilote Chrome sans dépendance (Node 22+). Sert aux tests et à la fabrication des images.
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { openSync, writeSync, closeSync, readFileSync, unlinkSync } from 'node:fs';
import { join, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
export const ROOT = fileURLToPath(new URL('..', import.meta.url));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };
export const sleep = ms => new Promise(r => setTimeout(r, ms));
export async function serve(port = 0) {
  const s = createServer(async (q, a) => { try { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'; const f = normalize(join(ROOT, p)); if (!f.startsWith(normalize(ROOT))) throw 0; const b = await readFile(f); a.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); a.end(b); } catch { a.writeHead(404); a.end(); } });
  await new Promise(r => s.listen(port, '127.0.0.1', r)); return { url: `http://127.0.0.1:${s.address().port}/`, close: () => s.close() };
}
/** Un seul Chrome d'essai à la fois sur la machine : les suivants attendent leur tour. */
async function turn() {
  const f = join(tmpdir(), 'togevy-chrome.verrou'), t = Date.now();
  for (;;) { try { const h = openSync(f, 'wx'); writeSync(h, String(process.pid)); closeSync(h); const free = () => { try { if (readFileSync(f, 'utf8') === String(process.pid)) unlinkSync(f); } catch { } }; process.on('exit', free); return free; } catch { let on = true; try { process.kill(+readFileSync(f, 'utf8'), 0); } catch (e) { on = e.code === 'EPERM'; } if (!on) { try { unlinkSync(f); } catch { } } else if (Date.now() - t > 3600000) throw new Error('un autre essai occupe Chrome'); await sleep(300); } }
}
export async function launch() {
  const free = await turn();
  const dir = await mkdtemp(join(tmpdir(), 'togevy-'));
  const exe = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
  const p = spawn(exe, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--force-color-profile=srgb', '--disable-extensions', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const ws = new WebSocket(await new Promise((ok, no) => { let b = ''; p.stderr.on('data', d => { b += d; const m = b.match(/ws:\/\/\S+/); if (m) ok(m[0]); }); setTimeout(() => { if (/ws:\/\/\S+/.test(b)) return; try { p.kill(); } catch { } free(); no(new Error('Chrome ne répond pas')); }, 45000).unref(); }));
  await new Promise(r => ws.onopen = r);
  let n = 0; const wait = new Map(), subs = [];
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { const w = wait.get(m.id); wait.delete(m.id); if (!w) return; m.error ? w[1](new Error(m.error.message)) : w[0](m.result); } else subs.forEach(f => f(m)); };
  const send = (method, params = {}, sessionId) => new Promise((ok, no) => { const id = ++n; wait.set(id, [ok, no]); setTimeout(() => { if (wait.delete(id)) no(new Error('la page ne répond plus : ' + method)); }, 30000).unref(); ws.send(JSON.stringify({ id, method, params, sessionId })); });
  /** Ouvre une page ; `ctx` neuf = un autre téléphone, avec son propre stockage. */
  async function page({ w = 390, h = 844, dpr = 2, touch = true, dark = false, isolated = true, reduce = false } = {}) {
    const ctx = isolated ? (await send('Target.createBrowserContext')).browserContextId : undefined;
    const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId: ctx });
    const { sessionId: s } = await send('Target.attachToTarget', { targetId, flatten: true });
    const errors = [], C = (m, q) => send(m, q, s);
    subs.push(m => { if (m.sessionId !== s) return; if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map(a => a.value || a.description).join(' ')); if (m.method === 'Network.responseReceived' && m.params.response.status >= 400) errors.push(m.params.response.status + ' ' + m.params.response.url); });
    await Promise.all([C('Page.enable'), C('Runtime.enable'), C('Network.enable')]);
    const size = (w, h, dpr) => C('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dpr, mobile: touch });
    await size(w, h, dpr);
    const media = (dark, reduce) => C('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: dark ? 'dark' : 'light' }, { name: 'prefers-reduced-motion', value: reduce ? 'reduce' : 'no-preference' }] });
    await media(dark, reduce);
    const ev = async (f, ...a) => { const r = await C('Runtime.evaluate', { expression: typeof f === 'string' ? f : `(${f})(...${JSON.stringify(a)})`, awaitPromise: true, returnByValue: true, userGesture: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
    const P = {
      errors, ev, size, media, C, targetId,
      async go(u) { await C('Page.navigate', { url: u }); await sleep(150); await P.until(() => document.readyState === 'complete'); },
      async until(f, ms = 9000, ...a) { const t = Date.now(); for (;;) { let v; try { v = await ev(`Promise.resolve((${f})(...${JSON.stringify(a)})).then(v => v instanceof Node ? true : v)`); } catch { } if (v) return v; if (Date.now() - t > ms) throw new Error('attente dépassée : ' + String(f).slice(0, 160) + ' ' + JSON.stringify(a)); await sleep(60); } },
      /** Clique un élément visible par texte, libellé ou sélecteur css (préfixe « css: »). */
      async tap(q, i = 0) { await P.until((q, i) => { const vis = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !e.closest('[inert]'); }; const scope = [...document.querySelectorAll('.sheet,.screen')].pop() || document; const find = root => q.startsWith('css:') ? [...root.querySelectorAll(q.slice(4))].filter(vis) : [...root.querySelectorAll('button,a,label,[role=button],[role=tab],[role=switch]')].filter(e => vis(e) && !e.disabled && ((e.getAttribute('aria-label') || '') === q || e.textContent.trim() === q || (e.textContent.includes(q) && e.textContent.length < q.length + 60))); let l = find(scope); if (!l.length) l = find(document); const ex = l.filter(e => e.textContent.trim() === q || e.getAttribute('aria-label') === q); if (ex.length) l = ex; const e = l[i]; if (!e) return false; e.scrollIntoView({ block: 'center' }); e.click(); return true; }, 6000, q, i); await sleep(90); },
      async type(sel, v) { await P.until((sel, v) => { const scope = [...document.querySelectorAll('.sheet,.screen')].pop() || document; const e = scope.querySelector(sel) || document.querySelector(sel); if (!e) return false; const p = e.tagName === 'TEXTAREA' ? HTMLTextAreaElement : e.tagName === 'SELECT' ? HTMLSelectElement : HTMLInputElement; Object.getOwnPropertyDescriptor(p.prototype, 'value').set.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); return true; }, 5000, sel, v); await sleep(40); },
      text: () => ev(() => document.body.innerText),
      async shot(file, clip, o = {}) { const r = await C('Page.captureScreenshot', { format: o.jpg ? 'jpeg' : 'png', quality: o.jpg ? 86 : undefined, clip: clip ? { ...clip, scale: 1 } : undefined, captureBeyondViewport: !!clip }); await writeFile(file, Buffer.from(r.data, 'base64')); },
      close: () => send('Target.closeTarget', { targetId }),
    };
    return P;
  }
  return { page, async close() { try { await send('Browser.close'); } catch { } await sleep(500); try { p.kill(); } catch { } await rm(dir, { recursive: true, force: true, maxRetries: 4 }).catch(() => { }); free(); } };
}
