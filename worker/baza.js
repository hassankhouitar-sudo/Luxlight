// Baza (Cloudflare D1). Tabele se prave same pri prvom pokretanju.
const SEMA = [
  `CREATE TABLE IF NOT EXISTS porudzbine (id INTEGER PRIMARY KEY, vreme TEXT NOT NULL, dan TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'nova', placeno INTEGER NOT NULL DEFAULT 0, izvor TEXT NOT NULL DEFAULT 'sajt', kljuc TEXT NOT NULL, email TEXT, telefon TEXT, ime TEXT, prezime TEXT, adresa TEXT, stan TEXT, grad TEXT, opstina TEXT, posta TEXT, dostava TEXT, placanje TEXT, stavke TEXT NOT NULL, medjuzbir INTEGER, popust INTEGER DEFAULT 0, kod TEXT, ukupno INTEGER NOT NULL, partner TEXT, pracenje TEXT, napomena TEXT, token TEXT NOT NULL, vidjena INTEGER NOT NULL DEFAULT 0)`,
  `CREATE INDEX IF NOT EXISTS i_por_dan ON porudzbine(dan)`, `CREATE INDEX IF NOT EXISTS i_por_status ON porudzbine(status)`, `CREATE INDEX IF NOT EXISTS i_por_kljuc ON porudzbine(kljuc)`,
  `CREATE TABLE IF NOT EXISTS dogadjaji (id INTEGER PRIMARY KEY, porudzbina INTEGER NOT NULL, vreme TEXT NOT NULL, tip TEXT NOT NULL, tekst TEXT NOT NULL)`, `CREATE INDEX IF NOT EXISTS i_dog ON dogadjaji(porudzbina)`,
  `CREATE TABLE IF NOT EXISTS poruke (id INTEGER PRIMARY KEY, vreme TEXT NOT NULL, ime TEXT, email TEXT, tema TEXT, tekst TEXT, resena INTEGER NOT NULL DEFAULT 0, odgovor TEXT)`,
  `CREATE TABLE IF NOT EXISTS prijave (email TEXT PRIMARY KEY, vreme TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS kodovi (kod TEXT PRIMARY KEY, tip TEXT NOT NULL, vrednost INTEGER NOT NULL, minimum INTEGER NOT NULL DEFAULT 0, do TEXT, najvise INTEGER, prva INTEGER NOT NULL DEFAULT 0, aktivan INTEGER NOT NULL DEFAULT 1, iskoriscen INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS izmene (kljuc TEXT PRIMARY KEY, podaci TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS statistika (dan TEXT NOT NULL, vrsta TEXT NOT NULL, kljuc TEXT NOT NULL DEFAULT '', broj INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (dan, vrsta, kljuc)) WITHOUT ROWID`,
  `CREATE TABLE IF NOT EXISTS posetioci (dan TEXT NOT NULL, hes TEXT NOT NULL, vrsta TEXT NOT NULL, PRIMARY KEY (dan, hes, vrsta)) WITHOUT ROWID`,
  `CREATE TABLE IF NOT EXISTS napustene (id TEXT PRIMARY KEY, vreme TEXT NOT NULL, ime TEXT, email TEXT, telefon TEXT, stavke TEXT NOT NULL, ukupno INTEGER, resena INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS pokusaji (kljuc TEXT PRIMARY KEY, broj INTEGER NOT NULL, do INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS podesavanja (kljuc TEXT PRIMARY KEY, vrednost TEXT NOT NULL)`,
  `INSERT INTO kodovi (kod, tip, vrednost, prva) SELECT 'LUXLIGHT10', 'procenat', 10, 1 WHERE NOT EXISTS (SELECT 1 FROM podesavanja WHERE kljuc = 'verzija')`,
  `CREATE INDEX IF NOT EXISTS i_por_email ON porudzbine(lower(email))`,
  `CREATE TABLE IF NOT EXISTS nalozi (email TEXT PRIMARY KEY, vreme TEXT NOT NULL, ime TEXT, prezime TEXT, telefon TEXT, adresa TEXT, stan TEXT, grad TEXT, opstina TEXT, posta TEXT, omiljeni TEXT NOT NULL DEFAULT '[]')`,
  `CREATE TABLE IF NOT EXISTS sesije (hes TEXT PRIMARY KEY, email TEXT NOT NULL, istice INTEGER NOT NULL)`, `CREATE INDEX IF NOT EXISTS i_ses ON sesije(email)`,
  `CREATE TABLE IF NOT EXISTS ulazi (email TEXT PRIMARY KEY, hes TEXT NOT NULL, istice INTEGER NOT NULL, pokusaja INTEGER NOT NULL DEFAULT 0, poslato INTEGER NOT NULL DEFAULT 0, danas INTEGER NOT NULL DEFAULT 0, dan TEXT)`,
  `CREATE TABLE IF NOT EXISTS uredjaji (endpoint TEXT PRIMARY KEY, naziv TEXT, vreme TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS odjave (email TEXT PRIMARY KEY, vreme TEXT NOT NULL)`
];
// Dopune postojecih tabela. Svaka se izvrsi jednom, redom; broj u podesavanjima kaze dokle se stiglo.
const DOPUNE = { 3: [`ALTER TABLE porudzbine ADD COLUMN kanal TEXT`, `ALTER TABLE napustene ADD COLUMN korak INTEGER NOT NULL DEFAULT 0`, `ALTER TABLE napustene ADD COLUMN poslato TEXT`, `ALTER TABLE napustene ADD COLUMN osnova TEXT`, `CREATE INDEX IF NOT EXISTS i_nap_email ON napustene(lower(email))`, `INSERT OR IGNORE INTO kodovi (kod, tip, vrednost) VALUES ('KORPA10', 'procenat', 10)`],
  7: [`ALTER TABLE porudzbine ADD COLUMN uredjaj TEXT`, `ALTER TABLE porudzbine ADD COLUMN adresa_kljuc TEXT`, `CREATE INDEX IF NOT EXISTS i_por_uredjaj ON porudzbine(uredjaj)`, `CREATE INDEX IF NOT EXISTS i_por_adresa ON porudzbine(adresa_kljuc)`],
  8: [`ALTER TABLE porudzbine ADD COLUMN profit INTEGER`],
  // 26.12.2026: sve cene +20% (osnovne cene u products.json su vec podignute); i cene rucno menjane u panelu idu +20%
  9: [`UPDATE izmene SET podaci = json_set(podaci, '$.c', CAST(ROUND(json_extract(podaci, '$.c') * 1.2) AS INTEGER), '$.s', CASE WHEN json_extract(podaci, '$.s') > 0 THEN CAST(ROUND(json_extract(podaci, '$.s') * 1.2) AS INTEGER) ELSE 0 END) WHERE kljuc LIKE 'v:%' AND json_extract(podaci, '$.c') > 0`],
  // 26.12.2026: svi kodovi za popust vaze tek od 5.000 RSD (vlasnik moze da promeni po kodu u panelu)
  10: [`UPDATE kodovi SET minimum = 5000 WHERE minimum < 5000`],
  // 29.12.2026: sve cene -10% (osnovne cene u products.json su vec spustene); i cene rucno menjane u panelu idu -10%
  11: [`UPDATE izmene SET podaci = json_set(podaci, '$.c', CAST((json_extract(podaci, '$.c') * 9 + 5) / 10 AS INTEGER), '$.s', CASE WHEN json_extract(podaci, '$.s') > 0 THEN CAST((json_extract(podaci, '$.s') * 9 + 5) / 10 AS INTEGER) ELSE 0 END) WHERE kljuc LIKE 'v:%' AND json_extract(podaci, '$.c') > 0`],
  // dnevnik svih poslatih mejlova (panel: Poslati mejlovi), cuva se 180 dana
  12: [`CREATE TABLE IF NOT EXISTS mejlovi (id INTEGER PRIMARY KEY AUTOINCREMENT, vreme TEXT NOT NULL, na TEXT, naslov TEXT, vrsta TEXT, html TEXT, uspeh INTEGER NOT NULL DEFAULT 1, greska TEXT)`, `CREATE INDEX IF NOT EXISTS i_mejlovi_na ON mejlovi(na)`],
  6: [`INSERT OR IGNORE INTO kodovi (kod, tip, vrednost, prva) VALUES ('LUXLIGHT5', 'procenat', 5, 1)`],
  5: [`CREATE TABLE IF NOT EXISTS razgovori (id TEXT PRIMARY KEY, vreme TEXT NOT NULL, izmenjeno TEXT NOT NULL, strana TEXT, poruke TEXT NOT NULL, broj INTEGER NOT NULL DEFAULT 0, kontakt TEXT, procitan INTEGER NOT NULL DEFAULT 0, mesto TEXT, uredjaj TEXT)`, `CREATE INDEX IF NOT EXISTS i_razg ON razgovori(izmenjeno)`],
  4: [`CREATE TABLE IF NOT EXISTS prisutni (hes TEXT PRIMARY KEY, od INTEGER NOT NULL, vreme INTEGER NOT NULL, strana TEXT, mesto TEXT, uredjaj TEXT, izvor TEXT, korpa INTEGER NOT NULL DEFAULT 0) WITHOUT ROWID`] }, VERZIJA = 12;
const verzija = db => db.prepare(`SELECT vrednost v FROM podesavanja WHERE kljuc = 'verzija'`).first().then(x => +x?.v || 0).catch(() => 0);
async function napravi(db) {
  const v = await verzija(db); if (v >= VERZIJA) return; const S = [...SEMA]; for (let i = v + 1; i <= VERZIJA; i++) S.push(...(DOPUNE[i] || [])); S.push(`INSERT INTO podesavanja VALUES ('verzija', '${VERZIJA}') ON CONFLICT (kljuc) DO UPDATE SET vrednost = '${VERZIJA}'`);
  try { await db.batch(S.map(s => db.prepare(s))); } catch (x) { if (await verzija(db) < VERZIJA) throw x; } // drugi zahtev je mozda stigao prvi
}
let spremna;
export async function baza(env) {
  if (!env.BAZA) return null;
  spremna ??= napravi(env.BAZA).catch(e => { spremna = null; throw e; });
  await spremna; return env.BAZA;
}
export const sada = () => new Date().toISOString();
const DAN = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Belgrade' });
export const dan = (d = new Date()) => DAN.format(d);
export const t = (s, n = 200) => String(s ?? '').replace(/[\u0000-\u001f]+/g, ' ').trim().slice(0, n);
export const red = (s, n = 4000) => String(s ?? '').replace(/\r/g, '').replace(/[\u0000-\u0009\u000b-\u001f]+/g, ' ').trim().slice(0, n);
export const mejl = s => /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/.test(s);
export const din = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.') + ' RSD';
// 060 123 4567, +381 60..., 00381... -> 38160...
export const tel = s => { let x = String(s ?? '').replace(/[^\d+]/g, ''); if (x.startsWith('+')) x = x.slice(1); else if (x.startsWith('00')) x = x.slice(2); else if (x.startsWith('0')) x = '381' + x.slice(1); return x.length >= 8 && x.length <= 15 ? x : ''; };
// adresa za poredjenje: mala slova, bez kvacica, razmaka i znakova (Bulevar Nemanjića, 12 = bulevar nemanjica 12)
const bezZnakova = s => String(s || '').toLowerCase().replace(/đ/g, 'dj').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
export const adresaKljuc = (adresa, grad) => { const a = bezZnakova(adresa), g = bezZnakova(grad); return a.length >= 4 && g ? `${a}|${g}` : ''; };
const staraAdresa = (adresa, grad) => { const a = String(adresa || '').toLowerCase().replace(/[ .,]/g, ''), g = String(grad || '').toLowerCase().replace(/ /g, ''); return a.length >= 4 && g ? `${a}|${g}` : ''; };
export const kljucKupca = (email, telefon) => tel(telefon) || String(email || '').toLowerCase();
export const nasumicno = (n = 16) => [...crypto.getRandomValues(new Uint8Array(n))].map(x => x.toString(16).padStart(2, '0')).join('');
export const J = (d, s = 200, h = {}) => new Response(JSON.stringify(d), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...h } });
export const gr = (x, s = 400, y = {}) => J({ greska: x, ...y }, s);
export const STATUSI = { nova: 'Nova', potvrdjena: 'Potvrđena', poslata: 'Poslata', isporucena: 'Isporučena', otkazana: 'Otkazana', vracena: 'Vraćena' };
export const dogadjaj = (db, id, tip, tekst) => db.prepare('INSERT INTO dogadjaji (porudzbina, vreme, tip, tekst) VALUES (?, ?, ?, ?)').bind(id, sada(), tip, tekst);
export const podesavanje = async (db, k, d = '') => (await db.prepare('SELECT vrednost FROM podesavanja WHERE kljuc = ?').bind(k).first())?.vrednost ?? d;

// Upis porudzbine: redni broj krece od 1001. Vraca broj.
export async function upisi(db, p, pocetak = 1001) {
  const r = await db.prepare(`INSERT INTO porudzbine (id, vreme, dan, status, placeno, izvor, kljuc, email, telefon, ime, prezime, adresa, stan, grad, opstina, posta, dostava, placanje, stavke, medjuzbir, popust, kod, ukupno, partner, napomena, kanal, token, uredjaj, adresa_kljuc)
    SELECT COALESCE(MAX(id) + 1, ?), ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ? FROM porudzbine RETURNING id`)
    .bind(pocetak, sada(), dan(), p.status || 'nova', p.placeno ? 1 : 0, p.izvor || 'sajt', kljucKupca(p.email, p.telefon), p.email || '', p.telefon || '', p.ime || '', p.prezime || '', p.adresa || '', p.stan || '', p.grad || '', p.opstina || '', p.posta || '', p.dostava || 'bex', p.placanje || 'pouzece', JSON.stringify(p.stavke), p.medjuzbir, p.popust || 0, p.kod || '', p.ukupno, p.partner || '', p.napomena || '', p.kanal || '', p.token, p.uredjaj || null, adresaKljuc(p.adresa, p.grad) || null).first();
  return r.id;
}
// Cene i dostupnost koje su promenjene u panelu
export async function izmene(db) {
  const { results } = await db.prepare('SELECT kljuc, podaci FROM izmene').all(), o = { v: {}, s: [] };
  for (const r of results) { const d = JSON.parse(r.podaci); if (r.kljuc.startsWith('v:')) o.v[r.kljuc.slice(2)] = d; else if (d.skriven) o.s.push(r.kljuc.slice(2)); }
  return o;
}
// Provera koda za popust. Vraca { kod, tip, vrednost, popust } ili { greska }.
export async function proveriKod(db, kod, zbir, kupac) {
  const k = await db.prepare('SELECT * FROM kodovi WHERE kod = ?').bind(kod).first();
  if (!k || !k.aktivan) return { greska: 'Ovaj kod za popust nije ispravan.' };
  if (k.do && k.do < dan()) return { greska: 'Ovaj kod za popust je istekao.' };
  if (k.najvise && k.iskoriscen >= k.najvise) return { greska: 'Ovaj kod za popust više nije dostupan.' };
  if (k.minimum && zbir < k.minimum) return { greska: `Ovaj kod važi za porudžbine od ${din(k.minimum)}.` };
  // kod za prvu kupovinu: ne vazi ako je ranije bila porudzbina sa istog e-maila, telefona, adrese ili uredjaja (otkazane se ne racunaju)
  if (k.prva && kupac) { const ad = adresaKljuc(kupac.adresa, kupac.grad), tl = tel(kupac.telefon), em = String(kupac.email || '').toLowerCase(), ur = String(kupac.uredjaj || '');
    if (em || tl || ad || ur) { const p = await db.prepare(`SELECT 1 FROM porudzbine WHERE status != 'otkazana' AND ((?1 != '' AND lower(email) = ?1) OR (?2 != '' AND kljuc = ?2) OR (?3 != '' AND uredjaj = ?3) OR (?4 != '' AND adresa_kljuc = ?4) OR (?5 != '' AND adresa_kljuc IS NULL AND lower(replace(replace(replace(adresa, ' ', ''), '.', ''), ',', '')) || '|' || lower(replace(grad, ' ', '')) = ?5)) LIMIT 1`).bind(em, tl || '', ur, ad, staraAdresa(kupac.adresa, kupac.grad)).first(); if (p) return { greska: 'Ovaj kod važi samo za prvu kupovinu.' }; } }
  return { kod, tip: k.tip, vrednost: k.vrednost, popust: Math.min(zbir, k.tip === 'procenat' ? Math.round(zbir * k.vrednost / 100) : k.vrednost) };
}
