// Nalozi kupaca: prijava kodom koji stigne na email, bez lozinke.
import { baza, sada, dan, t, mejl, tel, J, gr, nasumicno } from './baza.js';
import { hmac, sha, isto } from './kripto.js';
import { posalji } from './mejl.js';
import { CFG } from './podaci.js';
const KOL = '__Host-ll_nalog', TRAJE = 90 * 864e2, DNEVNO = 60; // najvise kodova dnevno za ceo sajt, da ostane mesta za potvrde porudzbina
const POLJA = { ime: 80, prezime: 80, telefon: 30, adresa: 200, stan: 100, grad: 80, opstina: 80, posta: 10 }, S = () => Math.floor(Date.now() / 1000);
const token = req => (req.headers.get('cookie') || '').match(/(?:^|;\s*)__Host-ll_nalog=([0-9a-f]{64})(?:;|$)/)?.[1];
const kolac = (v, traje) => ({ 'set-cookie': `${KOL}=${v}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${traje}` });
async function tajna(db) { const c = () => db.prepare(`SELECT vrednost v FROM podesavanja WHERE kljuc = 'tajna'`).first(); let r = await c(); if (!r) { await db.prepare(`INSERT OR IGNORE INTO podesavanja VALUES ('tajna', ?)`).bind(nasumicno(32)).run(); r = await c(); } return r.v; }
const omiljeni = x => Array.isArray(x) ? [...new Set(x.filter(i => typeof i === 'string' && /^[\w-]{3,60}$/.test(i)))].slice(0, 300) : null;
export async function prijavljen(req, db) { const k = token(req); return k ? (await db.prepare('SELECT email FROM sesije WHERE hes = ? AND istice > ?').bind(await sha(k), S()).first())?.email || null : null; }
async function podaci(db, email) {
  const [a, b] = await db.batch([db.prepare('SELECT * FROM nalozi WHERE email = ?').bind(email), db.prepare('SELECT id, vreme, status, placeno, placanje, dostava, stavke, medjuzbir, popust, ukupno, pracenje, token FROM porudzbine WHERE lower(email) = ? ORDER BY id DESC LIMIT 50').bind(email)]), n = a.results[0]; if (!n) return null;
  return { email, podaci: Object.fromEntries(Object.keys(POLJA).map(k => [k, n[k] || ''])), omiljeni: JSON.parse(n.omiljeni || '[]'), racun: CFG.racun, primalac: CFG.primalac, porudzbine: b.results.map(p => ({ ...p, stavke: JSON.parse(p.stavke) })) };
}
const poruka = k => ({ naslov: `${k} je vaš kod za prijavu | LuxLight`, html: `<h2 style="margin:0 0 10px">Kod za prijavu</h2><p>Upišite ovaj kod na sajtu. Važi 10 minuta.</p><p style="font-size:32px;letter-spacing:8px;margin:20px 0"><b>${k}</b></p><p style="color:#6b7280;font-size:13px">Ako niste tražili prijavu, samo zanemarite ovu poruku. Kod nikome ne šaljite, mi vas nikada nećemo tražiti da ga kažete.</p>` });
export async function nalog(p, req, env, ctx, d) {
  let db; try { db = await baza(env); } catch (x) { console.error('baza', x.message); } if (!db) return gr('Nalozi trenutno nisu dostupni. Pokušajte malo kasnije.', 503);
  const m = req.method, sta = p.slice('/api/nalog'.length).replace(/^\//, ''), q = (s, ...b) => db.prepare(s).bind(...b);
  if (sta === 'kod' && m === 'POST') {
    const em = t(d.email).toLowerCase(); if (!mejl(em)) return gr('Unesite ispravnu e-mail adresu.'); if (!env.RESEND_API_KEY) return gr('Prijava još nije uključena. Omiljeni proizvodi su sačuvani na ovom uređaju.', 503);
    const D = dan(), z = await q('SELECT * FROM ulazi WHERE email = ?', em).first(), n = z?.dan === D ? z.danas : 0; if (z && S() - z.poslato < 45) return gr('Kod je upravo poslat. Sačekajte malo pa pokušajte ponovo.', 429, { poslat: true }); if (n >= 6) return gr('Previše zahteva za ovu adresu danas. Pokušajte sutra.', 429);
    if ((await q('SELECT COALESCE(SUM(danas), 0) n FROM ulazi WHERE dan = ?', D).first()).n >= DNEVNO) return gr('Prijava je trenutno zauzeta. Pokušajte kasnije.', 429);
    const x = crypto.getRandomValues(new Uint32Array(1))[0] % 1e6, kod = String(x).padStart(6, '0'); await q('INSERT OR REPLACE INTO ulazi (email, hes, istice, pokusaja, poslato, danas, dan) VALUES (?, ?, ?, 0, ?, ?, ?)', em, await hmac(await tajna(db), `${em}:${kod}`), S() + 600, S(), n + 1, D).run();
    try { await posalji(env, { na: em, ...poruka(kod) }); } catch (y) { console.error('kod', y.message); await q('UPDATE ulazi SET poslato = 0, hes = \'\' WHERE email = ?', em).run(); return gr('Kod trenutno ne možemo da pošaljemo. Pokušajte malo kasnije.', 503); } return J({ ok: true });
  }
  if (sta === 'prijava' && m === 'POST') {
    const em = t(d.email).toLowerCase(), kod = String(d.kod ?? '').replace(/\D/g, ''); if (!mejl(em) || kod.length !== 6) return gr('Kod ima 6 cifara.');
    // brojac se povecava pre provere, pa vise istovremenih pokusaja ne moze da zaobidje ogranicenje
    const z = await q('UPDATE ulazi SET pokusaja = pokusaja + 1 WHERE email = ? AND istice > ? AND pokusaja < 5 AND hes != \'\' RETURNING hes', em, S()).first(); if (!z) return gr('Kod je istekao ili je potrošen. Zatražite novi.', 410); if (!isto(z.hes, await hmac(await tajna(db), `${em}:${kod}`))) return gr('Kod nije ispravan. Proverite ga pa pokušajte ponovo.', 401);
    const k = nasumicno(32), st = await q('SELECT omiljeni FROM nalozi WHERE email = ?', em).first(), om = omiljeni([...JSON.parse(st?.omiljeni || '[]'), ...(omiljeni(d.omiljeni) || [])]);
    await db.batch([q('INSERT INTO nalozi (email, vreme, omiljeni) VALUES (?, ?, ?) ON CONFLICT (email) DO UPDATE SET omiljeni = excluded.omiljeni', em, sada(), JSON.stringify(om)), q('INSERT INTO sesije (hes, email, istice) VALUES (?, ?, ?)', await sha(k), em, S() + TRAJE), q('UPDATE ulazi SET hes = \'\' WHERE email = ?', em), q('DELETE FROM sesije WHERE istice < ?', S())]);
    if (!st) { const z = await q('SELECT ime, prezime, telefon, adresa, stan, grad, opstina, posta FROM porudzbine WHERE lower(email) = ? ORDER BY id DESC LIMIT 1', em).first(); if (z) await q('UPDATE nalozi SET ime = ?, prezime = ?, telefon = ?, adresa = ?, stan = ?, grad = ?, opstina = ?, posta = ? WHERE email = ?', ...Object.keys(POLJA).map(y => z[y] || ''), em).run(); }
    return J(await podaci(db, em), 200, kolac(k, TRAJE));
  }
  if (sta === 'odjava' && m === 'POST') { const k = token(req); if (k) await q('DELETE FROM sesije WHERE hes = ?', await sha(k)).run(); return J({ ok: true }, 200, kolac('', 0)); }
  const em = await prijavljen(req, db); if (!em) return gr('Prijavite se.', 401, { ukljuceno: !!env.RESEND_API_KEY }); if (sta) return gr('Ne postoji', 404);
  if (m === 'GET') { const r = await podaci(db, em); return r ? J(r) : gr('Prijavite se.', 401); }
  if (m === 'PUT') { const A = [], B = [], o = omiljeni(d.omiljeni); if (o) { A.push('omiljeni = ?'); B.push(JSON.stringify(o)); } if (d.podaci && typeof d.podaci === 'object') { if (d.podaci.telefon && !tel(d.podaci.telefon)) return gr('Telefon nije ispravan.'); if (d.podaci.posta && !/^\d{5}$/.test(t(d.podaci.posta))) return gr('Poštanski broj ima 5 cifara.'); for (const k in POLJA) if (d.podaci[k] !== undefined) { A.push(k + ' = ?'); B.push(t(d.podaci[k], POLJA[k])); } } if (A.length) await q(`UPDATE nalozi SET ${A.join(', ')} WHERE email = ?`, ...B, em).run(); return J({ ok: true }); }
  if (m === 'DELETE') { await db.batch([q('DELETE FROM nalozi WHERE email = ?', em), q('DELETE FROM sesije WHERE email = ?', em), q('DELETE FROM ulazi WHERE email = ?', em)]); return J({ ok: true }, 200, kolac('', 0)); }
  return gr('Nije dozvoljeno', 405);
}
