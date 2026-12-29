// Cloudflare Worker: servira sajt, prima porudzbine, poruke i prijave, i radi API admin panela.
import { CENE, CFG } from './podaci.js';
import { baza, sada, dan, t, red, mejl, tel, din, J, gr, nasumicno, dogadjaj, podesavanje, upisi, izmene, proveriKod } from './baza.js';
import { posalji, poruka, dobrodoslica, zaVlasnika, zaKupca } from './mejl.js';
import { podsetnici, odjava } from './podsetnici.js';
import { admin, sesija } from './admin.js';
import { asistent } from './asistent.js';
import { nalog } from './nalog.js';
import { javi } from './push.js';
const REZERVNI = { LUXLIGHT10: 10, LUXLIGHT5: 5 }, KOD_DOBRODOSLICE = 'Luxlight5', MIN_KOD = 5000, ISPOD_MIN = `Ovaj kod važi za porudžbine od ${din(MIN_KOD)}.`; // koristi se samo ako baza ne radi
const slug = h => h.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/[^\w-]+/g, '-').toLowerCase();
const bazaIli = async env => { try { return await baza(env); } catch (x) { console.error('baza', x.message); return null; } };
const nazivi = { komplet: 'Komplet', boja: 'Boja', tip_reflektora: 'Tip reflektora', snaga_reflektora: 'Snaga', sijalice: 'Sijalice' };
const zaRadnju = async (env, db) => (db && await podesavanje(db, 'email').catch(() => '')) || env.EMAIL_ZA || CFG.emailPorudzbine;
// Stavke iz korpe -> proverene stavke sa cenama iz kataloga i panela
function stavke(ulaz, iz) {
  if (!Array.isArray(ulaz) || !ulaz.length || ulaz.length > 100) return { greska: gr('Korpa je prazna.') };
  const s = [];
  for (const x of ulaz) { const c = Object.hasOwn(CENE, x.id) && CENE[x.id], i = iz?.v[x.id], q = Math.floor(+x.q); if (!c || (i ? i.n : c[4]) || iz?.s.includes(c[3])) return { greska: gr('Neki proizvod više nije dostupan.', 409, { cene: true }) }; if (!(q >= 1 && q <= 999)) return { greska: gr('Neispravna količina.') }; s.push({ id: x.id, h: c[3], n: c[0], v: c[1], c: i ? i.c : c[2], q, m: Object.entries(nazivi).filter(([a]) => x.m?.[a]).map(([a, b]) => `${b}: ${t(x.m[a], 80)}`) }); }
  return { s, zbir: s.reduce((a, x) => a + x.c * x.q, 0) };
}
async function porudzbina(d, env, ctx, osnova) {
  if (d.website) return gr('Porudžbina nije mogla da bude poslata.');
  const k = { email: t(d.email), ime: t(d.ime, 80), prezime: t(d.prezime, 80), adresa: t(d.adresa), stan: t(d.stan, 100), grad: t(d.grad, 80), opstina: t(d.opstina, 80), posta: t(d.posta, 10), telefon: t(d.telefon, 30), partner: t(d.partner, 60), uredjaj: /^[\w-]{8,64}$/.test(String(d.uredjaj || '')) ? String(d.uredjaj) : '' };
  if (!mejl(k.email) || !k.ime || !k.prezime || !k.adresa || !k.grad || !/^\d{5}$/.test(k.posta)) return gr('Proverite podatke za dostavu.'); if (!tel(k.telefon)) return gr('Upišite telefon, kurir zove pre isporuke.');
  if (!['uplata', 'pouzece'].includes(d.placanje) || !['bex', 'licno'].includes(d.dostava)) return gr('Izaberite način dostave i plaćanja.');
  const db = await bazaIli(env); let iz = null; if (db) try { iz = await izmene(db); } catch { }
  const { s, zbir, greska } = stavke(d.stavke, iz); if (greska) return greska;
  const kod = t(d.kod, 40).toUpperCase(); let popust = 0;
  if (kod) { let r; try { r = db && await proveriKod(db, kod, zbir, k); } catch { } r ??= null; if (!r) r = Object.hasOwn(REZERVNI, kod) ? (zbir < MIN_KOD ? { greska: ISPOD_MIN } : { popust: Math.round(zbir * REZERVNI[kod] / 100) }) : { greska: 'Ovaj kod za popust nije ispravan.' }; if (r.greska) return gr(r.greska, 409, { kod: true }); popust = r.popust; }
  const ukupno = zbir - popust; if (d.ocekivano != null && +d.ocekivano !== ukupno) return gr('Cene su se promenile.', 409, { cene: true });
  const p = { ...k, stavke: s, medjuzbir: zbir, popust, kod, ukupno, placanje: d.placanje, dostava: d.dostava, token: nasumicno(), izvor: 'sajt', placeno: 0, osnova, kanal: izvor(t(d.kanal, 60), new URL(osnova).hostname) }; let upisana = false;
  if (db) try { p.id = await upisi(db, p); upisana = true; } catch (x) { console.error('upis', x.message); }
  p.id ??= Math.floor((Date.now() - 1767225600000) / 1000);
  const pl = d.placanje === 'uplata' ? 'Uplata na račun (IPS QR)' : 'Pouzeće';
  const uRadnju = async () => posalji(env, { vrsta: 'radnja', na: await zaRadnju(env, db), odgovor: k.email, naslov: `Nova porudžbina #${p.id} – ${din(ukupno)} – ${pl}`, html: zaVlasnika(p, pl, upisana) });
  if (!upisana) { try { await uRadnju(); } catch (x) { console.error('porudzbina', p.id, x.message); return gr('Došlo je do greške pri slanju.', 503); } } else ctx.waitUntil(uRadnju().catch(x => console.error('obavestenje', p.id, x.message)));
  if (upisana) ctx.waitUntil(javi(env, db, osnova, { naslov: `Nova porudžbina #${p.id}: ${din(ukupno)}`, tekst: `${k.ime} ${k.prezime}, ${k.grad}. ${d.placanje === 'uplata' ? 'Uplata na račun' : 'Pouzeće'}, ${s.reduce((a, x) => a + x.q, 0)} kom.`, url: `/admin#porudzbine/${p.id}` }).catch(x => console.error('push', x.message)));
  ctx.waitUntil((async () => {
    if (upisana) { const Q = [dogadjaj(db, p.id, 'nova', 'Porudžbina primljena sa sajta')]; if (kod) Q.push(db.prepare('UPDATE kodovi SET iskoriscen = iskoriscen + 1 WHERE kod = ?').bind(kod)); const N = [t(d.korpa, 40), k.email.toLowerCase()], zap = v => `INSERT INTO statistika SELECT '${dan()}', '${v === 1 ? 'spasena' : 'spaseno_rsd'}', '', ${v === 1 ? 1 : Math.round(ukupno)} FROM napustene WHERE (id = ? OR lower(email) = ?) AND korak > 0 LIMIT 1 ON CONFLICT (dan, vrsta, kljuc) DO UPDATE SET broj = broj + excluded.broj`; Q.push(db.prepare(zap(1)).bind(...N), db.prepare(zap(2)).bind(...N), db.prepare('DELETE FROM napustene WHERE id = ? OR lower(email) = ?').bind(...N)); await db.batch(Q).catch(x => console.error('dogadjaj', x.message)); }
    if (!upisana) p.token = ''; const m = zaKupca.nova(p); await posalji(env, { vrsta: 'porudzbina-nova', na: k.email, odgovor: await zaRadnju(env, db), ...m });
  })().catch(x => console.error('potvrda', p.id, x.message)));
  return J({ broj: String(p.id), kljuc: upisana ? p.token : undefined, email: !!env.RESEND_API_KEY, ukupno, popust, racun: d.placanje === 'uplata' ? CFG.racun : undefined, primalac: CFG.primalac });
}
/* ---------- posete: bez kolacica, bez cuvanja IP adrese ---------- */
const BOT = /bot|crawl|spider|slurp|preview|facebookexternal|headless|lighthouse|monitor|curl|wget/i, VR = new Set(['poseta', 'proizvod', 'korpa', 'kasa', 'tu']);
const IZV = [[/^mejl$/, 'Mejl podsetnik'], [/^partner$/, 'Partneri'], [/instagram|ig\b/, 'Instagram'], [/tiktok/, 'TikTok'], [/facebook|fb\b|messenger/, 'Facebook'], [/google/, 'Google'], [/kupujemprodajem|^kp$/, 'KupujemProdajem'], [/youtube|youtu\.be/, 'YouTube'], [/viber/, 'Viber'], [/whatsapp|wa\.me/, 'WhatsApp'], [/bing|yahoo|duckduckgo/, 'Druge pretrage'], [/chatgpt|openai|claude|perplexity|gemini/, 'AI asistenti']];
const izvor = (s, host) => { s = t(s, 100).toLowerCase(); if (!s || s === host || s.endsWith('.' + host)) return 'Direktno'; return IZV.find(([r]) => r.test(s))?.[1] || s.replace(/^www\./, '').slice(0, 40); };
// ulazna strana: samo adrese koje na sajtu stvarno postoje
const POZN = new Set(Object.values(CENE).map(x => x[3])), ulaz = p => { let x = t(p, 160); try { x = decodeURIComponent(x); } catch { } if (x.startsWith('/products/')) return POZN.has(x.slice(10)) ? x : 'ostalo'; return /^\/(products(\?category=[\wčćžšđ-]{2,60})?|[a-z]{0,20}(\/success)?)$/i.test(x) ? x : 'ostalo'; };
async function poseta(req, env, d) {
  const ua = req.headers.get('user-agent') || '', db = await bazaIli(env); if (!db || !ua || BOT.test(ua) || !VR.has(d.v)) return;
  const D = dan(), h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${D}|${req.headers.get('cf-connecting-ip')}|${ua}|${env.ADMIN_LOZINKA || ''}`)))].slice(0, 10).map(x => x.toString(16).padStart(2, '0')).join('');
  const plus = (v, k = '') => db.prepare('INSERT INTO statistika VALUES (?, ?, ?, 1) ON CONFLICT (dan, vrsta, kljuc) DO UPDATE SET broj = broj + 1').bind(D, v, k);
  const prvi = async v => (await db.prepare('INSERT OR IGNORE INTO posetioci VALUES (?, ?, ?)').bind(D, h, v).run()).meta.changes > 0, Q = [];
  const uredjaj = /ipad|tablet/i.test(ua) ? 'Tablet' : /mobi|android|iphone/i.test(ua) ? 'Telefon' : 'Računar', mesto = req.cf?.city ? `${t(req.cf.city, 60)}|${t(req.cf.country, 2)}` : '', s = Math.floor(Date.now() / 1000);
  // ko je sada na sajtu; vlasnik prijavljen u panel na istom uredjaju se ne racuna. Posle 5 minuta pauze pocinje nova poseta.
  if (['poseta', 'tu'].includes(d.v) && !(env.ADMIN_LOZINKA && await sesija(req, env))) Q.push(db.prepare(`INSERT INTO prisutni VALUES (?1, ?2, ?2, ?3, ?4, ?5, ?6, ?7) ON CONFLICT (hes) DO UPDATE SET od = CASE WHEN ?2 - vreme > 300 THEN ?2 ELSE od END, izvor = CASE WHEN ?2 - vreme > 300 THEN ?6 ELSE izvor END, vreme = ?2, strana = ?3, mesto = ?4, korpa = ?7`).bind(h, s, ulaz(d.p), mesto, uredjaj, izvor(d.u || d.r, new URL(req.url).hostname), d.k ? 1 : 0));
  if (d.v === 'tu') { if (Q.length) await db.batch(Q); return; }
  if (d.v === 'poseta') { Q.push(plus('strana')); if (await prvi('posetilac')) Q.push(plus('posetilac'), plus('izvor', izvor(d.u || d.r, new URL(req.url).hostname)), plus('drzava', /^[A-Z]{2}$/.test(req.cf?.country) ? req.cf.country : ''), ...(mesto ? [plus('mesto', mesto)] : []), plus('ulaz', ulaz(d.p)), plus('uredjaj', uredjaj)); const rf = String(d.rf || '').trim().toLowerCase().slice(0, 40); if (rf && /^[\p{L}\p{N}._-]+$/u.test(rf) && await prvi('pk:' + rf)) Q.push(plus('partner_klik', rf)); }
  else { if (await prvi(d.v)) Q.push(plus(d.v)); if (d.v === 'proizvod' && d.h) Q.push(plus('gledan', t(d.h, 120))); }
  if (Math.random() < .01) { const p = dan(new Date(Date.now() - 2 * 864e5)); Q.push(db.prepare('DELETE FROM posetioci WHERE dan < ?').bind(p), db.prepare('DELETE FROM napustene WHERE vreme < ?').bind(new Date(Date.now() - 30 * 864e5).toISOString()), db.prepare('DELETE FROM pokusaji WHERE do < ?').bind(Math.floor(Date.now() / 1000))); }
  if (Q.length) await db.batch(Q);
}
async function potvrda(req, env, u, d, ctx) {
  const id = parseInt(req.method === 'GET' ? u.searchParams.get('b') : d.b) || 0, k = t(req.method === 'GET' ? u.searchParams.get('k') : d.k, 64), db = await bazaIli(env); if (!db) return gr('Trenutno nije dostupno. Pozovite nas na ' + CFG.telefon + '.', 503);
  const p = k.length === 32 && await db.prepare('SELECT id, ime, vreme, status, placeno, ukupno, popust, placanje, dostava, pracenje, stavke FROM porudzbine WHERE id = ? AND token = ?').bind(id, k).first(); if (!p) return gr('Link nije ispravan ili je istekao.', 404);
  if (req.method === 'POST' && p.status === 'nova') { const n = d.odgovor === 'ne' ? 'otkazana' : 'potvrdjena'; await db.batch([db.prepare(`UPDATE porudzbine SET status = ?, vidjena = 0 WHERE id = ? AND status = 'nova'`).bind(n, id), dogadjaj(db, id, n, n === 'potvrdjena' ? 'Kupac je potvrdio porudžbinu preko linka' : 'Kupac je otkazao porudžbinu preko linka')]); p.status = n; ctx.waitUntil(javi(env, db, u.origin, { naslov: `#${id}: kupac je ${n === 'potvrdjena' ? 'potvrdio' : 'otkazao'} porudžbinu`, tekst: `${p.ime}, ${din(p.ukupno)}`, url: `/admin#porudzbine/${id}` }).catch(x => console.error('push', x.message))); }
  return J({ broj: p.id, ime: p.ime, vreme: p.vreme, status: p.status, placeno: p.placeno, dostava: p.dostava, pracenje: p.pracenje, ...(p.placanje === 'uplata' && !p.placeno ? { racun: CFG.racun, primalac: CFG.primalac } : {}), ukupno: p.ukupno, popust: p.popust, placanje: p.placanje, stavke: JSON.parse(p.stavke).map(({ n, v, c, q }) => ({ n, v, c, q })) });
}
// Zahtev za povrat sa strane porudzbine: stize medju poruke u panelu
async function povrat(env, u, d, ctx) {
  const id = parseInt(d.b) || 0, k = t(d.k, 64), razlog = red(d.razlog, 1500), db = await bazaIli(env); if (!db) return gr('Trenutno nije dostupno. Pozovite nas na ' + CFG.telefon + '.', 503); if (!razlog) return gr('Napišite ukratko šta vraćate i zašto.');
  const p = k.length === 32 && await db.prepare('SELECT id, ime, prezime, email, status, ukupno FROM porudzbine WHERE id = ? AND token = ?').bind(id, k).first(); if (!p) return gr('Link nije ispravan ili je istekao.', 404); if (!['poslata', 'isporucena'].includes(p.status)) return gr('Povrat može da se zatraži kad porudžbina stigne.');
  const tema = `Povrat porudžbine #${id}`; if (await db.prepare('SELECT 1 FROM poruke WHERE tema = ? AND resena = 0').bind(tema).first()) return J({ ok: true, vec: true });
  await db.batch([db.prepare('INSERT INTO poruke (vreme, ime, email, tema, tekst) VALUES (?, ?, ?, ?, ?)').bind(sada(), `${p.ime} ${p.prezime}`, p.email, tema, razlog), dogadjaj(db, id, 'poruka', 'Kupac traži povrat: ' + razlog.slice(0, 300)), db.prepare('UPDATE porudzbine SET vidjena = 0 WHERE id = ?').bind(id)]);
  ctx.waitUntil(Promise.all([javi(env, db, u.origin, { naslov: `Zahtev za povrat #${id}`, tekst: `${p.ime}: ${razlog.slice(0, 120)}`, url: `/admin#porudzbine/${id}` }), zaRadnju(env, db).then(za => posalji(env, { vrsta: 'radnja', na: za, odgovor: p.email, naslov: tema, html: poruka(`${razlog}\n\n${p.ime} ${p.prezime}, ${p.email}`, { naslov: tema, sajt: u.origin }) }))]).catch(x => console.error('povrat', x.message))); return J({ ok: true });
}
let kes = { v: 0, d: { v: {}, s: [] } };
async function api(p, req, env, ctx) {
  const u = new URL(req.url); if (p.startsWith('/api/admin/')) return admin(p, req, env, ctx);
  if (p === '/api/izmene' && req.method === 'GET') { try { if (Date.now() - kes.v > 15e3) { const db = await bazaIli(env); if (db) kes = { v: Date.now(), d: { ...await izmene(db), a: (await db.prepare(`SELECT vrednost v FROM podesavanja WHERE kljuc = 'asistent'`).first())?.v === '0' ? 0 : 1 } }; } } catch (x) { console.error('izmene', x.message); } return J(kes.d, 200, { 'cache-control': 'public, max-age=15' }); }
  if (p === '/api/potvrda' && req.method === 'GET') return potvrda(req, env, u, null, ctx);
  if (p === '/api/korpa' && req.method === 'GET') { const id = t(u.searchParams.get('i'), 40), db = await bazaIli(env), r = db && /^[0-9a-f-]{36}$/.test(id) && await db.prepare('SELECT stavke FROM napustene WHERE id = ?').bind(id).first(); return r ? J({ stavke: JSON.parse(r.stavke).map(({ id, q, m }) => ({ id, q, m })) }) : gr('Ova korpa više nije sačuvana.', 404); }
  if (p === '/api/odjava' && req.method === 'POST') return odjava(u, env);
  const jeNalog = p === '/api/nalog' || p.startsWith('/api/nalog/'); if (jeNalog && req.method === 'GET') return nalog(p, req, env, ctx, {});
  if (req.method !== 'POST' && !(jeNalog && ['PUT', 'DELETE'].includes(req.method))) return gr('Nije dozvoljeno', 405);
  const o = req.headers.get('origin'); if ((o || jeNalog || p === '/api/asistent') && new URL(o || 'http://x').host !== u.host) return gr('Nije dozvoljeno', 403);
  const lim = p === '/api/p' || (jeNalog && req.method === 'PUT') ? env.POSETE : env.OGRANICENJE; if (lim) { const { success } = await lim.limit({ key: p + (req.headers.get('cf-connecting-ip') || '') }); if (!success) return p === '/api/p' ? new Response(null, { status: 204 }) : gr('Previše pokušaja. Sačekajte minut pa probajte ponovo.', 429); }
  let d; try { const x = await req.text(); if (x.length > 60000) return gr('Prevelik zahtev', 413); d = x || !jeNalog ? JSON.parse(x) : {}; } catch { return gr('Neispravan zahtev'); } if (!d || typeof d !== 'object') return gr('Neispravan zahtev');
  if (p === '/api/p') { ctx.waitUntil(poseta(req, env, d).catch(x => console.error('poseta', x.message))); return new Response(null, { status: 204 }); }
  if (jeNalog) return nalog(p, req, env, ctx, d);
  if (p === '/api/asistent') return asistent(req, env, ctx, d);
  if (p === '/api/porudzbina') return porudzbina(d, env, ctx, u.origin);
  if (p === '/api/potvrda') return potvrda(req, env, u, d, ctx);
  if (p === '/api/povrat') return povrat(env, u, d, ctx);
  if (p === '/api/popust') { const k = t(d.kod, 40).toUpperCase(), db = await bazaIli(env); try { if (db) { const r = await proveriKod(db, k, Math.round(+d.zbir) || 0, { email: mejl(t(d.email)) ? t(d.email) : '', telefon: t(d.telefon, 30), adresa: t(d.adresa), grad: t(d.grad, 80), uredjaj: /^[\w-]{8,64}$/.test(String(d.uredjaj || '')) ? String(d.uredjaj) : '' }); return r.greska ? gr(r.greska, 404) : J({ kod: k, tip: r.tip, vrednost: r.vrednost }); } } catch { } return Object.hasOwn(REZERVNI, k) ? ((Math.round(+d.zbir) || 0) < MIN_KOD ? gr(ISPOD_MIN, 404) : J({ kod: k, tip: 'procenat', vrednost: REZERVNI[k] })) : gr('Ovaj kod za popust nije ispravan.', 404); }
  if (p === '/api/korpa') { const em = t(d.email), id = t(d.id, 40), db = await bazaIli(env); if (!db || !mejl(em) || !/^[\w-]{8,40}$/.test(id)) return J({ ok: true }); const { s, zbir } = stavke(d.stavke, await izmene(db)); if (s) await db.prepare('INSERT INTO napustene (id, vreme, ime, email, telefon, stavke, ukupno, osnova) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8) ON CONFLICT (id) DO UPDATE SET vreme = ?2, ime = ?3, email = ?4, telefon = ?5, stavke = ?6, ukupno = ?7, osnova = ?8, resena = 0, korak = CASE WHEN poslato < ?9 THEN 0 ELSE korak END').bind(id, sada(), t(d.ime, 160), em, t(d.telefon, 30), JSON.stringify(s), zbir, u.origin, new Date(Date.now() - 14 * 864e5).toISOString()).run(); return J({ ok: true }); }
  if (!['/api/kontakt', '/api/newsletter'].includes(p)) return gr('Ne postoji', 404);
  const em = t(d.email); if (!mejl(em)) return gr('Unesite ispravnu e-mail adresu.'); const db = await bazaIli(env), za = await zaRadnju(env, db); let upis = false;
  if (p === '/api/kontakt') { if (db) try { await db.prepare('INSERT INTO poruke (vreme, ime, email, tema, tekst) VALUES (?, ?, ?, ?, ?)').bind(sada(), t(`${d.ime || ''} ${d.prezime || ''}`, 160), em, t(d.tema, 60), red(d.poruka)).run(); upis = true; } catch (x) { console.error('poruka', x.message); }
    if (upis) ctx.waitUntil(javi(env, db, u.origin, { naslov: `Poruka sa sajta: ${t(d.tema, 60) || 'bez teme'}`, tekst: `${t(d.ime, 80)}: ${t(d.poruka, 120)}`, url: '/admin#poruke' }).catch(x => console.error('push', x.message)));
    const sl = posalji(env, { vrsta: 'radnja', na: za, odgovor: em, naslov: `Poruka sa sajta: ${t(d.tema, 60) || 'bez teme'}`, html: poruka(`${red(d.poruka)}\n\n${t(d.ime, 80)} ${t(d.prezime, 80)}, ${em}`, { naslov: t(d.tema, 60) || 'Poruka sa sajta', sajt: u.origin }) });
    if (upis) ctx.waitUntil(sl.catch(x => console.error('kontakt', x.message))); else try { await sl; } catch { return gr(`Trenutno ne možemo da pošaljemo. Pozovite nas na ${CFG.telefon}.`, 503); } return J({ ok: true }); }
  let nova = true; if (db) try { nova = (await db.prepare('INSERT OR IGNORE INTO prijave VALUES (?, ?)').bind(em.toLowerCase(), sada()).run()).meta.changes > 0; } catch { } if (!nova) return J({ ok: true });
  try { await posalji(env, { vrsta: 'newsletter', na: em, odgovor: za, naslov: 'Vaš kod za 5% popusta | LuxLight', html: dobrodoslica(KOD_DOBRODOSLICE, u.origin) }); return J({ ok: true }); }
  catch (x) { console.error(p, x.message); if (db) await db.prepare('DELETE FROM prijave WHERE email = ?').bind(em.toLowerCase()).run().catch(() => { }); return gr(`Trenutno ne možemo da pošaljemo. Pozovite nas na ${CFG.telefon}.`, 503); }
}
const daj = (env, u, p) => env.ASSETS.fetch(new Request(new URL(p, u), { method: 'GET' }));
export default {
  async fetch(req, env, ctx) {
    const u = new URL(req.url), p = u.pathname;
    if (p.startsWith('/api/')) { try { return await api(p, req, env, ctx); } catch (x) { console.error(p, x.stack || x.message); return gr('Došlo je do greške. Pokušajte ponovo.', 500); } }
    if (u.hostname === 'www.luxlight.rs') { u.hostname = 'luxlight.rs'; return Response.redirect(u, 301); }
    let r;
    if (p === '/products') { const k = u.searchParams.get('category'); r = await daj(env, u, k ? '/_kat/' + slug(k) : '/products'); }
    else if (p.startsWith('/products/')) { let h; try { h = decodeURIComponent(p.slice(10)); } catch { h = ''; } r = await daj(env, u, '/products/' + slug(h.replace(/\/$/, ''))); }
    else if (p.startsWith('/_kat/')) r = null; else if (['/auth', '/account'].some(x => p.startsWith(x))) return Response.redirect(new URL('/nalog', u), 302); else if (p.startsWith('/cart')) return Response.redirect(new URL('/', u), 302);
    else r = await env.ASSETS.fetch(req);
    if (r?.ok || (r && r.status >= 300 && r.status < 400 && p !== '/products')) return r;
    const n = await daj(env, u, '/404'); return new Response(n.body, { status: 404, headers: n.headers });
  },
  async scheduled(ev, env, ctx) {
    ctx.waitUntil(bazaIli(env).then(db => db && db.batch([db.prepare('DELETE FROM prisutni WHERE vreme < ?').bind(Math.floor(Date.now() / 1000) - 3600), db.prepare('DELETE FROM mejlovi WHERE vreme < ?').bind(new Date(Date.now() - 180 * 864e5).toISOString()), db.prepare('DELETE FROM razgovori WHERE izmenjeno < ?').bind(new Date(Date.now() - 30 * 864e5).toISOString())])).catch(x => console.error('prisutni', x.message)));
    ctx.waitUntil(podsetnici(env).then(n => n && console.log('podsetnika poslato', n)).catch(x => console.error('podsetnici', x.stack || x.message)));
  }
};
