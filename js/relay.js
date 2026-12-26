/* Transport : un client MQTT 3.1.1 minimal, branché en même temps sur plusieurs relais publics gratuits.
   Les relais ne voient que des paquets chiffrés et des noms de canaux tirés au hasard ; ils ne gardent rien.
   Interface à respecter pour un autre transport (Supabase, Firebase…) : sub(canal, fn), unsub(canal), send(canal, octets), onState(fn). */
export const RELAYS = window.TOGEVY_RELAYS || ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
const te = new TextEncoder(), td = new TextDecoder();
const str = s => { const b = te.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
const pkt = (h, body) => { const L = []; let n = body.length; do { let d = n % 128; n = Math.floor(n / 128); if (n) d |= 128; L.push(d); } while (n); const o = new Uint8Array(1 + L.length + body.length); o[0] = h; o.set(L, 1); o.set(body, 1 + L.length); return o; };
function wire(url, topics, onMsg, onState) {
  let ws, ping, timer, dead = false, up = false, wait = 500, last = 0, pid = 1;
  const raw = p => { if (ws && ws.readyState === 1) ws.send(p); }, state = v => { if (up !== v) { up = v; onState(); } };
  const sub = t => { pid = pid % 65000 + 1; raw(pkt(0x82, new Uint8Array([pid >> 8, pid & 255, ...str(t), 0]))); };
  function connect() {
    clearTimeout(timer); if (dead) return; let buf = new Uint8Array(0), me; try { me = ws = new WebSocket(url, 'mqtt'); } catch { return retry(); }
    ws.binaryType = 'arraybuffer'; const guard = setTimeout(() => { if (!up && me === ws) try { me.close(); } catch { } }, 8000);
    ws.onopen = () => { last = Date.now(); raw(pkt(0x10, new Uint8Array([...str('MQTT'), 4, 2, 0, 50, ...str('tg' + Math.random().toString(36).slice(2, 16))]))); };
    ws.onmessage = e => {
      last = Date.now(); const a = new Uint8Array(e.data), n = new Uint8Array(buf.length + a.length); n.set(buf); n.set(a, buf.length); buf = n;
      for (;;) {
        let i = 1, m = 1, len = 0, d; if (buf.length < 2) return; do { if (i >= buf.length) return; d = buf[i++]; len += (d & 127) * m; m *= 128; } while (d & 128);
        if (len > 400000) { me.close(); return; } if (buf.length < i + len) return; const t = buf[0] >> 4, p = buf.slice(i, i + len); buf = buf.slice(i + len);
        if (t === 2) { if (p[1]) { me.close(); return; } clearTimeout(guard); wait = 500; topics.forEach(sub); state(true); clearInterval(ping); ping = setInterval(() => { if (Date.now() - last > 50000) me.close(); else raw(new Uint8Array([0xC0, 0])); }, 18000); }
        else if (t === 3) { const tl = (p[0] << 8) | p[1]; onMsg(td.decode(p.slice(2, 2 + tl)), p.slice(2 + tl)); }
      }
    };
    ws.onclose = ws.onerror = () => { clearTimeout(guard); if (me !== ws) return; clearInterval(ping); ws = null; state(false); retry(); };
  }
  function retry() { if (dead) return; clearTimeout(timer); timer = setTimeout(connect, wait + Math.random() * 400); wait = Math.min(20000, wait * 1.8); }
  connect();
  return { sub, up: () => up, unsub: t => { pid = pid % 65000 + 1; raw(pkt(0xA2, new Uint8Array([pid >> 8, pid & 255, ...str(t)]))); }, send(t, b) { if (!up) return false; const h = str(t), o = new Uint8Array(h.length + b.length); o.set(h); o.set(b, h.length); raw(pkt(0x30, o)); return true; }, wake() { if (!up && !dead) { wait = 500; const w = ws; ws = null; try { w && w.close(); } catch { } connect(); } }, close() { dead = true; clearTimeout(timer); clearInterval(ping); try { ws && ws.close(); } catch { } } };
}
export function createRelay(onState) {
  const fns = new Map(), W = RELAYS.map(u => wire(u, { forEach: f => [...fns.keys()].forEach(f) }, (t, b) => { const f = fns.get(t); if (f) f(b); }, () => onState(W.filter(w => w.up()).length, W.length)));
  return { sub(t, f) { const had = fns.has(t); fns.set(t, f); if (!had) W.forEach(w => w.up() && w.sub(t)); }, unsub(t) { if (fns.delete(t)) W.forEach(w => w.up() && w.unsub(t)); }, send: (t, b) => W.map(w => w.send(t, b)).some(Boolean), up: () => W.filter(w => w.up()).length, wake: () => W.forEach(w => w.wake()), close: () => W.forEach(w => w.close()) };
}
