// Strana "Moj nalog": prijava kodom sa e-maila, porudzbine, omiljeni i podaci za dostavu.
import * as Z from './zajednicko.js';
import { korpa, salji, cene, katalog, prim, apiNalog, oznaciPrijavu, postaviOmiljene, omiljeniLista, otvoriKorpu } from './app.js';
const { ic, esc, rsd } = Z, $ = (s, r = document) => r.querySelector(s);
const VRATI = { kasa: '/checkout' }, nazad = VRATI[new URLSearchParams(location.search).get('nazad')];
const STANJE = { nova: 'Primljena', potvrdjena: 'U pripremi', poslata: 'Na putu', isporucena: 'Isporučena', otkazana: 'Otkazana', vracena: 'Vraćena' };
const POLJA = [['ime', 'Ime', 'given-name'], ['prezime', 'Prezime', 'family-name'], ['telefon', 'Telefon', 'tel', 'tel'], ['adresa', 'Ulica i broj', 'street-address'], ['stan', 'Stan, sprat (opciono)', 'address-line2'], ['posta', 'Poštanski broj', 'postal-code', 'text', 'numeric'], ['grad', 'Grad', 'address-level2'], ['opstina', 'Opština (opciono)', 'address-level1']];
const dat = s => new Date(s).toLocaleDateString('sr-Latn-RS', { day: 'numeric', month: 'long', year: 'numeric' });
let el, N = null, tab = '';
export default async function () { el = $('#nalog'); el.innerHTML = '<p class="nl-ceka" role="status">Učitavanje…</p>'; try { N = await apiNalog(); prijavljeno(); } catch (x) { x.status === 401 ? prijava(x.ukljuceno !== false) : el.innerHTML = `<div class="nl-kutija"><h2>Nalog trenutno nije dostupan</h2><p>Osvežite stranu za koji trenutak. Omiljeni i korpa su sačuvani na ovom uređaju.</p></div>`; } }

/* ---------- prijava ---------- */
const DOBIT = [['heart', 'Omiljeni na svakom uređaju', 'Izdvojite na telefonu, nastavite na računaru.'], ['package', 'Sve porudžbine na jednom mestu', 'Status, broj pošiljke i ponovna kupovina jednim klikom.'], ['truck', 'Adresa je već popunjena', 'Sledeći put samo potvrdite i poručite.']];
function prijava(ukljuceno) {
  el.innerHTML = `<div class="nl-dva"><div class="nl-kutija" id="nl-forma"></div><ul class="nl-dobit">${DOBIT.map(([i, a, b]) => `<li>${ic(i, 'h-5 w-5', 1.5)}<div><h3>${a}</h3><p>${b}</p></div></li>`).join('')}</ul></div>`;
  if (!ukljuceno) { $('#nl-forma').innerHTML = `<h2>Prijava uskoro kreće</h2><p>Još malo pa je gotovo. Do tada su vaši omiljeni proizvodi i korpa sačuvani na ovom uređaju, a poručivati možete i bez naloga.</p><a class="nl-dugme" href="/omiljeni">Pogledaj omiljene</a>`; return; }
  korakEmail('');
}
const greska = t => { const g = $('#nl-gr'); g.textContent = t; g.hidden = !t; };
const radi = async (f, b, t) => { const n = b.textContent; b.disabled = true; b.textContent = t; greska(''); try { await f(); } catch (x) { greska(x.message); if (x.poslat) korakKod(x.em); } finally { if (b.isConnected) { b.disabled = false; b.textContent = n; } } };
function korakEmail(em) {
  $('#nl-forma').innerHTML = `<h2>Prijava ili novi nalog</h2><p>Upišite e-mail i poslaćemo vam kod od 6 cifara. Lozinka nije potrebna.</p><form novalidate><label for="nl-email">E-mail adresa</label><input id="nl-email" name="email" type="email" inputmode="email" autocomplete="email" required value="${esc(em)}"><p id="nl-gr" class="polje-greska" role="alert" hidden></p><button class="nl-dugme">Pošalji mi kod</button></form><p class="nl-sitno">Nastavkom prihvatate <a href="/terms">uslove korišćenja</a> i <a href="/privacy">politiku privatnosti</a>.</p>`;
  $('#nl-forma form').onsubmit = e => { e.preventDefault(); const v = e.target.elements.email.value.trim().toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) { greska('Unesite ispravnu e-mail adresu.'); return e.target.elements.email.focus(); } radi(async () => { try { await salji('/api/nalog/kod', { email: v }); korakKod(v); } catch (x) { x.em = v; throw x; } }, $('button', e.target), 'Šaljemo kod…'); };
}
function korakKod(em) {
  $('#nl-forma').innerHTML = `<h2>Upišite kod</h2><p>Poslali smo ga na <b>${esc(em)}</b>. Važi 10 minuta. Ako ga ne vidite, pogledajte i neželjenu poštu.</p><form novalidate><label for="nl-kod">Kod od 6 cifara</label><input id="nl-kod" class="nl-kod" name="kod" inputmode="numeric" autocomplete="one-time-code" maxlength="7" required><p id="nl-gr" class="polje-greska" role="alert" hidden></p><button class="nl-dugme">Prijavi me</button></form><div class="nl-veze"><button type="button" data-ponovo disabled>Pošalji novi kod</button><button type="button" data-drugi>Promeni e-mail</button></div>`;
  const f = $('#nl-forma form'), k = f.elements.kod, po = $('[data-ponovo]', el); let s = 50; k.focus();
  const t = setInterval(() => { if (!po.isConnected) return clearInterval(t); if (--s > 0) { po.textContent = `Pošalji novi kod (${s})`; return; } po.disabled = false; po.textContent = 'Pošalji novi kod'; clearInterval(t); }, 1000);
  const udji = () => radi(async () => { const r = await salji('/api/nalog/prijava', { email: em, kod: k.value, omiljeni: omiljeniLista() }); N = r; oznaciPrijavu(1); postaviOmiljene(r.omiljeni); if (nazad) { location.href = nazad; return; } prijavljeno(); scrollTo({ top: 0 }); prim('Prijavljeni ste.'); }, $('button', f), 'Proveravamo…');
  f.onsubmit = e => { e.preventDefault(); k.value.replace(/\D/g, '').length === 6 ? udji() : greska('Kod ima 6 cifara.'); };
  k.oninput = () => { greska(''); if (k.value.replace(/\D/g, '').length === 6 && !$('button', f).disabled) udji(); };
  po.onclick = () => radi(async () => { await salji('/api/nalog/kod', { email: em }); korakKod(em); prim('Novi kod je poslat.'); }, po, 'Šaljemo…'); $('[data-drugi]', el).onclick = () => korakEmail(em);
}

/* ---------- prijavljen kupac ---------- */
const TAB = [['porudzbine', 'Porudžbine'], ['omiljeni', 'Omiljeni'], ['podaci', 'Podaci za dostavu']];
function prijavljeno() {
  oznaciPrijavu(1); const h = location.hash.slice(1); tab = TAB.some(([a]) => a === h) ? h : N.porudzbine.length ? 'porudzbine' : 'omiljeni';
  el.innerHTML = `<div class="nl-vrh"><p>${N.podaci.ime ? `Zdravo, <b>${esc(N.podaci.ime)}</b><span>${esc(N.email)}</span>` : `<b>${esc(N.email)}</b>`}</p><button type="button" data-odjava>Odjavi se</button></div><div class="nl-tab" role="tablist" aria-label="Moj nalog">${TAB.map(([a, b]) => `<button type="button" role="tab" id="nl-t-${a}" aria-controls="nl-panel" data-tab="${a}">${b}</button>`).join('')}</div><div id="nl-panel" role="tabpanel" tabindex="-1"></div>`;
  el.onclick = klik; crtaj();
}
function crtaj() {
  el.querySelectorAll('[data-tab]').forEach(b => { const d = b.dataset.tab === tab; b.setAttribute('aria-selected', d); b.tabIndex = d ? 0 : -1; }); const p = $('#nl-panel'); p.setAttribute('aria-labelledby', 'nl-t-' + tab);
  ({ porudzbine, omiljeni, podaci })[tab](p);
}
const KOR = ['nova', 'potvrdjena', 'poslata', 'isporucena'];
export const koraci = (st, licno) => KOR.includes(st) ? `<ol class="nl-kor" aria-label="Status porudžbine">${['Primljena', 'U pripremi', licno ? 'Spremna' : 'Na putu', licno ? 'Preuzeta' : 'Isporučena'].map((n, i) => `<li class="${i <= KOR.indexOf(st) ? 'ok' : ''}"${i === KOR.indexOf(st) ? ' aria-current="step"' : ''}>${n}</li>`).join('')}</ol>` : '';
function porudzbine(p) {
  p.innerHTML = N.porudzbine.length ? `<ul class="nl-por">${N.porudzbine.map((o, i) => { const l = `/potvrda?b=${o.id}&k=${esc(o.token)}`, ceka = o.placanje === 'uplata' && !o.placeno && ['nova', 'potvrdjena'].includes(o.status); return `<li><header><div><h3>Porudžbina br. ${o.id}</h3><p>${dat(o.vreme)}</p></div><span class="nl-st ${o.status}">${o.status === 'poslata' && o.dostava === 'licno' ? 'Spremna za preuzimanje' : STANJE[o.status]}</span></header>${koraci(o.status, o.dostava === 'licno')}<p class="nl-stavke">${o.stavke.map(x => `${x.q} × ${esc(x.n)}${x.v ? ` (${esc(x.v)})` : ''}`).join('<br>')}</p>${o.pracenje ? `<p class="nl-prat">Broj pošiljke (BEX): <b>${esc(o.pracenje)}</b></p>` : ''}<footer><b>${rsd(o.ukupno)}</b><div>${o.status === 'nova' && !ceka ? `<a class="nl-dugme" href="${l}">Potvrdi porudžbinu</a>` : ceka ? `<a class="nl-dugme" href="${l}">Podaci za uplatu</a>` : `<a class="nl-dugme prazno" href="${l}">Detalji</a>`}<button type="button" class="nl-dugme prazno" data-opet="${i}">Poruči ponovo</button></div></footer></li>`; }).join('')}</ul>` : `<div class="nl-prazno">${ic('package', 'h-8 w-8', 1.25)}<h2>Još nema porudžbina</h2><p>Ovde će se pojaviti sve što poručite sa adresom ${esc(N.email)}.</p><a class="nl-dugme" href="/products">Pogledaj proizvode</a></div>`;
}
async function omiljeni(p) {
  const l = (await katalog()).p.filter(k => omiljeniLista().includes(k.id)); if (tab !== 'omiljeni') return;
  p.innerHTML = l.length ? `<div class="${Z.MREZA}">${l.map(Z.kartica).join('')}</div>` : `<div class="nl-prazno">${ic('heart', 'h-8 w-8', 1.25)}<h2>Još nema omiljenih</h2><p>Kliknite srce na bilo kom proizvodu i sačuvaće se ovde, na svim vašim uređajima.</p><a class="nl-dugme" href="/products">Pogledaj proizvode</a></div>`; document.dispatchEvent(new Event('ll-srca'));
}
document.addEventListener('ll-omiljeni', () => { if (N && tab === 'omiljeni' && $('#nl-panel')) omiljeni($('#nl-panel')); });
function podaci(p) {
  p.innerHTML = `<form class="nl-pod" novalidate><p>Ovi podaci se sami popunjavaju kada poručujete.</p><div class="nl-mreza">${POLJA.map(([k, n, a, t = 'text', im]) => `<div class="nl-${k}"><label for="nl-${k}">${n}</label><input id="nl-${k}" name="${k}" type="${t}" autocomplete="${a}"${im ? ` inputmode="${im}" maxlength="5"` : ''} value="${esc(N.podaci[k])}"></div>`).join('')}</div><p id="nl-gr" class="polje-greska" role="alert" hidden></p><button class="nl-dugme">Sačuvaj</button></form><div class="nl-brisi"><p>Brisanjem naloga uklanjaju se sačuvani podaci i omiljeni. Porudžbine ostaju u našoj evidenciji.</p><button type="button" data-obrisi>Obriši nalog</button></div>`;
  $('form', p).onsubmit = e => { e.preventDefault(); const d = Object.fromEntries(POLJA.map(([k]) => [k, e.target.elements[k].value.trim()])); radi(async () => { await apiNalog('PUT', '', { podaci: d }); N.podaci = d; prim('Podaci su sačuvani.'); }, $('button', e.target), 'Čuvamo…'); };
}
async function opet(o, b) {
  b.disabled = true; try { const [c, k] = await Promise.all([cene(), katalog()]), KLJ = { Komplet: 'komplet', Boja: 'boja', 'Tip reflektora': 'tip_reflektora', Snaga: 'snaga_reflektora', Sijalice: 'sijalice' }; let ima = 0;
    for (const x of o.stavke) { const v = c[x.id], p = k.p.find(y => y.h === v?.[3]); if (!v || v[4] || !p) continue; const m = Object.fromEntries((x.m || []).map(y => { const i = y.indexOf(': '); return [KLJ[y.slice(0, i)], y.slice(i + 2)]; }).filter(([a]) => a)); korpa.dodaj({ id: x.id, h: v[3], t: v[0], v: v[1], p: v[2], q: x.q, s: p.s[0], m: Object.keys(m).length ? m : undefined }); ima++; }
    if (!ima) return prim('Ovi proizvodi trenutno nisu dostupni. Javite nam se i naći ćemo zamenu.', 1); await otvoriKorpu(); if (ima < o.stavke.length) prim('Neki proizvodi iz te porudžbine trenutno nisu dostupni.', 1);
  } catch { prim('Trenutno ne možemo da učitamo proizvode. Pokušajte ponovo.', 1); } finally { b.disabled = false; }
}
async function klik(e) {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.tab) { tab = d.tab; history.replaceState(null, '', location.pathname + location.search + '#' + tab); return crtaj(); }
  if (d.opet) return opet(N.porudzbine[+d.opet], b);
  if ('odjava' in d) { b.disabled = true; try { await apiNalog('POST', '/odjava'); } catch (x) { b.disabled = false; return prim(x.message, 1); } N = null; oznaciPrijavu(0); postaviOmiljene([]); el.onclick = null; history.replaceState(null, '', '/nalog'); prijava(true); return prim('Odjavljeni ste.'); }
  if ('obrisi' in d) { if (!confirm('Da li sigurno želite da obrišete nalog? Ovo ne može da se vrati.')) return; b.disabled = true; try { await apiNalog('DELETE'); } catch (x) { b.disabled = false; return prim(x.message, 1); } N = null; oznaciPrijavu(0); el.onclick = null; history.replaceState(null, '', '/nalog'); prijava(true); prim('Nalog je obrisan.'); }
}
