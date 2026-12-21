// AI asistent za prodaju: prozor za razgovor (otvara se dugmetom dole desno)
import * as Z from './zajednicko.js';
import { katalog, korpa } from './app.js';
const { esc, ic, rsd, url } = Z, $ = (s, e = document) => e.querySelector(s);
const KLJ = 'luxlight_asistent', VIBER = 'viber://chat?number=%2B381677648628', TEL = 'tel:+381677648628';
const LS = { g() { try { return JSON.parse(localStorage.getItem(KLJ)) || null; } catch { return null; } }, s(v) { try { localStorage.setItem(KLJ, JSON.stringify(v)); } catch { } } };
const novo = () => ({ s: [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join(''), p: [], v: Date.now() });
let R = LS.g(); if (!R || Date.now() - R.v > 7 * 864e5) R = novo();
const POCETNA = ['Koji šinski komplet za dnevnu sobu?', 'Razlika između GU10 i integrisanog LED-a?', 'Koliko košta dostava?', 'Treba mi plan rasvete'];
let K = null, salje = false;
// tekst asistenta: **podebljano**, liste, [[proizvod]] -> naziv + kartica ispod
function tekst(t, P) {
  const h = esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\[\[([\p{L}\p{N}_-]+)\]\]/gu, (_, x) => P?.[x] ? '' : '').replace(/[ \t]+([.,:;!?])/g, '$1');
  const L = h.split('\n'), o = []; let lis = null;
  for (const l of L) { const m = l.match(/^\s*(?:[-*•]|\d+[.)])\s+(.*)/); if (m) { (lis ??= []).push(`<li>${m[1]}</li>`); continue; } if (lis) { o.push(`<ul>${lis.join('')}</ul>`); lis = null; } if (l.trim()) o.push(`<p>${l}</p>`); }
  if (lis) o.push(`<ul>${lis.join('')}</ul>`); return o.join('');
}
function kartice(P) {
  const l = Object.entries(P || {}); if (!l.length) return ''; const M = K ? Object.fromEntries(K.p.map(x => [x.h, x])) : {};
  return `<div class="as-pro">${l.map(([h, x]) => { const p = M[h], c = p?.p ?? x.c; return `<a href="${url(h)}" class="as-kar">${p?.s?.[0] ? `<img src="${Z.src(p.s[0], 160)}" alt="" loading="lazy" width="56" height="56">` : '<span class="as-bez"></span>'}<span><b>${esc(p?.t || x.t)}</b><small>${c ? `${p?.od || x.od ? 'od ' : ''}${rsd(c)}` : 'Pogledajte ponudu'}</small></span>${ic('chevron-right')}</a>`; }).join('')}</div>`;
}
const poruka = m => m.r === 'u' ? `<li class="as-u"><p>${esc(m.t)}</p></li>` : `<li class="as-a${m.g ? ' as-g' : ''}">${tekst(m.t, m.P)}${kartice(m.P)}${m.g ? `<div class="as-ljudi"><a href="${VIBER}">${ic('message-circle')}Viber</a><a href="${TEL}">${ic('phone')}Pozovite nas</a></div>` : ''}</li>`;
function crtaj(skrol = true) {
  const l = $('#as-lista'); l.innerHTML = `<li class="as-a"><p>Zdravo! Ja sam AI asistent LuxLight prodavnice. Pomažem da izaberete rasvetu za vaš prostor, uporedim modele i odgovorim na pitanja o dostavi i plaćanju.</p><div class="as-ljudi"><span>Radije sa čovekom?</span><a href="${VIBER}">${ic('message-circle')}Viber</a><a href="${TEL}">${ic('phone')}067 7648628</a></div></li>${R.p.map(poruka).join('')}`;
  $('#as-pocetna').hidden = R.p.length > 0; $('#as-pocetna').innerHTML = R.p.length ? '' : POCETNA.map(x => `<button type="button">${esc(x)}</button>`).join('');
  if (skrol) l.scrollTop = l.scrollHeight;
}
async function posalji(t) {
  t = t.trim().slice(0, 500); if (!t || salje) return; salje = true; const f = $('#as-forma'), ul = $('textarea', f), l = $('#as-lista');
  R.p.push({ r: 'u', t }); R.v = Date.now(); LS.s(R); crtaj(); ul.value = ''; vel(); $('button[type=submit]', f).disabled = true;
  l.insertAdjacentHTML('beforeend', '<li class="as-a as-kuca" aria-label="Asistent piše"><i></i><i></i><i></i></li>'); l.scrollTop = l.scrollHeight;
  let m;
  try {
    const r = await fetch('/api/asistent', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ s: R.s, t, p: location.pathname, k: korpa.l.map(x => ({ h: x.h })) }) }), d = await r.json().catch(() => ({}));
    m = r.ok && d.odgovor ? { r: 'a', t: d.odgovor, P: d.proizvodi } : { r: 'a', t: (d.greska || 'Asistent trenutno ne može da odgovori.') + ' Pišite nam na Viber ili nas pozovite na 067 7648628, rado ćemo pomoći.', g: 1 };
    if (d.greska && /predug/.test(d.greska)) R.kraj = 1;
  } catch { m = { r: 'a', t: 'Nema veze sa internetom. Proverite vezu i pokušajte ponovo.', g: 1 }; }
  R.p.push(m); R.v = Date.now(); LS.s(R); salje = false; crtaj(); $('button[type=submit]', f).disabled = !ul.value.trim(); if (matchMedia('(pointer:fine)').matches) ul.focus();
}
function vel() { const t = $('#as-forma textarea'); t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight, 120) + 'px'; }
let pre = null;
export function otvori() {
  let w = $('#asistent');
  if (!w) {
    document.body.insertAdjacentHTML('beforeend', `<div id="asistent" role="dialog" aria-modal="false" aria-labelledby="as-nas" hidden><header><span class="as-zn">${ic('lamp-ceiling')}</span><span><b id="as-nas">LuxLight asistent</b><small>AI · odgovara odmah</small></span><button type="button" class="as-ik" data-novi title="Novi razgovor" aria-label="Novi razgovor">${ic('rotate-ccw')}</button><button type="button" class="as-ik" data-zatvori title="Zatvori" aria-label="Zatvori">${ic('x')}</button></header><ol id="as-lista" aria-live="polite"></ol><div id="as-pocetna"></div><form id="as-forma"><textarea rows="1" maxlength="500" placeholder="Pitajte o rasveti…" aria-label="Vaše pitanje"></textarea><button type="submit" aria-label="Pošalji" disabled>${ic('send')}</button></form><p class="as-nap">AI asistent može da pogreši. Važe cene na strani proizvoda.</p></div>`);
    w = $('#asistent'); const f = $('#as-forma'), t = $('textarea', f);
    f.onsubmit = e => { e.preventDefault(); posalji(t.value); };
    t.oninput = () => { vel(); $('button[type=submit]', f).disabled = !t.value.trim() || salje; };
    t.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); posalji(t.value); } };
    $('#as-pocetna').onclick = e => { const b = e.target.closest('button'); if (b) posalji(b.textContent); };
    $('[data-zatvori]', w).onclick = zatvori; $('[data-novi]', w).onclick = () => { R = novo(); LS.s(R); crtaj(); t.focus(); };
    w.addEventListener('keydown', e => { if (e.key === 'Escape') zatvori(); });
    katalog().then(k => { K = k; crtaj(false); }).catch(() => { });
  }
  pre = document.activeElement; crtaj(); w.hidden = false; document.documentElement.classList.add('as-otvoren'); $('#as-dugme')?.setAttribute('aria-expanded', 'true');
  requestAnimationFrame(() => { w.classList.add('as-vidi'); $('#as-lista').scrollTop = 1e6; $('textarea', w).focus({ preventScroll: true }); });
}
function zatvori() { const w = $('#asistent'); w.classList.remove('as-vidi'); document.documentElement.classList.remove('as-otvoren'); $('#as-dugme')?.setAttribute('aria-expanded', 'false'); setTimeout(() => { if (!w.classList.contains('as-vidi')) w.hidden = true; }, 200); (pre && pre !== document.body ? pre : $('#as-dugme'))?.focus({ preventScroll: true }); }
