// Cloudflare Worker: servira sajt i prima porudzbine, poruke i prijave.
import { CENE, CFG } from './podaci.js';
// Kodovi za popust: KOD (velikim slovima) -> procenat
const POPUSTI = { LUXLIGHT10: 10 }, KOD_DOBRODOSLICE = 'Luxlight10';
const J = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const gr = (t, s = 400, x = {}) => J({ greska: t, ...x }, s);
const e = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const t = (s, n = 200) => String(s ?? '').replace(/[\u0000-\u001f]+/g, ' ').trim().slice(0, n), red = (s, n = 4000) => String(s ?? '').trim().slice(0, n);
const din = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.') + ' RSD', mejl = s => /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/.test(s);
const slug = h => h.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/[^\w-]+/g, '-').toLowerCase();
async function posalji(env, { na, naslov, html, odgovor }) {
  if (!env.RESEND_API_KEY) throw Error('email nije podesen');
  const r = await fetch(env.RESEND_URL || 'https://api.resend.com/emails', { method: 'POST', headers: { authorization: 'Bearer ' + env.RESEND_API_KEY, 'content-type': 'application/json' }, body: JSON.stringify({ from: env.EMAIL_SA || 'LuxLight <porudzbine@luxlight.rs>', to: [na], subject: naslov, html: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#1c1f24;line-height:1.5">${html}</div>`, ...(odgovor ? { reply_to: odgovor } : {}) }) });
  if (!r.ok) throw Error('email ' + r.status);
}
const nazivi = { komplet: 'Komplet', boja: 'Boja', tip_reflektora: 'Tip reflektora', snaga_reflektora: 'Snaga', sijalice: 'Sijalice' };
async function porudzbina(d, env, ctx) {
  if (d.website) return gr('Porudžbina nije mogla da bude poslata.');
  const k = { email: t(d.email), ime: t(d.ime, 80), prezime: t(d.prezime, 80), adresa: t(d.adresa), stan: t(d.stan, 100), grad: t(d.grad, 80), opstina: t(d.opstina, 80), posta: t(d.posta, 10), telefon: t(d.telefon, 30), partner: t(d.partner, 60) };
  if (!mejl(k.email) || !k.ime || !k.prezime || !k.adresa || !k.grad || !/^\d{5}$/.test(k.posta)) return gr('Proverite podatke za dostavu.');
  if (!['uplata', 'pouzece'].includes(d.placanje) || !['bex', 'licno'].includes(d.dostava)) return gr('Izaberite način dostave i plaćanja.');
  if (!Array.isArray(d.stavke) || !d.stavke.length || d.stavke.length > 100) return gr('Korpa je prazna.');
  const s = []; for (const x of d.stavke) { const c = Object.hasOwn(CENE, x.id) && CENE[x.id], q = Math.floor(+x.q); if (!c || c[4]) return gr('Neki proizvod više nije dostupan.', 409, { cene: true }); if (!(q >= 1 && q <= 99)) return gr('Neispravna količina.'); s.push({ n: c[0], v: c[1], c: c[2], q, m: Object.entries(nazivi).filter(([a]) => x.m?.[a]).map(([a, b]) => `${b}: ${t(x.m[a], 80)}`) }); }
  const zbir = s.reduce((a, x) => a + x.c * x.q, 0), kod = t(d.kod, 40).toUpperCase(), pr = Object.hasOwn(POPUSTI, kod) ? POPUSTI[kod] : 0, popust = Math.round(zbir * pr / 100), ukupno = zbir - popust;
  if (d.ocekivano != null && +d.ocekivano !== ukupno) return gr('Cene su se promenile.', 409, { cene: true });
  const broj = String(Math.floor((Date.now() - 1767225600000) / 1000)), bes = d.dostava === 'licno' || ukupno >= CFG.besplatnaDostavaOd;
  const tab = `<table style="width:100%;border-collapse:collapse;font-size:14px">${s.map(x => `<tr><td style="padding:8px 0;border-bottom:1px solid #e5e7eb"><b>${e(x.n)}</b>${[x.v, ...x.m].filter(Boolean).map(y => `<br><span style="color:#6b7280">${e(y)}</span>`).join('')}</td><td style="padding:8px;border-bottom:1px solid #e5e7eb;white-space:nowrap">${x.q} × ${din(x.c)}</td><td style="padding:8px 0;border-bottom:1px solid #e5e7eb;text-align:right;white-space:nowrap">${din(x.c * x.q)}</td></tr>`).join('')}${popust ? `<tr><td colspan="2" style="padding:8px 0">Popust (${e(kod)}, ${pr}%)</td><td style="text-align:right">-${din(popust)}</td></tr>` : ''}<tr><td colspan="2" style="padding:8px 0">Dostava</td><td style="text-align:right">${bes ? 'Besplatno' : 'Plaća se kuriru'}</td></tr><tr><td colspan="2" style="padding:8px 0;font-size:16px"><b>Ukupno</b></td><td style="text-align:right;font-size:16px;white-space:nowrap"><b>${din(ukupno)}</b></td></tr></table>`;
  const adr = `${e(k.ime)} ${e(k.prezime)}<br>${e(k.adresa)}${k.stan ? ', ' + e(k.stan) : ''}<br>${e(k.posta)} ${e(k.grad)}${k.opstina ? ', ' + e(k.opstina) : ''}`, pl = d.placanje === 'uplata' ? 'Uplata na račun (IPS QR)' : 'Pouzeće', ds = d.dostava === 'licno' ? 'Lično preuzimanje, Niš' : 'BEX kurirska služba';
  try { await posalji(env, { na: env.EMAIL_ZA || CFG.emailPorudzbine, odgovor: k.email, naslov: `Nova porudžbina #${broj} – ${din(ukupno)} – ${pl}`, html: `<h2>Porudžbina #${broj}</h2><p><b>Plaćanje:</b> ${pl}<br><b>Dostava:</b> ${ds}</p><p><b>Kupac</b><br>${adr}<br>${k.telefon ? `Tel: <a href="tel:${e(k.telefon)}">${e(k.telefon)}</a>` : 'Telefon nije ostavljen'}<br><a href="mailto:${e(k.email)}">${e(k.email)}</a></p>${tab}${k.partner ? `<p><b>Partner:</b> ${e(k.partner)}</p>` : ''}` }); }
  catch (x) { console.error('porudzbina', broj, x.message); return gr('Došlo je do greške pri slanju.', 503); }
  const r = CFG.racun, rac = `${r.slice(0, 3)}-${r.slice(3, 16)}-${r.slice(16)}`;
  ctx.waitUntil(posalji(env, { na: k.email, odgovor: CFG.emailPorudzbine, naslov: `Porudžbina #${broj} je primljena | LuxLight`, html: `<h2>Hvala na kupovini, ${e(k.ime)}!</h2><p>Primili smo vašu porudžbinu <b>#${broj}</b>. ${d.placanje === 'uplata' ? 'Šaljemo je čim uplata bude evidentirana.' : 'Javićemo vam se uskoro radi potvrde.'}</p>${d.placanje === 'uplata' ? `<p style="background:#f3f4f6;padding:14px;border-radius:6px"><b>Podaci za uplatu</b><br>Primalac: ${e(CFG.primalac)}<br>Račun: <b>${rac}</b><br>Iznos: <b>${din(ukupno)}</b><br>Poziv na broj: <b>00 ${broj}</b><br>Svrha uplate: Porudzbina #${broj}</p>` : ''}${tab}<p><b>Dostava:</b> ${ds}<br>${adr}</p><p style="color:#6b7280;font-size:13px">Pitanja? Pozovite ${e(CFG.telefon)} ili odgovorite na ovaj e-mail.</p>` }).catch(x => console.error('potvrda', broj, x.message)));
  return J({ broj, ukupno, popust, racun: d.placanje === 'uplata' ? CFG.racun : undefined, primalac: CFG.primalac });
}
async function api(p, req, env, ctx) {
  if (req.method !== 'POST') return gr('Nije dozvoljeno', 405);
  const o = req.headers.get('origin'); if (o && new URL(o).host !== new URL(req.url).host) return gr('Nije dozvoljeno', 403);
  if (env.OGRANICENJE) { const { success } = await env.OGRANICENJE.limit({ key: p + (req.headers.get('cf-connecting-ip') || '') }); if (!success) return gr('Previše pokušaja. Sačekajte minut pa probajte ponovo.', 429); }
  let d; try { const x = await req.text(); if (x.length > 60000) return gr('Prevelik zahtev', 413); d = JSON.parse(x); } catch { return gr('Neispravan zahtev'); } if (!d || typeof d !== 'object') return gr('Neispravan zahtev');
  const za = env.EMAIL_ZA || CFG.emailPorudzbine;
  if (p === '/api/porudzbina') return porudzbina(d, env, ctx);
  if (p === '/api/popust') { const k = t(d.kod, 40).toUpperCase(); return Object.hasOwn(POPUSTI, k) ? J({ kod: k, procenat: POPUSTI[k] }) : gr('Ovaj kod za popust nije ispravan.', 404); }
  if (!['/api/kontakt', '/api/newsletter'].includes(p)) return gr('Ne postoji', 404);
  if (!mejl(t(d.email))) return gr('Unesite ispravnu e-mail adresu.');
  try {
    if (p === '/api/kontakt') await posalji(env, { na: za, odgovor: t(d.email), naslov: `Poruka sa sajta: ${t(d.tema, 60) || 'bez teme'}`, html: `<p><b>${e(t(d.ime, 80))} ${e(t(d.prezime, 80))}</b> (${e(t(d.email))})</p><p style="white-space:pre-line">${e(red(d.poruka))}</p>` });
    else { await posalji(env, { na: t(d.email), odgovor: za, naslov: 'Vaš kod za 10% popusta | LuxLight', html: `<h2>Dobro došli u LuxLight</h2><p>Hvala na prijavi. Na prvu kupovinu imate 10% popusta uz kod:</p><p style="font-size:22px;letter-spacing:2px"><b>${KOD_DOBRODOSLICE}</b></p><p><a href="${CFG.sajt}/products">Pogledajte ponudu</a></p><p style="color:#6b7280;font-size:13px">Ako se niste prijavili, zanemarite ovu poruku.</p>` }); ctx.waitUntil(posalji(env, { na: za, naslov: 'Nova prijava na newsletter', html: `<p>${e(t(d.email))}</p>` }).catch(() => { })); }
    return J({ ok: true });
  } catch (x) { console.error(p, x.message); return gr(`Trenutno ne možemo da pošaljemo. Pozovite nas na ${CFG.telefon}.`, 503); }
}
const daj = (env, u, p) => env.ASSETS.fetch(new Request(new URL(p, u), { method: 'GET' }));
export default {
  async fetch(req, env, ctx) {
    const u = new URL(req.url), p = u.pathname;
    if (p.startsWith('/api/')) return api(p, req, env, ctx);
    if (u.hostname === 'www.luxlight.rs') { u.hostname = 'luxlight.rs'; return Response.redirect(u, 301); }
    let r;
    if (p === '/products') { const k = u.searchParams.get('category'); r = await daj(env, u, k ? '/_kat/' + slug(k) : '/products'); }
    else if (p.startsWith('/products/')) { let h; try { h = decodeURIComponent(p.slice(10)); } catch { h = ''; } r = await daj(env, u, '/products/' + slug(h.replace(/\/$/, ''))); }
    else if (p.startsWith('/_kat/')) r = null; else if (['/auth/login', '/account', '/cart'].some(x => p.startsWith(x))) return Response.redirect(new URL('/', u), 302);
    else r = await env.ASSETS.fetch(req);
    if (r?.ok || (r && r.status >= 300 && r.status < 400 && p !== '/products')) return r;
    const n = await daj(env, u, '/404'); return new Response(n.body, { status: 404, headers: n.headers });
  }
};
