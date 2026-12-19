// Obavestenja na telefon vlasnika (Web Push). Kljucevi se prave sami i cuvaju u bazi.
// Poruka ide bez sadrzaja; telefon tada sam pita server sta je novo, pa podaci kupca ne idu preko tudjih servera.
import { sada, t } from './baza.js';
import { b64u, utf8, sha } from './kripto.js';
const DOZVOLJENI = [/(^|\.)googleapis\.com$/, /(^|\.)push\.services\.mozilla\.com$/, /(^|\.)push\.apple\.com$/, /(^|\.)notify\.windows\.com$/];
export const ispravan = (u, env) => { try { const x = new URL(u); return (x.protocol === 'https:' && DOZVOLJENI.some(r => r.test(x.hostname))) || (!!env.PUSH_PROBA && x.origin === env.PUSH_PROBA); } catch { return false; } };
export async function kljucevi(db) {
  const citaj = async () => (await db.prepare(`SELECT vrednost FROM podesavanja WHERE kljuc = 'vapid'`).first())?.vrednost; let v = await citaj();
  if (!v) { const p = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']); await db.prepare(`INSERT OR IGNORE INTO podesavanja VALUES ('vapid', ?)`).bind(JSON.stringify({ j: b64u(await crypto.subtle.exportKey('raw', p.publicKey)), t: await crypto.subtle.exportKey('jwk', p.privateKey) })).run(); v = await citaj(); }
  return JSON.parse(v);
}
async function zaglavlje(k, endpoint, sajt) {
  const g = `${b64u('{"typ":"JWT","alg":"ES256"}')}.${b64u(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 43200, sub: sajt }))}`, kl = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: k.t.x, y: k.t.y, d: k.t.d }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  return `vapid t=${g}.${b64u(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, kl, utf8(g)))}, k=${k.j}`;
}
// vest: { naslov, tekst, url }. Pamti se poslednja, da je telefon procita. Vraca broj uredjaja kojima je poslata.
export async function javi(env, db, sajt, vest) {
  const { results } = await db.prepare('SELECT endpoint FROM uredjaji LIMIT 10').all(); await db.prepare(`INSERT OR REPLACE INTO podesavanja VALUES ('vest', ?)`).bind(JSON.stringify({ ...vest, naslov: t(vest.naslov, 120), tekst: t(vest.tekst, 200), vreme: sada() })).run(); if (!results.length) return 0;
  const k = await kljucevi(db); let n = 0;
  await Promise.all(results.map(async ({ endpoint }) => { if (!ispravan(endpoint, env)) return; try { const r = await fetch(endpoint, { method: 'POST', redirect: 'manual', headers: { authorization: await zaglavlje(k, endpoint, sajt), ttl: '86400', urgency: 'high', 'content-length': '0' } }); if (r.status === 404 || r.status === 410) await db.prepare('DELETE FROM uredjaji WHERE endpoint = ?').bind(endpoint).run(); else if (r.ok) n++; else console.error('push', r.status, (await r.text()).slice(0, 200)); } catch (x) { console.error('push', x.message); } }));
  return n;
}
export const uredjaji = async db => Promise.all((await db.prepare('SELECT endpoint, naziv, vreme FROM uredjaji ORDER BY vreme').all()).results.map(async x => ({ id: (await sha(x.endpoint)).slice(0, 16), naziv: x.naziv, vreme: x.vreme })));
