// Funkcije koje koriste i generator stranica (build.mjs) i pregledac (app.js).
import IK from './ikone.js';
export const KURS = 117.2;
export const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const grupe = s => s.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
export const broj = n => grupe(String(Math.round(n)));
export const rsd = n => broj(n) + ' RSD';
export const eur = n => { const [a, b] = String(Math.round(n / KURS * 100) / 100).split('.'); return grupe(a) + (b ? ',' + b : ''); };
export const ic = (n, c = '', sw = 2) => `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-${n} ${c}" aria-hidden="true">${IK[n] || ''}</svg>`;
const mn = (n, a, b, c) => { const d = n % 10, h = n % 100; return d === 1 && h !== 11 ? a : d >= 2 && d <= 4 && !(h >= 12 && h <= 14) ? b : c; };
export const mnozina = mn;

// slika: m = {b: ime, w: [sirine], bg, light}
export const src = (m, w = 960) => { if (!m) return ''; const x = m.w.find(z => z >= w) || m.w[m.w.length - 1]; return `/img/${m.b}-${x}.webp`; };
export function slika(m, { alt = '', cls = '', sizes = '100vw', pad = 'p-[7%]', packshot = false, eager = false, plain = false, style = '' } = {}) {
  if (!m) return '';
  const light = m.bg ? m.light : packshot;
  const set = m.w.length > 1 ? ` srcset="${m.w.map(z => `/img/${m.b}-${z}.webp ${z}w`).join(', ')}" sizes="${sizes}"` : '';
  return `<img alt="${esc(alt)}" ${eager ? 'loading="eager" fetchpriority="high"' : 'loading="lazy"'} draggable="false" class="${plain ? cls : `object-contain object-center ${light ? pad + ' ' : ''}${cls}`}" src="${src(m)}"${set} style="position:absolute;height:100%;width:100%;inset:0;color:transparent;${m.bg && !plain ? `background-image:${m.bg};` : ''}${style}">`;
}

export const opseg = p => { if (!p.variants.length) return [null, null]; const c = p.variants.map(v => v.price); return [Math.min(...c), Math.max(...c)]; };
export function oznaka(p) {
  const o = p.options; if (!o.length) return null;
  const t = o.find(x => x.title.trim().toLowerCase() === 'tip');
  if (t) { const n = t.values.length; return n < 2 ? null : `${n} ${mn(n, 'tip', 'tipa', 'tipova')}`; }
  const n = Math.max(...o.map(x => x.values.length)); return n < 2 ? null : `${n} ${mn(n, 'opcija', 'opcije', 'opcija')}`;
}
export const rasprodat = p => p.variants.length > 0 && p.variants.every(v => v.out);
const SRCE = 'group/fav flex h-9 w-9 items-center justify-center rounded-full bg-[#0A1628]/70 backdrop-blur-sm transition-colors hover:bg-[#0A1628]/90 ';
export const srce = (id, t) => `<button type="button" data-srce="${id}" data-naziv="${esc(t)}" aria-pressed="false" aria-label="Dodaj u omiljene" title="Dodaj u omiljene" data-state="off" class="${SRCE}text-white/80 hover:text-accent absolute right-2 top-2 z-10">${ic('heart', 'h-4 w-4 transition-transform duration-300 group-active/fav:scale-90', 1.75)}</button>`;
export const url = h => '/products/' + encodeURIComponent(h);
export const upit = t => `<a class="flex w-full items-center justify-center gap-2 py-3.5 text-sm font-semibold uppercase tracking-wide bg-foreground text-background hover:opacity-90" href="viber://chat?number=%2B381677648628&text=${encodeURIComponent(`Zdravo, interesuje me cena: ${t}.`)}">${ic('message-circle', 'h-4 w-4')}Pitajte za cenu na Viberu</a>`;
export const cenaKartice = (k, cls = 'tabular-nums text-sm text-muted-foreground font-body') => `<span class="${cls}">${k.p == null ? 'Cena na upit' : rsd(k.p)}</span>`;
export const cenaRed = k => k.st ? `<div class="flex items-baseline gap-2"><span class="text-xs text-muted-foreground line-through tabular-nums">${rsd(k.st)}</span></div><div class="flex items-center gap-3">${cenaKartice(k, 'tabular-nums text-sm text-red-600 font-semibold')}</div>` : `<div class="flex items-center gap-3">${cenaKartice(k)}</div>`;

// kartica proizvoda; k = {id,h,t,p,od,l,s:[slike],ras}
export function kartica(k) {
  const sl = k.s.slice(0, 6), imgc = 'select-none group-hover:scale-[1.03] transition-[opacity,transform] duration-500 ease-out motion-reduce:transition-none opacity-100';
  return `<div class="fx-tilt fx-spotlight relative" data-kartica="${esc(k.h)}">${srce(k.id, k.t)}<a class="group block" href="${url(k.h)}"><div class="space-y-3"><div class="relative aspect-square overflow-hidden bg-[#111] rounded-sm flex items-center justify-center"><div class="absolute inset-0 touch-pan-y" data-sl='${esc(JSON.stringify(sl.slice(1)))}'>${slika(sl[0], { alt: k.t, pad: 'p-[8%]', cls: imgc, packshot: k.pk, sizes: '(max-width: 640px) 48vw, (max-width: 1024px) 31vw, 320px' })}${sl.length > 1 ? `<div class="pointer-events-none absolute inset-x-3 bottom-3 flex gap-1 transition-opacity duration-300 group-hover:opacity-100 opacity-0">${sl.map((_, i) => `<span class="h-[2px] flex-1 rounded-full mix-blend-difference transition-colors duration-300 ${i ? 'bg-white/30' : 'bg-white'}"></span>`).join('')}</div>` : ''}</div>${k.ras ? '<div class="absolute left-2 top-2 bg-background/90 px-2 py-1 text-[10px] uppercase tracking-wide">Rasprodato</div>' : ''}</div><div class="space-y-1"><h3 class="text-sm font-medium line-clamp-1 group-hover:underline underline-offset-4 transition-all">${esc(k.t)}</h3><div class="flex items-center gap-2 flex-wrap">${k.od && !k.ras ? '<span class="text-sm text-muted-foreground font-body">od</span>' : ''}<div class="flex flex-col gap-1">${cenaRed(k)}</div>${k.l && !k.ras ? `<span class="text-[10px] uppercase tracking-wide border border-foreground/30 text-foreground px-1.5 py-0.5 rounded-sm whitespace-nowrap">${k.l}</span>` : ''}</div></div></div></a></div>`;
}
export const MREZA = 'grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-3 xl:grid-cols-4';
export const PRAZNO = `<div class="border border-dashed rounded-sm p-12 text-center">${ic('package', 'mx-auto h-8 w-8 text-muted-foreground')}<p class="mt-3 text-sm text-muted-foreground">Nema dostupnih proizvoda</p></div>`;
export function strane(n, t) {
  if (t < 2) return '';
  const b = 'inline-flex h-9 w-9 items-center justify-center rounded-sm border text-sm ', a = 'disabled:opacity-40 disabled:cursor-not-allowed hover:bg-muted transition-colors';
  const s = [...new Set([1, n - 1, n, n + 1, t].concat(n === 1 ? [2] : []).filter(x => x >= 1 && x <= t))].sort((x, y) => x - y), o = []; let z = 0;
  for (const x of s) { if (z && x - z === 2) o.push(x - 1); else if (z && x - z > 2) o.push(0); o.push(x); z = x; }
  return `<nav aria-label="Strane" class="mt-12 flex items-center justify-center gap-1.5"><button data-str="${n - 1}" aria-label="Prethodna strana" ${n < 2 ? 'disabled ' : ''}class="${b}${a}">${ic('chevron-left', 'h-4 w-4')}</button>${o.map(x => x ? `<button data-str="${x}" ${x === n ? 'aria-current="page" ' : ''}class="${b}transition-colors ${x === n ? 'bg-foreground text-background border-foreground font-semibold' : 'hover:bg-muted'}">${x}</button>` : '<span class="inline-flex h-9 w-9 items-center justify-center text-sm text-muted-foreground">…</span>').join('')}<button data-str="${n + 1}" aria-label="Sledeća strana" ${n >= t ? 'disabled ' : ''}class="${b}${a}">${ic('chevron-right', 'h-4 w-4')}</button></nav>`;
}
const GR = { 'retro-gu10': 'reflektori', 'sinska-rasveta-kompleti': 'reflektori', 'sinska-visilica-monofazna-gu10': 'moduli' };
const NE = ['držač', 'konektor', 'priključak', 'adapter', 'spojnica', 'kapa', 'sajla'];
export function grupa(k) {
  if (GR[k.h]) return GR[k.h];
  const w = k.t.normalize('NFC').toLowerCase().split(/[\s–—\-()|,./]+/).filter(Boolean), r = x => w.some(y => y.startsWith(x));
  if (NE.some(r)) return null;
  return w.includes('šina') || w.includes('šine') ? 'sine' : r('svetiljk') || r('modul') || r('visilic') ? 'moduli' : r('reflektor') || r('spot') || r('komplet') || r('gu10') ? 'reflektori' : null;
}
export function poredjaj(l, s) {
  const c = { 'price-low': (a, b) => (a.p ?? 1 / 0) - (b.p ?? 1 / 0), 'price-high': (a, b) => (b.p ?? -1) - (a.p ?? -1), name: (a, b) => a.t.localeCompare(b.t), newest: (a, b) => b.d - a.d }[s] || ((a, b) => b.d - a.d);
  return [...l].sort(c);
}

/* ---------- opcije proizvoda ---------- */
const REDT = { 'sinski-reflektor-sa-integrisanim-led-om': ['Barmen 10W', 'Barmen 20W', 'Barmen 30W', 'Barmen 40W', 'Retro LED 26W', 'COB 25W'], 'obli-spot': ['Ø80×125mm', 'Ø60×100mm', 'Ø80×140mm / beli reflektor', 'Ø80×140mm / roze-zlatni reflektor', 'Ø80×140mm / crni reflektor'] };
const KV = { '15W / 200mm': '15W / 182×200mm', '15W / 120mm': '15W / 182×120mm', '10W / 200mm': '10W / 136×200mm', '10W / 120mm': '10W / 136×120mm', 'GU10 / 100mm': 'GU10 / 92×100mm' };
const PRVE = ['Tip', 'Boja'], rang = (a, x) => { const i = a.indexOf(x); return i < 0 ? a.length : i; };
const tipRed = (h, v) => REDT[h] ? [...v].sort((a, b) => rang(REDT[h], a) - rang(REDT[h], b)) : v;
export const natpis = (p, t, v) => p.handle === 'kvadro-spot' && t === 'Tip' ? KV[v] ?? v : v;
export const natpisIzbora = (p, t, v) => { if (t === 'Komplet') { const m = v.match(/Šina\s+(\d+)m\s*\+\s*(\d+)\s*reflektora/i); if (m) return `${m[1]} ${m[1] === '1' ? 'metar' : 'metra'} šine sa ${m[2]} reflektora`; } return natpis(p, t, v); };
export function opcije(p) {
  const ima = p.options.map(o => ({ title: o.title, values: o.values.filter(v => p.variants.some(x => x.o[o.title] === v)) })).filter(o => o.values.length);
  const dupla = o => o.title === 'Option' && ima.some(z => z !== o && p.variants.every(x => x.o[z.title] === x.o[o.title]));
  return ima.filter(o => !dupla(o)).sort((a, b) => rang(PRVE, a.title) - rang(PRVE, b.title)).map(o => {
    let v = o.values;
    if (o.title === 'Komplet') { const f = x => { const m = x.match(/(\d+)m.*?(\d+)\s*reflektora/i); return m ? [+m[1], +m[2]] : [0, 0]; }; v = [...v].sort((a, b) => f(a)[0] - f(b)[0] || f(a)[1] - f(b)[1]); }
    if (/^du[žz]ina$/i.test(o.title.trim())) { const f = x => { const m = x.trim().match(/^(\d+(?:[.,]\d+)?)/); return m ? parseFloat(m[1].replace(',', '.')) : 1 / 0; }; v = [...v].sort((a, b) => f(a) - f(b)); }
    if (o.title === 'Tip') v = tipRed(p.handle, v);
    return { title: o.title, values: v };
  });
}
export function pocetni(p) {
  const s = { ...(p.variants[0]?.o || {}) };
  for (const v of p.variants) { const k = Object.keys(v.o).find(x => v.o[x] === 'Crna'); if (k) { s[k] = 'Crna'; if (!p.variants.some(x => Object.keys(x.o).every(y => s[y] === x.o[y]))) Object.assign(s, v.o); break; } }
  if (p.handle !== 'sinska-rasveta-kompleti') { const t = p.options.find(o => o.title === 'Tip'); if (t) s.Tip = tipRed(p.handle, t.values)[0]; }
  return s;
}
export function varijanta(p, s) {
  const l = p.variants.filter(v => Object.keys(v.o).length).sort((a, b) => Object.keys(b.o).length - Object.keys(a.o).length); if (!l.length) return p.variants[0];
  return l.find(v => Object.keys(v.o).every(k => s[k] === v.o[k])) || l.find(v => Object.keys(v.o).every(k => !(k in s) || s[k] === v.o[k])) || l[0];
}
export const cena = (n, st) => `<div class="flex flex-col gap-1">${st ? `<div class="flex items-baseline gap-2"><span class="text-sm text-muted-foreground line-through tabular-nums">${rsd(st)}</span><span class="text-xs text-muted-foreground/50 line-through tabular-nums">${eur(st)} €</span></div>` : ''}<div class="flex items-center gap-3"><div class="flex items-baseline gap-1.5 overflow-hidden" style="min-width:0"><span class="inline-block ${st ? 'text-4xl font-semibold tracking-tight text-red-600' : 'text-3xl font-semibold'} font-heading tabular-nums" style="transform-origin:center bottom">${broj(n)}</span><span class="text-base font-normal text-foreground tabular-nums">RSD</span></div><div class="h-7 w-px bg-border flex-shrink-0"></div><div class="flex items-baseline gap-1 overflow-hidden"><span class="inline-block tabular-nums text-xl font-medium text-muted-foreground" style="transform-origin:center bottom">${eur(n)}</span><span class="text-sm text-muted-foreground/70">€</span></div></div><p class="text-xs text-muted-foreground/50 mt-0.5">Kurs: 1 € = 117,2 RSD · Narodna banka Srbije</p></div>`;
const OH = 'text-xs uppercase tracking-widest font-semibold mb-3';
export function izborOpcija(p, s) {
  if (p.variants.length < 2) return '';
  const kom = p.handle === 'sinska-rasveta-kompleti';
  return opcije(p).map(o => {
    if (kom && o.title === 'Tip reflektora') return '';
    if (o.values.length <= 1 && ['One Size', 'Default'].includes(o.values[0])) return '';
    const z = s[o.title];
    return `<div><h3 class="${OH} flex items-center gap-0"><span>${esc(o.title)}</span>${z ? `<span class="ml-2 normal-case tracking-normal font-normal text-muted-foreground" style="font-weight:400">— <span class="text-sm text-muted-foreground" style="font-weight:400">${esc(natpisIzbora(p, o.title, z))}</span></span>` : ''}</h3><div class="flex flex-wrap gap-2${o.values.length > 3 && o.values.some(v => natpis(p, o.title, v).length > 14) && o.values.every(v => natpis(p, o.title, v).length < 32) ? ' opc-dva' : ''}">${o.values.map(v => {
      const ima = p.variants.some(x => x.o[o.title] === v && !x.out && (o.title === 'Tip' || Object.keys(x.o).every(k => k === o.title || s[k] == null || s[k] === x.o[k])));
      return `<button data-opc="${esc(o.title)}" data-v="${esc(v)}" ${ima ? '' : 'disabled '}class="min-w-[48px] px-4 py-2.5 text-sm border transition-all ${z === v ? 'border-accent bg-foreground text-background font-semibold' : 'border-border hover:border-accent/60'}${ima ? '' : ' opacity-30 cursor-not-allowed line-through'}">${esc(natpis(p, o.title, v))}</button>`;
    }).join('')}</div></div>`;
  }).join('');
}
export const dugmeKorpa = (k, { out = false, off = false, sakrij = false, dodato = false } = {}) => `<div class="flex gap-3 transition-all duration-500 overflow-hidden ${sakrij ? 'max-h-0 opacity-0 pointer-events-none' : 'max-h-[120px] opacity-100'}" data-korpa-red><div class="flex items-center border"><button data-kol="-1" class="p-3 hover:bg-muted transition-colors" ${k < 2 ? 'disabled ' : ''}aria-label="Smanji količinu">${ic('minus', 'h-4 w-4')}</button><span class="w-12 text-center text-sm font-medium tabular-nums">${k}</span><button data-kol="1" class="p-3 hover:bg-muted transition-colors" aria-label="Povećaj količinu">${ic('plus', 'h-4 w-4')}</button></div><button type="button" name="add" data-dodaj ${out || off ? 'disabled ' : ''}class="flex-1 flex items-center justify-center gap-2 py-3.5 text-sm font-semibold uppercase tracking-wide transition-all ${out ? 'bg-muted text-muted-foreground cursor-not-allowed' : dodato ? 'bg-green-700 text-white' : 'bg-foreground text-background hover:opacity-90'}${off ? ' opacity-50 cursor-not-allowed' : ''}">${dodato ? ic('check', 'h-4 w-4') + 'Dodato' : out ? 'Rasprodato' : 'Dodaj u korpu'}</button></div>`;

/* ---------- galerija ---------- */
export function galerija(p, sl, i, od) {
  const n = sl.length, bg = p.mainBackground || 'bg-muted', st = 'absolute top-1/2 -translate-y-1/2 bg-black/40 hover:bg-black/70 text-white rounded-full p-1.5 opacity-0 group-hover:opacity-100 transition-opacity duration-200';
  const pr = sl.slice(od, od + 5);
  return `<div class="relative w-full ${p.mainMaxWidth || 'max-w-[88%]'} mx-auto ${p.mainAspect || 'aspect-square'} overflow-hidden ${bg} rounded-sm group touch-pan-y select-none" data-gl><div class="absolute inset-0 transition-transform duration-300 ease-out">${n ? slika(sl[i], { alt: `${p.title} ${i + 1}`, cls: 'transition-opacity duration-300', sizes: '(max-width: 1024px) 100vw, 50vw', packshot: !!p.mainBackground, eager: true }) : ''}</div>${n > 1 ? `<button data-gi="${(i - 1 + n) % n}" aria-label="Prethodna slika" class="${st} left-3">${ic('chevron-left', 'h-5 w-5')}</button><button data-gi="${(i + 1) % n}" aria-label="Sledeća slika" class="${st} right-3">${ic('chevron-right', 'h-5 w-5')}</button><div class="absolute top-3 right-3 bg-black/50 text-white text-[11px] px-2 py-0.5 rounded-full">${i + 1} / ${n}</div><div class="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5">${sl.map((_, x) => `<button data-gi="${x}" aria-label="Slika ${x + 1}" class="rounded-full transition-all duration-200 ${x === i ? 'w-4 h-1.5 bg-accent' : 'w-1.5 h-1.5 bg-white/50 hover:bg-white/80'}"></button>`).join('')}</div>` : ''}</div>${n > 1 ? `<div class="flex items-center gap-2"><button data-god="${od - 1}" ${od <= 0 ? 'disabled ' : ''}aria-label="Pomeri levo" class="shrink-0 flex items-center justify-center w-7 h-7 text-muted-foreground hover:text-foreground disabled:opacity-20 transition-opacity">${ic('chevron-left', 'h-4 w-4')}</button><div class="flex gap-2 flex-1">${pr.map((m, a) => `<button data-gi="${od + a}" aria-label="Prikaži sliku ${od + a + 1}" class="relative flex-1 aspect-square overflow-hidden rounded-sm bg-muted transition-all duration-200 ${od + a === i ? 'ring-2 ring-accent opacity-100' : 'opacity-45 hover:opacity-75'}">${slika(m, { alt: `${p.title} ${od + a + 1}`, pad: 'p-[6%]', sizes: '(max-width: 1024px) 22vw, 160px', packshot: !!p.mainBackground })}</button>`).join('')}${Array.from({ length: Math.max(0, 5 - pr.length) }, () => '<div class="flex-1 aspect-square"></div>').join('')}</div><button data-god="${od + 1}" ${od >= Math.max(0, n - 5) ? 'disabled ' : ''}aria-label="Pomeri desno" class="shrink-0 flex items-center justify-center w-7 h-7 text-muted-foreground hover:text-foreground disabled:opacity-20 transition-opacity">${ic('chevron-right', 'h-4 w-4')}</button></div>` : ''}`;
}
export function pocetnaSlika(p) {
  const s = pocetni(p);
  if (p.comboImageMap) { const i = kombo(p, s); if (i != null) return i; }
  else if (!p.imageToKomplet) { const v = varijanta(p, s); const i = v?.img ? p.images.indexOf(v.img) : -1; if (i > 0) return i; }
  return 0;
}
export function kombo(p, s) {
  const { optionTitles: t, keyToIndex: m } = p.comboImageMap, k = t.map(x => s[x] ?? '').join('||');
  if (m[k] != null) return m[k];
  const e = Object.entries(m).find(([a]) => { const r = a.split('||'); return t.every((x, i) => !s[x] || s[x] === r[i]); });
  return e ? e[1] : null;
}
export const harmonika = (t, b, otv) => `<div class="border-b last:border-0"><button data-harm aria-expanded="${!!otv}" class="flex w-full items-center justify-between py-4 text-left"><span class="text-sm font-medium">${t}</span>${ic('chevron-down', 'h-4 w-4 text-muted-foreground transition-transform duration-200' + (otv ? ' rotate-180' : ''))}</button><div class="overflow-hidden transition-all duration-200 ${otv ? 'max-h-[2000px] pb-4' : 'max-h-0'}"><div class="text-sm text-muted-foreground leading-relaxed">${b}</div></div></div>`;
export const opis = h => h ? `<div class="product-description">${h}</div>` : '';
