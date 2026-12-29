// Automatski mejlovi za nedovrsene kupovine: posle 30 minuta, 24 i 48 sati. Pokrece ih Cloudflare na svakih 10 minuta (wrangler.jsonc, crons).
import { baza, sada, dan, mejl, podesavanje, izmene, nasumicno, t, J, gr } from './baza.js';
import { hmac, isto, b64u, utf8 } from './kripto.js';
import { posalji, zaKorpu } from './mejl.js';
import { CFG, CENE } from './podaci.js';
export const POSLE = [30, 24 * 60, 48 * 60], DNEVNO = 40, STAR = 5 * 24 * 60; // minuti; najvise mejlova dnevno; starije korpe se ne diraju
const pre = min => new Date(Date.now() - min * 6e4).toISOString();
export async function tajna(db) { const c = () => db.prepare(`SELECT vrednost v FROM podesavanja WHERE kljuc = 'tajna'`).first(); let r = await c(); if (!r) { await db.prepare(`INSERT OR IGNORE INTO podesavanja VALUES ('tajna', ?)`).bind(nasumicno(32)).run(); r = await c(); } return r.v; }
const potpis = async (db, em) => (await hmac(await tajna(db), 'odjava:' + em)).slice(0, 32);
export async function linkOdjave(db, osnova, em) { const x = `e=${b64u(utf8(em.toLowerCase()))}&k=${await potpis(db, em.toLowerCase())}`; return { jedan: `${osnova}/api/odjava?${x}`, strana: `${osnova}/odjava?${x}` }; }
export const ukljuceni = async db => (await podesavanje(db, 'podsetnici', '1')) !== '0';
export async function podsetnici(env) {
  if (!env.RESEND_API_KEY) return 0; const db = await baza(env); if (!db || !(await ukljuceni(db))) return 0;
  const q = (s, ...b) => db.prepare(s).bind(...b), danas = (await q(`SELECT COALESCE(SUM(broj), 0) n FROM statistika WHERE dan = ? AND vrsta = 'mejl_korpa'`, dan()).first()).n; let ima = DNEVNO - danas; if (ima <= 0) return 0;
  // jedna korpa po kupcu (najnovija), bez kupaca koji su u medjuvremenu porucili ili se odjavili; izmedju dva mejla bar 12 sati
  const { results } = await q(`SELECT * FROM napustene n WHERE resena = 0 AND korak < 3 AND vreme > ?1 AND vreme < CASE korak WHEN 0 THEN ?2 WHEN 1 THEN ?3 ELSE ?4 END AND (poslato IS NULL OR poslato < ?5)
    AND NOT EXISTS (SELECT 1 FROM odjave o WHERE o.email = lower(n.email)) AND NOT EXISTS (SELECT 1 FROM napustene x WHERE lower(x.email) = lower(n.email) AND (x.vreme > n.vreme OR (x.vreme = n.vreme AND x.id > n.id)))
    AND NOT EXISTS (SELECT 1 FROM porudzbine p WHERE lower(p.email) = lower(n.email) AND p.vreme > n.vreme) ORDER BY vreme LIMIT ?6`, pre(STAR), pre(POSLE[0]), pre(POSLE[1]), pre(POSLE[2]), pre(720), Math.min(10, ima)).all(); let n = 0;
  if (!results.length) return 0; const iz = await izmene(db);
  const odg = await podesavanje(db, 'email', '') || CFG.emailKontakt;
  for (const k of results) {
    // prvo se zauzme korak, pa se salje: tako isti mejl ne moze da ode dva puta
    // trenutne cene; proizvodi kojih vise nema se izostavljaju
    const stavke = JSON.parse(k.stavke).filter(x => Object.hasOwn(CENE, x.id) && !(iz.v[x.id] ? iz.v[x.id].n : CENE[x.id][4]) && !iz.s.includes(CENE[x.id][3])).map(x => ({ ...x, c: iz.v[x.id]?.c ?? CENE[x.id][2] }));
    const z = await q('UPDATE napustene SET korak = korak + 1, poslato = ? WHERE id = ? AND korak = ?', sada(), k.id, k.korak).run(); if (!z.meta.changes || !mejl(k.email) || !stavke.length) continue;
    try { await posalji(env, { vrsta: 'korpa' + (k.korak + 1), na: k.email, odgovor: odg, ...zaKorpu[k.korak]({ ...k, osnova: k.osnova || CFG.sajt, stavke, ukupno: stavke.reduce((a, x) => a + x.c * x.q, 0) }, await linkOdjave(db, k.osnova || CFG.sajt, k.email)) }); n++; await q(`INSERT INTO statistika VALUES (?, 'mejl_korpa', ?, 1) ON CONFLICT (dan, vrsta, kljuc) DO UPDATE SET broj = broj + 1`, dan(), String(k.korak + 1)).run(); }
    catch (x) { console.error('podsetnik', k.id, x.message); if (!x.status || x.status === 429 || x.status >= 500) { await q('UPDATE napustene SET korak = ?, poslato = ? WHERE id = ?', k.korak, k.poslato, k.id).run(); break; } }
  }
  return n;
}
// Odjava od podsetnika. Otvaranje linka samo prikazuje stranu; odjavljuje tek POST (dugme ili "Unsubscribe" u Gmail-u).
export async function odjava(u, env) {
  const db = await baza(env); let em = ''; try { em = new TextDecoder().decode(Uint8Array.from(atob((u.searchParams.get('e') || '').replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))); } catch { }
  if (!db || !mejl(em) || !isto(u.searchParams.get('k') || '', await potpis(db, em))) return gr('Link nije ispravan.', 400); await db.prepare('INSERT OR IGNORE INTO odjave VALUES (?, ?)').bind(t(em), sada()).run(); return J({ ok: true });
}
