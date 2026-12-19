// API za admin panel (/api/admin/...). Sve osim prijave trazi vazecu sesiju.
import { CENE, CFG } from './podaci.js';
import { baza, sada, dan, t, red, mejl, tel, J, gr, STATUSI, dogadjaj, podesavanje, upisi, izmene, nasumicno, din } from './baza.js';
import { posalji, zaKupca, kraj, e } from './mejl.js';
import { hmac, isto, sha } from './kripto.js';
import { kljucevi, uredjaji, ispravan, javi } from './push.js';
const KOL = '__Host-ll_sesija', TRAJE = 30 * 864e2;
const spremnaLozinka = env => typeof env.ADMIN_LOZINKA === 'string' && env.ADMIN_LOZINKA.length >= 12;
const tajna = env => 'sesija:' + env.ADMIN_LOZINKA;
async function sesija(req, env) { const c = (req.headers.get('cookie') || '').match(/(?:^|;\s*)__Host-ll_sesija=(\d+)\.([0-9a-f]{64})/); return !!c && +c[1] > Date.now() / 1000 && isto(c[2], await hmac(tajna(env), c[1])); }
async function prijava(req, env, db, d) {
  if (!spremnaLozinka(env)) return gr(env.ADMIN_LOZINKA ? 'Lozinka je sačuvana, ali ima manje od 12 znakova. Upiši dužu u Cloudflare-u.' : 'Lozinka još nije podešena. U Cloudflare-u dodaj Secret ADMIN_LOZINKA (najmanje 12 znakova).', 503);
  const ip = req.headers.get('cf-connecting-ip') || 'lokalno', s = Math.floor(Date.now() / 1000), z = await db.prepare('SELECT broj, do FROM pokusaji WHERE kljuc = ?').bind(ip).first();
  if (z && z.do > s && z.broj >= 5) return gr(`Previše pogrešnih pokušaja. Probaj ponovo za ${Math.ceil((z.do - s) / 60)} min.`, 429);
  const a = await Promise.all([hmac('uporedi', String(d.korisnik ?? '').trim().toLowerCase()), hmac('uporedi', (env.ADMIN_KORISNIK || 'hassan').toLowerCase()), hmac('uporedi', String(d.lozinka ?? '')), hmac('uporedi', env.ADMIN_LOZINKA)]);
  if (!(isto(a[0], a[1]) & isto(a[2], a[3]))) { await db.prepare('INSERT INTO pokusaji VALUES (?1, 1, ?2) ON CONFLICT (kljuc) DO UPDATE SET broj = CASE WHEN do > ?3 THEN broj + 1 ELSE 1 END, do = ?2').bind(ip, s + 900, s).run(); return gr('Pogrešno korisničko ime ili lozinka.', 401); }
  await db.prepare('DELETE FROM pokusaji WHERE kljuc = ?').bind(ip).run(); const x = String(s + TRAJE);
  return J({ ok: true }, 200, { 'set-cookie': `${KOL}=${x}.${await hmac(tajna(env), x)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${TRAJE}` });
}
const raz = p => p && ({ ...p, stavke: JSON.parse(p.stavke) });
const DATUM = /^\d{4}-\d{2}-\d{2}$/, pomeri = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const VAZI = `status NOT IN ('otkazana', 'vracena')`;
async function pregled(db, u) {
  const od = u.get('od'), DO = u.get('do'); if (!DATUM.test(od) || !DATUM.test(DO) || od > DO) return gr('Neispravan period');
  const n = Math.round((Date.parse(DO) - Date.parse(od)) / 864e5) + 1; if (n > 800) return gr('Period je predugačak'); const p1 = pomeri(od, -n), p2 = pomeri(od, -1), q = (s, ...b) => db.prepare(s).bind(...b);
  const zb = `SELECT COUNT(*) broj, COALESCE(SUM(ukupno), 0) promet, COALESCE(SUM(CASE WHEN placeno = 1 THEN ukupno END), 0) naplaceno, COALESCE(SUM(izvor = 'sajt'), 0) sajt FROM porudzbine WHERE dan BETWEEN ? AND ? AND ${VAZI}`;
  const r = (await db.batch([
    q(zb, od, DO), q(zb, p1, p2),
    q(`SELECT dan, COUNT(*) broj, SUM(ukupno) promet FROM porudzbine WHERE dan BETWEEN ? AND ? AND ${VAZI} GROUP BY dan`, od, DO),
    q('SELECT status, COUNT(*) broj FROM porudzbine WHERE dan BETWEEN ? AND ? GROUP BY status', od, DO),
    q(`SELECT COALESCE(SUM(status = 'nova'), 0) nove, COALESCE(SUM(placanje = 'uplata' AND placeno = 0 AND status IN ('nova', 'potvrdjena')), 0) uplata, COALESCE(SUM(status = 'potvrdjena' AND (placanje != 'uplata' OR placeno = 1)), 0) slanje, COALESCE(SUM(status = 'poslata'), 0) putu FROM porudzbine WHERE status IN ('nova', 'potvrdjena', 'poslata')`),
    q(`SELECT json_extract(s.value, '$.n') naziv, json_extract(s.value, '$.h') h, SUM(json_extract(s.value, '$.q')) kom, SUM(json_extract(s.value, '$.q') * json_extract(s.value, '$.c')) promet FROM porudzbine, json_each(porudzbine.stavke) s WHERE dan BETWEEN ? AND ? AND ${VAZI} GROUP BY naziv ORDER BY promet DESC LIMIT 8`, od, DO),
    q(`SELECT placanje k, COUNT(*) broj, SUM(ukupno) promet FROM porudzbine WHERE dan BETWEEN ? AND ? AND ${VAZI} GROUP BY placanje`, od, DO),
    q(`SELECT MIN(grad) k, COUNT(*) broj FROM porudzbine WHERE dan BETWEEN ? AND ? AND ${VAZI} AND grad != '' GROUP BY lower(grad) ORDER BY broj DESC LIMIT 6`, od, DO),
    q(`SELECT vrsta, kljuc k, SUM(broj) broj FROM statistika WHERE dan BETWEEN ? AND ? GROUP BY vrsta, kljuc ORDER BY broj DESC LIMIT 400`, od, DO),
    q(`SELECT COALESCE(SUM(broj), 0) broj FROM statistika WHERE dan BETWEEN ? AND ? AND vrsta = 'posetilac'`, p1, p2),
    q(`SELECT dan, broj FROM statistika WHERE dan BETWEEN ? AND ? AND vrsta = 'posetilac'`, od, DO),
    q(`SELECT COUNT(DISTINCT kljuc) kupaca, COUNT(DISTINCT CASE WHEN EXISTS (SELECT 1 FROM porudzbine x WHERE x.kljuc = p.kljuc AND x.id < p.id AND x.status != 'otkazana') THEN kljuc END) stalnih FROM porudzbine p WHERE dan BETWEEN ? AND ? AND ${VAZI}`, od, DO)
  ])).map(x => x.results);
  const st = v => r[8].filter(x => x.vrsta === v).map(({ k, broj }) => ({ k, broj })), jed = v => st(v).reduce((a, x) => a + x.broj, 0);
  return J({ od, do: DO, sada: { ...r[0][0], posetioci: jed('posetilac') }, pre: { ...r[1][0], posetioci: r[9][0].broj }, dani: r[2], posete: r[10], statusi: r[3], zadaci: r[4][0], proizvodi: r[5], placanje: r[6], gradovi: r[7], izvori: st('izvor').slice(0, 7), uredjaji: st('uredjaj'), gledani: st('gledan').slice(0, 8), levak: { posetioci: jed('posetilac'), proizvod: jed('proizvod'), korpa: jed('korpa'), kasa: jed('kasa'), porudzbine: r[0][0].sajt }, kupci: r[11][0] });
}
async function obavesti(env, db, p, vrsta) { const m = zaKupca[vrsta]?.(p); if (!m || !mejl(p.email)) return 'bez emaila'; try { await posalji(env, { na: p.email, odgovor: await podesavanje(db, 'email', undefined) || undefined, ...m }); return 'poslat'; } catch (x) { console.error('obavestenje', p.id, x.message); return 'nije poslat'; } }
async function porudzbine(req, env, db, u, deo, d) {
  const m = req.method, id = parseInt(deo[0]);
  if (!deo[0] && m === 'GET') {
    const st = u.get('status'), s = t(u.get('q'), 80), str = Math.max(1, parseInt(u.get('strana')) || 1), F = ['1=1'], B = []; const N = 40;
    if (STATUSI[st]) { F.push('status = ?'); B.push(st); } else if (st === 'uplata') F.push(`placanje = 'uplata' AND placeno = 0 AND status IN ('nova', 'potvrdjena')`); else if (st === 'slanje') F.push(`status = 'potvrdjena' AND (placanje != 'uplata' OR placeno = 1)`);
    if (s) { const l = `%${s.replace(/[%_\\]/g, '\\$&')}%`, br = s.replace(/^#/, ''); F.push(`(CAST(id AS TEXT) = ? OR ime || ' ' || prezime LIKE ? ESCAPE '\\' OR email LIKE ? ESCAPE '\\' OR telefon LIKE ? ESCAPE '\\' OR grad LIKE ? ESCAPE '\\' OR pracenje LIKE ? ESCAPE '\\')`); B.push(br, l, l, l, l, l); }
    const w = F.join(' AND '), [a, b, c] = await db.batch([db.prepare(`SELECT id, vreme, status, placeno, izvor, ime, prezime, grad, telefon, email, dostava, placanje, stavke, ukupno, pracenje, vidjena FROM porudzbine WHERE ${w} ORDER BY id DESC LIMIT ${N} OFFSET ${(str - 1) * N}`).bind(...B), db.prepare(`SELECT COUNT(*) n FROM porudzbine WHERE ${w}`).bind(...B), db.prepare('SELECT status, COUNT(*) n FROM porudzbine GROUP BY status')]);
    return J({ p: a.results.map(raz), ukupno: b.results[0].n, strana: str, poStrani: N, brojevi: Object.fromEntries(c.results.map(x => [x.status, x.n])) });
  }
  if (!deo[0] && m === 'POST') { // rucna porudzbina (telefon, Viber, Instagram, KP)
    const s = []; for (const x of Array.isArray(d.stavke) ? d.stavke.slice(0, 60) : []) { const c = Object.hasOwn(CENE, x.id) && CENE[x.id], q = Math.floor(+x.q), cena = Math.round(+x.c); if (!(q >= 1 && q <= 999) || !(cena >= 0 && cena < 1e8)) return gr('Proveri količinu i cenu.'); s.push(c ? { id: x.id, h: c[3], n: c[0], v: c[1], c: cena, q } : { n: t(x.n, 120) || 'Stavka', v: '', c: cena, q }); }
    if (!s.length) return gr('Dodaj bar jedan proizvod.'); const k = { email: t(d.email), telefon: t(d.telefon, 30), ime: t(d.ime, 80), prezime: t(d.prezime, 80), adresa: t(d.adresa), stan: t(d.stan, 100), grad: t(d.grad, 80), posta: t(d.posta, 10) };
    if (!k.ime) return gr('Upiši ime kupca.'); if (k.email && !mejl(k.email)) return gr('Email nije ispravan.'); if (!k.email && !tel(k.telefon)) return gr('Upiši telefon ili email.');
    const zb = s.reduce((a, x) => a + x.c * x.q, 0), pop = Math.min(zb, Math.max(0, Math.round(+d.popust) || 0)), p = { ...k, stavke: s, medjuzbir: zb, popust: pop, ukupno: zb - pop, izvor: t(d.izvor, 20) || 'telefon', placanje: d.placanje === 'uplata' ? 'uplata' : 'pouzece', dostava: d.dostava === 'licno' ? 'licno' : 'bex', napomena: red(d.napomena, 2000), status: 'potvrdjena', token: nasumicno() };
    p.id = await upisi(db, p); await dogadjaj(db, p.id, 'nova', `Uneta ručno (${p.izvor})`).run(); await db.prepare('UPDATE porudzbine SET vidjena = 1 WHERE id = ?').bind(p.id).run(); const em = d.obavesti && k.email ? await obavesti(env, db, p, 'potvrdjena') : undefined; return J({ id: p.id, email: em });
  }
  if (!id) return gr('Ne postoji', 404); const p = raz(await db.prepare('SELECT * FROM porudzbine WHERE id = ?').bind(id).first()); if (!p) return gr('Porudžbina ne postoji', 404);
  if (!deo[1] && m === 'GET') { const [a, b] = await db.batch([db.prepare('SELECT vreme, tip, tekst FROM dogadjaji WHERE porudzbina = ? ORDER BY id DESC').bind(id), db.prepare(`SELECT COUNT(*) broj, COALESCE(SUM(status IN ('otkazana', 'vracena')), 0) lose, COALESCE(SUM(CASE WHEN ${VAZI} THEN ukupno END), 0) promet FROM porudzbine WHERE kljuc = ? AND id != ?`).bind(p.kljuc, id), db.prepare('UPDATE porudzbine SET vidjena = 1 WHERE id = ? AND vidjena = 0').bind(id)]); return J({ ...p, istorija: a.results, ranije: b.results[0] }); }
  if (!deo[1] && m === 'PATCH') {
    const S = [], B = [], D = []; let em; const st = (k, v) => { S.push(k + ' = ?'); B.push(v); p[k] = v; };
    if (d.pracenje !== undefined && t(d.pracenje, 60) !== (p.pracenje || '')) { st('pracenje', t(d.pracenje, 60)); if (p.pracenje) D.push(dogadjaj(db, id, 'slanje', 'Broj pošiljke: ' + p.pracenje)); }
    if (d.napomena !== undefined) st('napomena', red(d.napomena, 2000));
    if (d.placeno !== undefined && +!!d.placeno !== p.placeno) { st('placeno', d.placeno ? 1 : 0); D.push(dogadjaj(db, id, 'placanje', d.placeno ? 'Označeno kao plaćeno' : 'Označeno kao neplaćeno')); }
    if (d.status !== undefined && d.status !== p.status) { if (!STATUSI[d.status]) return gr('Nepoznat status'); st('status', d.status); D.push(dogadjaj(db, id, d.status, 'Status: ' + STATUSI[d.status])); if (d.status === 'isporucena' && p.placanje === 'pouzece' && !p.placeno) { st('placeno', 1); D.push(dogadjaj(db, id, 'placanje', 'Naplaćeno pouzećem')); } if (d.obavesti) { em = await obavesti(env, db, p, d.status); D.push(dogadjaj(db, id, 'email', em === 'poslat' ? 'Kupac obavešten emailom' : em === 'bez emaila' ? 'Kupac nema email, obavesti ga porukom' : 'Email kupcu nije poslat')); } }
    if (S.length) await db.batch([db.prepare(`UPDATE porudzbine SET ${S.join(', ')} WHERE id = ?`).bind(...B, id), ...D]); return J({ ok: true, email: em, status: p.status, placeno: p.placeno });
  }
  if (deo[1] === 'poruka' && m === 'POST') { const x = red(d.tekst, 5000), kan = t(d.kanal, 20); if (!x) return gr('Poruka je prazna.'); if (kan === 'email') { if (!mejl(p.email)) return gr('Kupac nema email.'); try { await posalji(env, { na: p.email, odgovor: await podesavanje(db, 'email', undefined) || undefined, naslov: t(d.naslov, 150) || `Porudžbina #${id} | LuxLight`, html: `<p style="white-space:pre-line">${e(x)}</p>${kraj}` }); } catch (y) { console.error('poruka', id, y.message); return gr('Email nije poslat. Proveri podešavanje slanja.', 503); } } await dogadjaj(db, id, 'poruka', `${{ email: 'Poslat email', viber: 'Otvoren Viber', whatsapp: 'Otvoren WhatsApp' }[kan] || 'Poruka'}: ${x.slice(0, 300)}`).run(); return J({ ok: true }); }
  if (deo[1] === 'beleska' && m === 'POST') { const x = red(d.tekst, 1000); if (!x) return gr('Beleška je prazna.'); await dogadjaj(db, id, 'beleska', x).run(); return J({ ok: true }); }
  return gr('Ne postoji', 404);
}
const broj = (x, min, max) => { const n = Math.round(+x); return Number.isFinite(n) && n >= min && n <= max ? n : null; };
export async function admin(p, req, env, ctx) {
  const url = new URL(req.url), u = url.searchParams, deo = p.slice('/api/admin/'.length).split('/').filter(Boolean).map(x => decodeURIComponent(x)), sta = deo.shift(), m = req.method; let d = {};
  if (m !== 'GET') { if (new URL(req.headers.get('origin') || 'http://x').host !== url.host) return gr('Nije dozvoljeno', 403); const x = await req.text(); if (x.length > 200000) return gr('Prevelik zahtev', 413); try { d = x ? JSON.parse(x) : {}; } catch { return gr('Neispravan zahtev'); } if (!d || typeof d !== 'object') return gr('Neispravan zahtev'); }
  let db; try { db = await baza(env); } catch (x) { console.error('baza', x.message); } if (!db) return gr('Baza trenutno nije dostupna.', 503);
  if (sta === 'prijava' && m === 'POST') return prijava(req, env, db, d);
  if (sta === 'odjava') return J({ ok: true }, 200, { 'set-cookie': `${KOL}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0` });
  if (!spremnaLozinka(env) || !(await sesija(req, env))) return gr('Prijavi se.', 401);
  const q = (s, ...b) => db.prepare(s).bind(...b);
  if (sta === 'novo') return J(await q(`SELECT (SELECT COUNT(*) FROM porudzbine WHERE status = 'nova') nove, (SELECT COUNT(*) FROM porudzbine WHERE vidjena = 0) nevidjene, (SELECT MAX(id) FROM porudzbine) poslednja, (SELECT COUNT(*) FROM poruke WHERE resena = 0) poruke`).first());
  if (sta === 'pregled') return pregled(db, u);
  if (sta === 'vest') { const v = await podesavanje(db, 'vest', ''); return J({ ...(v ? JSON.parse(v) : {}), nove: (await q(`SELECT COUNT(*) n FROM porudzbine WHERE status = 'nova'`).first()).n }); }
  if (sta === 'push') {
    if (m === 'GET') return J({ kljuc: (await kljucevi(db)).j, uredjaji: await uredjaji(db) });
    if (m === 'POST' && deo[0] === 'proba') { const n = await javi(env, db, url.origin, { naslov: 'Obaveštenja rade', tekst: 'Ovako će ti telefon javiti kad stigne porudžbina.', url: '/admin#porudzbine' }); return n ? J({ ok: true, poslato: n }) : gr('Nijedan uređaj nije primio obaveštenje. Isključi ga pa uključi ponovo.', 502); }
    if (m === 'POST') { const ep = String(d.endpoint || '').slice(0, 1000); if (!ispravan(ep, env)) return gr('Ovaj pregledač ne podržava obaveštenja.'); if ((await q('SELECT COUNT(*) n FROM uredjaji WHERE endpoint != ?', ep).first()).n >= 10) return gr('Najviše 10 uređaja. Ukloni neki pa probaj ponovo.'); await q('INSERT OR REPLACE INTO uredjaji VALUES (?, ?, ?)', ep, t(d.naziv, 60) || 'Uređaj', sada()).run(); return J({ ok: true, id: (await sha(ep)).slice(0, 16) }); }
    if (m === 'DELETE') { for (const x of (await q('SELECT endpoint FROM uredjaji').all()).results) if ((await sha(x.endpoint)).slice(0, 16) === deo[0]) await q('DELETE FROM uredjaji WHERE endpoint = ?', x.endpoint).run(); return J({ ok: true }); } }
  if (sta === 'porudzbine') return porudzbine(req, env, db, u, deo, d);
  if (sta === 'kupci') { if (deo[0]) { const { results } = await q('SELECT id, vreme, status, placeno, ukupno, ime, prezime, email, telefon, adresa, grad, posta, stavke FROM porudzbine WHERE kljuc = ? ORDER BY id DESC LIMIT 100', deo[0]).all(); return J(results.map(raz)); }
    return J((await q(`SELECT kljuc, ime, prezime, email, telefon, grad, MAX(id) poslednja, MAX(vreme) vreme, COUNT(*) broj, SUM(CASE WHEN ${VAZI} THEN ukupno ELSE 0 END) promet, SUM(status IN ('otkazana', 'vracena')) lose FROM porudzbine GROUP BY kljuc ORDER BY poslednja DESC LIMIT 2000`).all()).results); }
  if (sta === 'izvoz') return J((await q('SELECT id, vreme, status, placeno, izvor, ime, prezime, email, telefon, adresa, stan, posta, grad, dostava, placanje, stavke, medjuzbir, popust, kod, ukupno, partner, pracenje FROM porudzbine ORDER BY id DESC LIMIT 5000').all()).results.map(raz));
  if (sta === 'izmene') {
    if (m === 'GET') return J(await izmene(db));
    if (m === 'PUT') { const U = [], B = []; const pr = typeof d.handle === 'string' ? t(d.handle) : ''; if (pr && d.skriven !== undefined) d.skriven ? U.push(['p:' + pr, '{"skriven":1}']) : B.push('p:' + pr);
      for (const x of Array.isArray(d.v) ? d.v.slice(0, 600) : []) { if (!Object.hasOwn(CENE, x.id)) return gr('Nepoznat proizvod'); const c = broj(x.c, 1, 1e8), s = x.s ? broj(x.s, 1, 1e8) : 0; if (c == null || s == null) return gr('Cena mora biti ceo broj veći od nule.'); if (s && s <= c) return gr('Stara cena mora biti veća od nove.'); const o = CENE[x.id], nema = x.n ? 1 : 0; c === o[2] && s === (o[5] || 0) && nema === o[4] ? B.push('v:' + x.id) : U.push(['v:' + x.id, JSON.stringify({ c, s, n: nema })]); }
      await db.batch([q('DELETE FROM izmene WHERE kljuc IN (SELECT value FROM json_each(?))', JSON.stringify(B)), q(`INSERT OR REPLACE INTO izmene SELECT json_extract(value, '$[0]'), json_extract(value, '$[1]') FROM json_each(?)`, JSON.stringify(U))]); return J(await izmene(db)); } }
  if (sta === 'kodovi') {
    if (m === 'GET') return J((await q('SELECT * FROM kodovi ORDER BY aktivan DESC, kod').all()).results);
    if (m === 'DELETE') { await q('DELETE FROM kodovi WHERE kod = ?', deo[0]).run(); return J({ ok: true }); }
    if (m === 'PUT') { const k = t(d.kod, 30).toUpperCase().replace(/\s+/g, ''), tip = d.tip === 'iznos' ? 'iznos' : 'procenat', v = broj(d.vrednost, 1, tip === 'procenat' ? 100 : 1e7); if (!/^[A-Z0-9ČĆŽŠĐ_-]{3,30}$/.test(k)) return gr('Kod: 3 do 30 slova i brojeva.'); if (v == null) return gr(tip === 'procenat' ? 'Popust je od 1 do 100%.' : 'Upiši iznos popusta.'); if (d.do && !DATUM.test(d.do)) return gr('Datum nije ispravan.');
      await q('INSERT INTO kodovi (kod, tip, vrednost, minimum, do, najvise, prva, aktivan) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (kod) DO UPDATE SET tip = excluded.tip, vrednost = excluded.vrednost, minimum = excluded.minimum, do = excluded.do, najvise = excluded.najvise, prva = excluded.prva, aktivan = excluded.aktivan', k, tip, v, broj(d.minimum || 0, 0, 1e8) ?? 0, d.do || null, broj(d.najvise || 0, 0, 1e6) || null, d.prva ? 1 : 0, d.aktivan === false ? 0 : 1).run(); return J({ ok: true, kod: k }); } }
  if (sta === 'poruke') {
    if (m === 'GET') return J({ poruke: (await q('SELECT * FROM poruke ORDER BY resena, id DESC LIMIT 300').all()).results, prijave: (await q('SELECT * FROM prijave ORDER BY vreme DESC LIMIT 5000').all()).results });
    const x = await q('SELECT * FROM poruke WHERE id = ?', parseInt(deo[0]) || 0).first(); if (!x) return gr('Ne postoji', 404);
    if (m === 'PATCH') { await q('UPDATE poruke SET resena = ? WHERE id = ?', d.resena ? 1 : 0, x.id).run(); return J({ ok: true }); }
    if (m === 'POST') { const o = red(d.tekst, 5000); if (!o) return gr('Odgovor je prazan.'); try { await posalji(env, { na: x.email, odgovor: await podesavanje(db, 'email', undefined) || undefined, naslov: 'Re: ' + (x.tema || 'Vaša poruka') + ' | LuxLight', html: `<p style="white-space:pre-line">${e(o)}</p><blockquote style="border-left:3px solid #e5e7eb;margin:18px 0;padding-left:12px;color:#6b7280;white-space:pre-line">${e(x.tekst)}</blockquote>${kraj}` }); } catch { return gr('Email nije poslat. Proveri podešavanje slanja.', 503); } await q('UPDATE poruke SET resena = 1, odgovor = ? WHERE id = ?', o, x.id).run(); return J({ ok: true }); } }
  if (sta === 'napustene') { if (m === 'GET') return J((await q('SELECT * FROM napustene ORDER BY resena, vreme DESC LIMIT 200').all()).results.map(raz)); if (m === 'PATCH') { await q('UPDATE napustene SET resena = ? WHERE id = ?', d.resena ? 1 : 0, deo[0] || '').run(); return J({ ok: true }); } if (m === 'DELETE') { await q('DELETE FROM napustene WHERE id = ?', deo[0] || '').run(); return J({ ok: true }); } }
  if (sta === 'probni-email' && m === 'POST') { if (!env.RESEND_API_KEY) return gr('Slanje emailova još nije podešeno.'); const na = await podesavanje(db, 'email', '') || env.EMAIL_ZA || CFG.emailPorudzbine; try { await posalji(env, { na, naslov: 'Probni email | LuxLight', html: '<h2 style="margin:0 0 10px">Emailovi rade</h2><p>Ovako će ti stizati nove porudžbine, a kupcima potvrde.</p>' }); } catch (x) { return gr(`Resend nije primio poruku (${x.message}). Proveri ključ i da li je domen u Resend-u potvrđen.`, 502); } return J({ ok: true, na }); }
  if (sta === 'podesavanja') { if (m === 'GET') return J({ ...Object.fromEntries((await q(`SELECT kljuc, vrednost FROM podesavanja WHERE kljuc IN ('email', 'sabloni')`).all()).results.map(x => [x.kljuc, x.vrednost])), _email: !!env.RESEND_API_KEY, _korisnik: env.ADMIN_KORISNIK || 'hassan', _emailPodrazumevani: env.EMAIL_ZA || CFG.emailPorudzbine, _racun: CFG.racun, _primalac: CFG.primalac, _telefon: CFG.telefon, _sajt: url.origin });
    if (m === 'PUT') { if (d.email !== undefined && d.email && !mejl(t(d.email))) return gr('Email nije ispravan.'); const S = ['email', 'sabloni'].filter(k => d[k] !== undefined).map(k => q('INSERT OR REPLACE INTO podesavanja VALUES (?, ?)', k, k === 'sabloni' ? JSON.stringify(d.sabloni).slice(0, 20000) : t(d[k]))); if (S.length) await db.batch(S); return J({ ok: true }); } }
  return gr('Ne postoji', 404);
}
