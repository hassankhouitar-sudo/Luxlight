// Grafikoni za panel: SVG i HTML, bez biblioteka. Svaki ima oblacic na prelaz misem i prikaz u tabeli.
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const broj = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.');
const ME = ['jan', 'feb', 'mar', 'apr', 'maj', 'jun', 'jul', 'avg', 'sep', 'okt', 'nov', 'dec'];
export const datum = (d, g) => { const [y, m, n] = d.split('-'); return `${+n}. ${ME[m - 1]}${g ? ` ${y}.` : ''}`; };
const dod = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const kratko = n => n >= 1e6 ? String(Math.round(n / 1e5) / 10).replace('.', ',') + ' mil.' : n >= 1e3 ? String(Math.round(n / 100) / 10).replace('.', ',') + ' hilj.' : broj(n);
function lestvica(max, ceo) { if (max <= 0) return { vrh: ceo ? 4 : 4000, k: ceo ? 1 : 1000 }; let k = 10 ** Math.floor(Math.log10(max / 3)); for (const f of [1, 2, 2.5, 5, 10]) if (max / (k * f) <= 4.2) { k *= f; break; } if (ceo) k = Math.max(1, Math.ceil(k)); return { vrh: Math.ceil(max / k - 1e-9) * k, k }; }
// Popuni dane bez podataka i, za duze periode, saberi po nedelji ili mesecu
export function niz(od, DO, redovi, polja) {
  const M = Object.fromEntries(redovi.map(r => [r.dan, r])), D = []; for (let d = od; d <= DO; d = dod(d, 1)) D.push({ dan: d, ...Object.fromEntries(polja.map(p => [p, M[d]?.[p] || 0])) });
  if (D.length <= 45) return { korak: 'dan', t: D.map(x => ({ ...x, oz: datum(x.dan), puno: datum(x.dan, 1) })) };
  const mes = D.length > 200, G = new Map(); D.forEach((x, i) => { const k = mes ? x.dan.slice(0, 7) : Math.floor(i / 7); const g = G.get(k); if (!g) G.set(k, { ...x, kraj: x.dan }); else { g.kraj = x.dan; polja.forEach(p => g[p] += x[p]); } });
  return { korak: mes ? 'mesec' : 'nedelja', t: [...G.values()].map(g => ({ ...g, oz: mes ? `${ME[+g.dan.slice(5, 7) - 1]} ${g.dan.slice(2, 4)}.` : datum(g.dan), puno: mes ? `${ME[+g.dan.slice(5, 7) - 1]} ${g.dan.slice(0, 4)}.` : `${datum(g.dan)} – ${datum(g.kraj, 1)}` })) };
}
// Stubici (tip 'stub') ili linija (tip 'linija') kroz vreme; jedna serija, jedna osa
export function vreme(el, { t, polje, boja, tip = 'stub', ceo, vrednost = broj, osa = kratko, H = 220, oblacic, opis }) {
  const crtaj = () => {
    const W = Math.max(200, el.clientWidth), L = H < 200 ? 50 : 58, R = 10, T = 12, B = 26, w = W - L - R, h = H - T - B, n = t.length, { vrh, k } = lestvica(Math.max(0, ...t.map(x => x[polje])), ceo);
    const kor = w / n, X = i => L + kor * (i + .5), Y = v => T + h - v / vrh * h, sir = Math.min(28, Math.max(2, kor - Math.max(2, kor * .35))), mreza = [], zn = Math.max(1, Math.ceil(n / Math.floor(w / 62)));
    for (let v = 0; v <= vrh + 1e-9; v += k) mreza.push(`<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" class="${v ? 'mr' : 'osa'}"/><text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end">${osa(v)}</text>`);
    const ose = t.map((x, i) => (n - 1 - i) % zn ? '' : `<text x="${X(i)}" y="${H - 7}" text-anchor="${i === n - 1 && n > 8 ? 'end' : i === 0 && n > 8 ? 'start' : 'middle'}" ${i === n - 1 && n > 8 ? `dx="${kor / 2}"` : ''}>${esc(x.oz)}</text>`).join('');
    let marke; if (tip === 'stub') marke = t.map((x, i) => { const v = x[polje]; if (!v) return ''; const y = Y(v), vis = T + h - y, r = Math.min(4, sir / 2, vis), x0 = X(i) - sir / 2; return `<path data-i="${i}" d="M${x0} ${T + h}V${y + r}q0 ${-r} ${r} ${-r}h${sir - 2 * r}q${r} 0 ${r} ${r}V${T + h}z" fill="${boja}"/>`; }).join('');
    else { const p = t.map((x, i) => `${X(i).toFixed(1)} ${Y(x[polje]).toFixed(1)}`); marke = `<path d="M${X(0)} ${T + h}L${p.join('L')}L${X(n - 1)} ${T + h}z" fill="${boja}" opacity=".09"/><path d="M${p.join('L')}" fill="none" stroke="${boja}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><circle class="tacka" r="4.5" fill="${boja}" stroke="var(--kar)" stroke-width="2" visibility="hidden"/>`; }
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(opis)}" tabindex="0">${mreza.join('')}<line class="krst" y1="${T}" y2="${T + h}" visibility="hidden"/>${marke}${ose}</svg><div class="oblacic" hidden></div>`;
    const s = el.querySelector('svg'), ob = el.querySelector('.oblacic'), kr = el.querySelector('.krst'), ta = el.querySelector('.tacka'); let ak = -1;
    const na = i => { if (i === ak) return; ak = i; s.querySelectorAll('[data-i]').forEach(m => m.classList.toggle('bled', i >= 0 && +m.dataset.i !== i)); if (i < 0) { ob.hidden = true; kr.setAttribute('visibility', 'hidden'); ta?.setAttribute('visibility', 'hidden'); return; } const x = t[i]; ob.innerHTML = `<b>${esc(vrednost(x[polje]))}</b><span>${esc(x.puno)}</span>${oblacic ? `<span>${esc(oblacic(x))}</span>` : ''}`; ob.hidden = false; const px = X(i), bw = ob.offsetWidth; ob.style.left = Math.max(0, Math.min(W - bw, px - bw / 2)) + 'px'; ob.style.top = Math.max(0, Y(x[polje]) - ob.offsetHeight - 10) + 'px'; if (ta) { kr.setAttribute('visibility', 'visible'); kr.setAttribute('x1', px); kr.setAttribute('x2', px); ta.setAttribute('visibility', 'visible'); ta.setAttribute('cx', px); ta.setAttribute('cy', Y(x[polje])); } };
    s.onpointermove = s.onpointerdown = e => { const b = s.getBoundingClientRect(), i = Math.floor(((e.clientX - b.left) / b.width * W - L) / kor); na(i >= 0 && i < n ? i : -1); }; s.onpointerleave = () => na(-1); s.onblur = () => na(-1);
    s.onkeydown = e => { if (e.key === 'ArrowRight') na(Math.min(n - 1, ak + 1)); else if (e.key === 'ArrowLeft') na(Math.max(0, ak < 0 ? n - 1 : ak - 1)); else return; e.preventDefault(); };
  };
  crtaj(); let sw = el.clientWidth; new ResizeObserver(() => { if (Math.abs(el.clientWidth - sw) > 4) { sw = el.clientWidth; crtaj(); } }).observe(el);
}
// Vodoravne trake: naziv levo, vrednost desno
export const trake = (l, { boja, vrednost = broj, sitno, link }) => { const m = Math.max(1, ...l.map(x => x.v)); return `<ul class="trake">${l.map(x => `<li title="${esc(x.n)}: ${esc(vrednost(x.v))}"><div class="tr-n">${link && x.l ? `<a href="${esc(x.l)}" target="_blank" rel="noopener">${esc(x.n)}</a>` : `<span>${esc(x.n)}</span>`}<span class="tr-v">${sitno ? `<small>${esc(sitno(x))}</small>` : ''}<b>${esc(vrednost(x.v))}</b></span></div><div class="tr-p"><i style="width:${Math.max(x.v ? 1.5 : 0, x.v / m * 100)}%;background:${boja}"></i></div></li>`).join('')}</ul>`; };
// Levak: svaki korak u odnosu na prvi
export const levak = (l, boja) => { const m = Math.max(1, l[0].v); return `<ol class="levak">${l.map((x, i) => `<li><span class="lv-n">${esc(x.n)}</span><div class="lv-p"><i style="width:${Math.min(100, Math.max(x.v ? 1.5 : 0, x.v / m * 100))}%;background:${boja}"></i></div><b>${broj(x.v)}</b><small>${i ? proc(x.v, l[0].v) : '100%'}</small></li>`).join('')}</ol>`; };
export const proc = (a, b, d = 1) => b ? (a / b * 100).toFixed(a / b >= .1 ? 0 : d).replace('.', ',') + '%' : '–';
export const tabela = (z, r) => `<div class="tab-o"><table class="tab"><thead><tr>${z.map((x, i) => `<th${i ? ' class="d"' : ''}>${esc(x)}</th>`).join('')}</tr></thead><tbody>${r.map(y => `<tr>${y.map((x, i) => `<td${i ? ' class="d"' : ''}>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
// Mala linija u kartici sa brojkom; samo utisak kretanja, tacne brojke su u velikom grafikonu
export const iskra = (v, boja) => { const W = 104, H = 34, m = Math.max(1, ...v), n = v.length; if (n < 2 || !v.some(x => x)) return ''; const t = v.map((x, i) => `${(i / (n - 1) * (W - 4) + 2).toFixed(1)} ${(H - 3 - x / m * (H - 7)).toFixed(1)}`); return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" preserveAspectRatio="none" aria-hidden="true"><path d="M${t[0].split(' ')[0]} ${H - 1}L${t.join('L')}L${t.at(-1).split(' ')[0]} ${H - 1}z" fill="${boja}" opacity=".12"/><path d="M${t.join('L')}" fill="none" stroke="${boja}" stroke-width="1.75" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`; };
