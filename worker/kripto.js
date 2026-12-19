// Mali alati za potpise i poredjenje (WebCrypto)
const enc = new TextEncoder(), hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
export const hmac = async (k, s) => hex(await crypto.subtle.sign('HMAC', await crypto.subtle.importKey('raw', enc.encode(k), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), enc.encode(s)));
export const sha = async s => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
export const isto = (a, b) => { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; };
export const b64u = b => btoa(String.fromCharCode(...new Uint8Array(b instanceof ArrayBuffer ? b : b.buffer ? b : enc.encode(b)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const utf8 = s => enc.encode(s);
