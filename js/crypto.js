/* Clés et signatures, avec WebCrypto. Chaque personne a deux paires de clés : une pour signer, une pour recevoir un secret. */
const C = () => crypto.subtle, te = new TextEncoder(), td = new TextDecoder();
export const available = () => !!(window.isSecureContext && window.crypto && crypto.subtle);
export const b64 = u => { let s = ''; const a = new Uint8Array(u); for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode(...a.subarray(i, i + 8192)); return btoa(s); };
export const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
export const hex = u => Array.from(new Uint8Array(u), b => b.toString(16).padStart(2, '0')).join('');
const EC = n => ({ name: n, namedCurve: 'P-256' }), jwk = k => C().exportKey('jwk', k), pubOnly = j => ({ kty: 'EC', crv: 'P-256', x: j.x, y: j.y });
export async function newIdent() { const a = await C().generateKey(EC('ECDSA'), true, ['sign', 'verify']), b = await C().generateKey(EC('ECDH'), true, ['deriveBits']); const A = await jwk(a.privateKey), B = await jwk(b.privateKey); return { priv: { ...pubOnly(A), d: A.d }, pub: pubOnly(A), encPriv: { ...pubOnly(B), d: B.d }, encPub: pubOnly(B) }; }
const cache = new Map(), once = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
const body = o => te.encode(JSON.stringify([o.id, o.g, o.by, o.t, o.k, o.p ?? null, o.m || 0]));
export async function sign(o, id) { const k = await once('s' + id.priv.d, () => C().importKey('jwk', id.priv, EC('ECDSA'), false, ['sign'])); return b64(await C().sign({ name: 'ECDSA', hash: 'SHA-256' }, k, body(o))); }
export async function verify(o, pub) { try { if (!pub || !o.s) return false; const k = await once('v' + pub.x + pub.y, () => C().importKey('jwk', pubOnly(pub), EC('ECDSA'), false, ['verify'])); return await C().verify({ name: 'ECDSA', hash: 'SHA-256' }, k, unb64(o.s), body(o)); } catch { return false; } }
export const newKey = () => b64(crypto.getRandomValues(new Uint8Array(32)));
const aes = raw => once('a' + raw, () => C().importKey('raw', unb64(raw), 'AES-GCM', false, ['encrypt', 'decrypt']));
export async function seal(raw, obj) { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await C().encrypt({ name: 'AES-GCM', iv }, await aes(raw), te.encode(JSON.stringify(obj)))), o = new Uint8Array(12 + c.length); o.set(iv); o.set(c, 12); return o; }
export async function open(raw, b) { try { return JSON.parse(td.decode(await C().decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, await aes(raw), b.slice(12)))); } catch { return null; } }
const shared = (id, pub) => once('d' + id.encPriv.d + pub.x + pub.y, () => derive(id, pub));
async function derive(id, pub) { const a = await C().importKey('jwk', id.encPriv, EC('ECDH'), false, ['deriveBits']), b = await C().importKey('jwk', pubOnly(pub), EC('ECDH'), false, []); const bits = await C().deriveBits({ name: 'ECDH', public: b }, a, 256); return b64(await C().digest('SHA-256', new Uint8Array([...te.encode('togevy.box.v1'), ...new Uint8Array(bits)]))); }
/** Enferme un secret pour une seule personne. */
export const box = async (id, pub, obj) => b64(await seal(await shared(id, pub), obj));
export const unbox = async (id, pub, s) => { try { return await open(await shared(id, pub), unb64(s)); } catch { return null; } };
export const topicOf = async raw => 'togevy/v1/g/' + hex(await C().digest('SHA-256', new Uint8Array([...te.encode('topic'), ...unb64(raw)]))).slice(0, 40);
export const invite = code => once('i' + code, async () => { const k = await C().importKey('raw', te.encode(code), 'PBKDF2', false, ['deriveBits']), b = new Uint8Array(await C().deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: te.encode('togevy.invite.v1'), iterations: 150000 }, k, 384)); return { key: b64(b.slice(0, 32)), topic: 'togevy/v1/i/' + hex(b.slice(32)) }; });
const AL = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(10)), b => AL[b % 32]).join('');
export const cleanCode = s => String(s || '').toUpperCase().replace(/[^A-Z2-9]/g, '').slice(0, 10);
export const showCode = c => c.replace(/(.{4})(.{3})(.{3})/, '$1 $2 $3');
