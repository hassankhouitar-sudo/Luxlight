// Pravi ceo sajt u folder dist/ iz podataka u src/. Pokretanje: npm run build
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import * as Z from './src/zajednicko.js';
const { esc, ic, slika } = Z;
const R = path.dirname(fileURLToPath(import.meta.url)), S = path.join(R, 'src'), D = path.join(R, 'dist');
const rd = f => fs.readFileSync(path.join(S, f), 'utf8'), J = f => JSON.parse(rd(f));
const wr = (f, t) => { const p = path.join(D, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, t); };
const cfg = J('podesavanja.json'), IM = J('data/images.json'), P = J('data/products.json'), K = J('data/categories.json'), META = J('data/meta.json'), AMB = J('data/ambijent.json');
fs.rmSync(D, { recursive: true, force: true }); fs.cpSync(path.join(R, 'public'), D, { recursive: true });
const god = new Date().getFullYear(), V = Date.now().toString(36);
export const slug = h => h.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/[^\w-]+/g, '-').toLowerCase();
const m = b => { if (!b) return null; if (!IM[b]) throw Error('Nedostaje slika: ' + b); return { b, ...IM[b], r: undefined }; };

/* ---------- kategorije ---------- */
const kat = Object.fromEntries(K.map(c => [c.handle, c])), PRIK = { 'oprema-za-monofaznu-šinu': 'Oprema i dodaci za šinsku rasvetu' };
const deca = h => K.filter(c => c.parent === h).sort((a, b) => a.rank - b.rank);
const lanac = h => { const r = []; while (h) { r.unshift(kat[h]); h = kat[h].parent; } return r; };
const kime = c => /^led-trake-\d+v-[a-z]+$/.test(c.handle) ? c.name.replace(/\s+\d+V$/i, '') : c.name;
const kurl = h => '/products?category=' + encodeURIComponent(h);

/* ---------- kartice ---------- */
const kart = p => { const [a, b] = Z.opseg(p), s = [p.thumb, ...p.cardImages.filter(x => x !== p.thumb)].filter((x, i, l) => x && l.indexOf(x) === i).slice(0, 6).map(m); const naj = p.variants.find(v => v.price === a); return { id: p.id, h: p.handle, t: p.title, p: a, st: naj?.stara, od: b > a || undefined, l: Z.oznaka(p) || undefined, s, c: p.cats, d: Date.parse(p.created), ras: Z.rasprodat(p) || undefined }; };
const KAT = P.map(kart), kh = Object.fromEntries(KAT.map(k => [k.h, k]));

/* ---------- okvir strane ---------- */
const uNalog = h => h.replace(/<a ([^>]*)href="\/auth\/login"([^>]*)>/g, (_, a, b) => `<a data-nalog ${a}href="/nalog"${b}>`.replace(/Prijavi se/g, 'Moj nalog')).replace('<span>Prijavi se</span>', '<span>Moj nalog</span>');
// fiksna pozadina sa siluetama rasvete (stoji dok se skroluje)
const POZADINA = rd('delovi/pozadina.html').trim();
let hdr = uNalog(rd('delovi/header.html')).replace('aria-label="Otvori meni"', 'aria-label="Otvori meni" data-meni').replace('aria-label="Pretraga"', 'aria-label="Pretraga" data-pretraga').replace('aria-label="Korpa"', 'aria-label="Korpa" data-korpa');
const ftr = rd('delovi/footer.html').replace(/<span[^>]*>Powered by Amboras<\/span>/, '').replace(/©\s*2026/, '© ' + god).replace(/<button([^>]*)>Upravljanje kolačićima/, '<button data-kolacici$1>Kolačići');
const obav = rd('delovi/obavestenje.html').replace('aria-label="Dismiss announcement"', 'aria-label="Zatvori obaveštenje" data-zatvori-obav').replace('<div ', '<div id="obavestenje" ');
const menSub = 'py-2 text-sm text-muted-foreground hover:text-foreground transition-colors', menRed = 'flex items-center justify-between py-3.5 text-base font-medium ', mg = 'text-muted-foreground group-hover:text-accent ', ml = 'text-lg leading-none';
const menStavke = K.filter(c => !c.parent).sort((a, b) => a.rank - b.rank).map(c => { const d = deca(c.handle);
  return d.length ? `<div class="border-b border-border/30"><button type="button" data-podmeni aria-expanded="false" class="flex w-full items-center justify-between py-3.5 text-base font-medium text-left hover:text-accent transition-colors group"><span>${c.name}</span><span class="${mg}transition-transform duration-200 ${ml}">›</span></button><div hidden class="pb-3 pl-3 ml-1 border-l border-border/50 flex flex-col"><a class="${menSub}" href="${kurl(c.handle)}">Sve iz kategorije</a>${d.map(x => `<a class="${menSub}" href="${kurl(x.handle)}">${PRIK[x.handle] || x.name}</a>`).join('')}</div></div>`
    : `<a class="${menRed}border-b border-border/30 hover:text-accent transition-colors group" href="${kurl(c.handle)}"><span>${c.name}</span><span class="${mg}transition-colors ${ml}">›</span></a>`; }).join('');
let men = uNalog(rd('delovi/meni.html'));
{ const a = men.indexOf('<div class="border-b border-border/30">'), b = men.indexOf('<div class="mt-6 flex flex-col gap-0.5">'); if (a < 0 || b < 0) throw Error('meni'); men = men.slice(0, a) + menStavke + men.slice(b); }
men = men.replace('<div ', '<div id="meni" hidden ').replace('aria-label="Zatvori meni"', 'aria-label="Zatvori meni" data-zatvori').replace(/<button([^>]*)>(<svg[^>]*lucide-search)/, '<button data-pretraga$1>$2');
const popup = rd('delovi/popup.html').replace('<div ', '<div id="popup" hidden ').replace('<form ', '<form data-forma="newsletter" ').replace('type="email"', 'type="email" name="email"').replace('aria-label="Zatvori"', 'aria-label="Zatvori" data-zatvori').replace(/<button([^>]*)>Ne, hvala/, '<button data-zatvori$1>Ne, hvala');
const kol = rd('delovi/kolacici.html').replace('<div ', '<div id="kolacici" hidden ').replace(/<button([^>]*)>U redu/, '<button data-kol-izbor="da"$1>U redu').replace(/<button([^>]*)>Isključi/, '<button data-kol-izbor="ne"$1>Isključi');
const navrh = rd('delovi/navrh.html').replace('<button ', '<button id="navrh" ').replace('translate-y-0 opacity-100', 'pointer-events-none translate-y-3 opacity-0');
const OP = 'Premium dekorativna rasveta koja definiše atmosferu. Šinska, zidna i dekorativna rasveta, LED trake i profili. Besplatno projektovanje rasvete.';
const pre = fs.readdirSync(path.join(R, 'public/fonts')).filter(f => f.includes('.p.'));
function strana(f, { naslov, opis = OP, telo, url, slikaUrl, gola = false, ld = '', robots = '' }) {
  if (/%%[A-Z]/.test(telo)) throw Error('Nepopunjeno mesto u ' + f + ': ' + telo.match(/%%[A-Z][^%]*%%/)?.[0]);
  wr(f, `<!DOCTYPE html>
<html lang="sr-Latn" class="Slo8bW_variable TQhOeW_variable y1sN6q_variable light" style="color-scheme:light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>${esc(naslov)}</title><meta name="description" content="${esc(opis)}"><meta name="theme-color" content="#0a1628">${robots ? `<meta name="robots" content="${robots}">` : `<link rel="canonical" href="${cfg.sajt}${url}">`}<meta property="og:title" content="${esc(naslov)}"><meta property="og:description" content="${esc(opis)}"><meta property="og:site_name" content="LuxLight"><meta property="og:type" content="website"><meta property="og:locale" content="sr_RS">${slikaUrl ? `<meta property="og:image" content="${cfg.sajt}${slikaUrl}"><meta name="twitter:card" content="summary_large_image">` : ''}<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/apple-touch-icon.png">${pre.map(x => `<link rel="preload" href="/fonts/${x}" as="font" type="font/woff2" crossorigin>`).join('')}<link rel="stylesheet" href="/stil.css?v=${V}"><script>if(/^www[.]|[.]workers[.]dev$/.test(location.hostname))location.replace('https://luxlight.rs'+location.pathname+location.search+location.hash);document.documentElement.classList.add('js')</script><script type="module" src="/app.js?v=${V}"></script>${ld}</head><body>${gola ? '' : POZADINA + obav + hdr}<main class="min-h-screen">${telo}</main>${gola ? '' : ftr + navrh + popup + men + kol}<div id="poruke" aria-live="polite"></div></body></html>`);
}
wr('stil.css', rd('osnova.css') + rd('dodatak.css'));
for (const f of ['app.js', 'zajednicko.js', 'ikone.js', 'qr.js', 'heroj.js', 'kasa.js', 'nalog.js', 'asistent.js']) wr(f, rd(f).replace(/((?:from |import\()'\.\/[\w]+\.js)'/g, `$1?v=${V}'`));

/* ---------- staticne strane ---------- */
const NAS = { about: '/about', contact: '/contact', faq: '/faq', shipping: '/shipping', terms: '/terms', privacy: '/privacy', novosti: '/novosti', partneri: '/partneri', projektovanje: '/projektovanje', collections: '/collections' };
const NN = { contact: 'Kontakt | Luxlight', projektovanje: 'Besplatno projektovanje rasvete | Luxlight' }, def = 'Discover curated';
for (const [k, u] of Object.entries(NAS)) {
  let t = rd(`strane/${k}.html`);
  if (k === 'faq') t = t.replace(/<button class="flex w-full/g, '<button data-harm class="flex w-full');
  if (k === 'projektovanje') t = t.replace('<form ', '<form data-forma="projektovanje" ');
  if (k === 'contact') t = t.replaceAll('Khouitar.co@gmail.com', cfg.emailKontakt || 'Khouitar.co@gmail.com');
  strana(u.slice(1) + '.html', { naslov: NN[k] || META[k][0], opis: META[k][1].startsWith(def) ? OP : META[k][1], telo: t, url: u });
}
strana('404.html', { naslov: 'Strana nije pronađena | Luxlight', telo: rd('strane/notfound.html').replace('Page Not Found', 'Strana nije pronađena').replace(/The page you(?:'|&#x27;|’)re looking for doesn(?:'|&#x27;|’)t exist or has been moved\./, 'Strana koju tražite ne postoji ili je premeštena.').replace('Go Home', 'Početna').replace('Shop All', 'Svi proizvodi'), robots: 'noindex' });
{ const o = rd('strane/omiljeni.html'), i = o.indexOf('<div class="container-custom py-10'); strana('omiljeni.html', { naslov: 'Moji omiljeni | Luxlight', telo: o.slice(0, i) + '<div id="omiljeni">' + o.slice(i) + '</div>', robots: 'noindex' }); }
strana('nalog.html', { naslov: 'Moj nalog | Luxlight', telo: rd('strane/nalog.html'), robots: 'noindex' });
strana('odjava.html', { naslov: 'Odjava od podsetnika | Luxlight', telo: '<div class="container-custom py-10 lg:py-14"><div id="odjava" class="nl-odjava"><h1>Podsetnici o korpi</h1><p>Ako kliknete na dugme, više vam nećemo slati mejlove o proizvodima koje ste ostavili u korpi. Potvrde o porudžbinama i dalje stižu.</p><button type="button" class="nl-dugme">Ne šaljite mi podsetnike</button></div></div>', robots: 'noindex' });
strana('search.html', { naslov: 'Pretraga | Luxlight', telo: `<div class="border-b border-border"><div class="container-custom py-10 md:py-14"><div class="max-w-2xl mx-auto"><h1 class="font-heading text-3xl md:text-4xl mb-6 text-center">Pretraga</h1><form class="relative" action="/search">${ic('search', 'absolute left-0 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground')}<input autocomplete="off" name="q" class="w-full border-b border-foreground/20 bg-transparent pl-8 pr-4 py-4 text-lg font-heading placeholder:text-muted-foreground/60 focus:border-accent focus:outline-none transition-colors" enterkeyhint="search" inputmode="search" aria-label="Pretraga" placeholder="Šta tražite? npr. šinska rasveta, GU10, LED traka..." type="text"></form></div></div></div><div class="container-custom py-8"><div id="rezultati" aria-live="polite" class="space-y-8"></div></div>`, robots: 'noindex' });
const znak = t => { if (!t.includes('tracking-tight">Luxlight</span>')) throw Error('znak'); return t.replace('tracking-tight">Luxlight</span>', 'tracking-tight"><span class="text-accent">Lux</span>Light</span>'); };
strana('checkout.html', { naslov: 'Poručivanje | Luxlight', telo: znak(rd('strane/kasa.html')), gola: true, robots: 'noindex' });
strana('checkout/success.html', { naslov: 'Hvala na kupovini | Luxlight', telo: znak('<div class="checkout-shopify-theme min-h-screen flex flex-col bg-background text-foreground"><header class="bg-background px-6 sm:px-10 lg:px-14"><div class="flex h-16 items-center justify-between"><a aria-label="Luxlight početna" href="/"><span class="font-heading text-2xl font-semibold tracking-tight">Luxlight</span></a></div></header><div id="hvala"></div></div>'), gola: true, robots: 'noindex' });

strana('potvrda.html', { naslov: 'Potvrda porudžbine | Luxlight', telo: znak('<div class="checkout-shopify-theme min-h-screen flex flex-col bg-background text-foreground"><header class="bg-background px-6 sm:px-10 lg:px-14"><div class="flex h-16 items-center justify-between"><a aria-label="Luxlight početna" href="/"><span class="font-heading text-2xl font-semibold tracking-tight">Luxlight</span></a></div></header><div id="potvrda"></div></div>'), gola: true, robots: 'noindex' });

/* ---------- pocetna ---------- */
{ let t = rd('strane/home.html');
  const mala = k => `<a class="fx-tilt fx-spotlight relative flex-none w-64 sm:w-72 group/card" data-mala="${esc(k.h)}" href="${Z.url(k.h)}"><div class="space-y-3"><div class="relative aspect-[3/4] overflow-hidden bg-muted">${slika(k.s[0], { alt: k.t, cls: 'group-hover/card:scale-[1.03] transition-transform duration-500 ease-out', sizes: '288px' })}</div><div class="space-y-1 pr-2"><h3 class="text-sm font-medium line-clamp-2 group-hover/card:underline underline-offset-4">${esc(k.t)}</h3><div class="flex items-center gap-2 flex-wrap">${k.od ? '<span class="text-sm text-muted-foreground font-body">od</span>' : ''}<div class="flex flex-col gap-1" data-cena>${Z.cenaRed(k)}</div>${k.l ? `<span class="text-[10px] uppercase tracking-wide border border-foreground/30 text-foreground px-1.5 py-0.5 rounded-sm whitespace-nowrap">${k.l}</span>` : ''}</div></div></div></a>`;
  const red = [...t.matchAll(/<a class="fx-tilt fx-spotlight relative flex-none[^"]*" href="\/products\/([^"]+)"/g)].map(x => decodeURIComponent(x[1]));
  if (red.length < 5) throw Error('popularni'); const a = t.indexOf('<a class="fx-tilt fx-spotlight relative flex-none'), poc = t.lastIndexOf('<div', a), kr = t.indexOf('</div><button aria-label="Sledeći"', a) > 0 ? t.indexOf('</div><button aria-label="Sledeći"', a) : t.indexOf('</div><button class="absolute right-0', a);
  if (kr < 0) throw Error('kraj popularnih'); t = t.slice(0, a) + red.map(h => mala(kh[h])).join('') + t.slice(kr);
  t = t.slice(0, poc) + t.slice(poc).replace('<div ', '<div data-traka ');
  t = t.replace('aria-label="Prethodni"', 'aria-label="Prethodni" data-pomeri="-1"').replace('aria-label="Sledeći"', 'aria-label="Sledeći" data-pomeri="1"');
  t = t.replace(/<form(?=[^>]*>(?:(?!<\/form>).)*home-newsletter-email)/s, '<form data-forma="newsletter"').replace('id="home-newsletter-email"', 'id="home-newsletter-email" name="email"');
  strana('index.html', { naslov: 'LuxLight | Šinska i dekorativna rasveta, LED trake i profili', telo: t, url: '/', slikaUrl: Z.src(kh['sinska-rasveta-kompleti'].s[0], 960), ld: `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'Store', name: 'LuxLight', url: cfg.sajt, telephone: '+' + cfg.viber, sameAs: ['https://www.instagram.com/sinskarasveta/'] })}</script>` });
}

/* ---------- liste proizvoda ---------- */
const SAV = { profil: [['Odmastite profil', 'Pre lepljenja trake obrišite unutrašnjost profila alkoholom, da uklonite prašinu i ulje od mašinske obrade. Ako se ovo preskoči, lepak posle par meseci popušta zbog toplote.'], ['Kvalitetna traka', 'Koristite trake sa originalnom 3M podlogom, a ne najjeftinije trake sa no-name lepkom.'], ['Dubina profila', 'Kod preplitkog profila (ispod 7mm) traka je preblizu difuzoru pa se vide pojedinačne LED tačkice. Za ravnomernu, neprekidnu liniju preporučujemo dublji profil (poput R5) uz COB LED traku ili difuzor od mlečne (bele) plastike.'], ['Koja traka ide', 'Profil prima LED trake do 10mm širine. Za efekat neprekidne linije bez tačkica preporučujemo COB traku.']] };
const nap = P.find(p => p.handle === 'led-trafo-12v').extra.replace(/^<section[^>]*>/, '').replace(/<\/section>$/, '');
const savet = k => k === 'profil' ? `<ul id="savet-profil" hidden class="mt-5 grid gap-5 sm:grid-cols-2">${SAV.profil.map(([a, b]) => `<li class="flex gap-3"><span aria-hidden="true" class="mt-2 h-1 w-1 shrink-0 rounded-full bg-accent/70"></span><div><h3 class="text-sm font-semibold text-white">${a}</h3><p class="mt-1 text-sm leading-relaxed text-white/70">${b}</p></div></li>`).join('')}</ul>` : `<div id="savet-napajanje" hidden class="mt-5">${nap.replace(/<h2[\s\S]*?<\/h2>/, '')}</div>`;
const uKat = h => KAT.filter(k => !h || k.c.includes(h)), korenSort = h => h && lanac(h)[0].handle === 'sinska-rasveta' ? 'price-high' : 'newest';
const OPK = { 'sinska-rasveta': 'Šinska rasveta', };
const sitemap = ['/', ...Object.values(NAS), '/products'];
for (const c of [{ handle: '' }, ...K]) {
  const h = c.handle, l = Z.poredjaj(uKat(h), korenSort(h)), n = Math.ceil(l.length / 16);
  let t = rd(`kategorije/${h ? slug(h) : '_svi'}.html`);
  t = t.replace('%%GRID%%', `<div id="mreza" data-kat="${esc(h)}" data-sort="${korenSort(h)}">${l.length ? `<div class="${Z.MREZA}">${l.slice(0, 16).map(Z.kartica).join('')}</div>` : Z.PRAZNO}</div>`).replace('%%PAGER%%', `<div id="strane">${Z.strane(1, n)}</div>`).replaceAll('%%PAGER%%', '');
  t = t.replace(/%%SL:([^%]+)%%/g, (_, x) => { const p = Z.poredjaj(uKat(x), 'newest')[0]; return p ? slika(p.s[0], { alt: kat[x].name, cls: 'transition-transform duration-500 group-hover:scale-[1.03]', sizes: '(min-width: 1024px) 320px, 50vw' }) : ''; }).replace(/%%SAVET:(\w+)%%/g, (_, k) => savet(k));
  if (h === 'galanterija-modularna-galanterija') t = t.replace('<form ', '<form data-forma="modularna" ');
  t = t.replace(/<button([^>]*)>(<svg[^>]*sliders-horizontal)/, '<button data-filteri$1>$2');
  const ime = h ? (PRIK[h] || c.name) : 'Svi proizvodi', u = h ? kurl(h) : '/products';
  strana(h ? `_kat/${slug(h)}.html` : 'products.html', { naslov: `${h && lanac(h).length > 1 ? `${ime} – ${lanac(h).at(-2).name}` : ime} | Luxlight`, opis: h ? `${ime}: pogledajte ponudu, cene i dostupne opcije. Dostava za 1–2 radna dana, besplatna preko 10.000 RSD.` : undefined, telo: t, url: u });
  if (h && l.length) sitemap.push(u);
}

/* ---------- strane proizvoda ---------- */
const CH = `<li class="flex shrink-0 items-center gap-1.5">`, KR = ic('chevron-right', 'h-3 w-3 shrink-0 opacity-60');
const ikP = { truck: ic('truck', 'h-5 w-5 mx-auto mb-1.5 transition-colors group-hover:text-accent', 1.5) };
const PRED = rd('delovi/prednosti.html'), POZ = rd('delovi/pozovite.html');
const DOS = Z.harmonika('Dostava i povrat', `<ul class="space-y-2">${['Sve porudžbine se odmah realizuju i šalju istog radnog dana do 15h', 'Dostava putem BEX kurirske službe', 'Rok isporuke je 1–2 radna dana, zavisno od kurirske službe', 'Besplatan povrat u roku od 14 dana od isporuke', 'Proizvodi moraju biti nekorišćeni sa originalnom etiketom i ambalažom'].map(x => `<li>${x}</li>`).join('')}</ul>`)
  + Z.harmonika('Uputstvo za upotrebu', `<ul class="space-y-2"><li>Pogledajte etiketu sa uputstvima na proizvodu</li><li>Čuvajte na hladnom, suvom mestu, van direktnog sunčevog svetla</li><li>Rukujte pažljivo radi očuvanja kvaliteta proizvoda</li></ul>`)
  + Z.harmonika('Besplatna dostava', `<ul class="space-y-2"><li>Besplatna dostava za sve porudžbine iznad <span class="text-foreground font-medium">10.000 RSD</span>.</li><li>Ispod tog iznosa dostavu plaćate kuriru prilikom preuzimanja, po cenovniku BEX-a.</li></ul>`);
const cene = {};
for (const p of P) {
  const s = Z.pocetni(p), v = Z.varijanta(p, s), sl = p.images.map(m), i = Z.pocetnaSlika(p), od = Math.min(Math.max(0, sl.length - 5), i >= 5 ? i - 4 : 0), kom = p.handle === 'sinska-rasveta-kompleti';
  for (const x of p.variants) cene[x.id] = [p.title, x.title === 'Default' || x.title === 'Default Title' ? '' : x.title, x.price, p.handle, x.out ? 1 : 0, x.stara || 0];
  const put = p.cats.map(lanac).sort((a, b) => b.length - a.length)[0] || [];
  const mr = `<div class="border-b"><div class="container-custom py-3"><nav aria-label="Putanja"><ol class="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[11px] leading-relaxed tracking-wide text-muted-foreground sm:text-xs">${CH}<a class="transition-colors hover:text-foreground" href="/">Početna</a></li>${[['Svi proizvodi', '/products'], ...put.map(c => [kime(c), kurl(c.handle)])].map(([a, b]) => `${CH}${KR}<a class="transition-colors hover:text-foreground" href="${b}">${esc(a)}</a></li>`).join('')}${CH}${KR}<span aria-current="page" class="text-foreground">${esc(p.title)}</span></li></ol></nav></div></div>`;
  const vs = p.variantSpecs, ver = vs && vs.versions[vs.byVariant[v?.id] ?? vs.initial], intro = ver ? ver.intro : p.intro, specs = ver ? ver.specs : p.specs;
  const ambS = AMB[p.handle], amb = ambS ? rd('delovi/ambijent.html').replace('<button ', '<button data-ambijent ') : '';
  const pod = { id: p.id, handle: p.handle, title: p.title, options: p.options, variants: p.variants.map(({ cimg, ...x }) => ({ ...x, ci: cimg || undefined })), images: p.images, sl, mainAspect: p.mainAspect, mainMaxWidth: p.mainMaxWidth, mainBackground: p.mainBackground, comboImageMap: p.comboImageMap, imageToKomplet: p.imageToKomplet, gu10OptionTitle: p.gu10OptionTitle, upsell: p.upsell, upsellGu10: p.upsellGu10, tipValues: p.tipValues, variantSpecs: vs, thumb: m(p.thumb), amb: ambS?.map(m), cis: Object.fromEntries(p.variants.filter(x => x.cimg).map(x => [x.cimg, m(x.cimg)])) };
  const telo = `${mr}<div class="container-custom py-8 lg:py-12"><div class="grid lg:grid-cols-2 gap-10 lg:gap-16" data-proizvod><div class="flex flex-col gap-5"><div class="flex flex-col gap-3" id="galerija">${Z.galerija(p, sl, i, od)}</div>${amb}</div><div class="lg:sticky lg:top-24 lg:self-start space-y-6"><div><div class="flex items-start justify-between gap-4"><h1 class="text-h2 font-heading font-semibold">${esc(p.title)}</h1><button type="button" data-srce="${p.id}" data-naziv="${esc(p.title)}" aria-pressed="false" aria-label="Dodaj u omiljene" title="Dodaj u omiljene" data-state="off" class="group inline-flex h-11 w-11 shrink-0 items-center justify-center border transition-colors border-foreground/20 text-foreground/70 hover:border-accent hover:text-accent">${ic('heart', 'h-5 w-5 transition-transform duration-300 group-active:scale-90', 1.5)}</button></div></div><div class="space-y-6" id="kupovina">${v ? `${Z.cena(v.price, v.stara)}${Z.izborOpcija(p, s)}${kom ? '<div data-komplet></div>' : ''}${Z.dugmeKorpa(1, { out: v.out })}` : `<p class="text-xl font-heading">Cena na upit</p>${Z.upit(p.title)}`}</div>${PRED}${POZ}<div class="border-t" id="harmonike">${intro ? Z.harmonika('Opis', Z.opis(intro), true) : ''}${specs ? Z.harmonika('Specifikacije', Z.opis(specs), !intro) : ''}${DOS}</div>${p.extra || ''}</div></div></div><section aria-labelledby="related-heading" class="border-t border-border"><div class="container-custom py-12 lg:py-16"><div class="mb-8 flex items-end justify-between gap-4"><div><p class="mb-2 text-xs uppercase tracking-[0.2em] text-muted-foreground">Preporučeno za vas</p><h2 id="related-heading" class="font-heading text-2xl font-light lg:text-3xl">Možda će vam se dopasti</h2></div><a class="shrink-0 text-xs uppercase tracking-[0.15em] text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline" href="/products">Svi proizvodi</a></div><div class="grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4">${p.rel.filter(h => kh[h]).map(h => Z.kartica(kh[h])).join('')}</div></div></section><script type="application/json" id="podaci">${JSON.stringify(pod).replace(/</g, '\\u003c')}</script>`;
  const [a, b] = Z.opseg(p), img = sl[0] ? Z.src(sl[0], 960) : '';
  const ld = { '@context': 'https://schema.org', '@type': 'Product', name: p.title, description: p.seoDesc || OP, image: p.images.slice(0, 5).map(x => cfg.sajt + Z.src(m(x), 960)), brand: { '@type': 'Brand', name: 'LuxLight' }, offers: a == null ? undefined : { '@type': 'AggregateOffer', priceCurrency: 'RSD', lowPrice: a, highPrice: b, offerCount: p.variants.length, availability: 'https://schema.org/' + (Z.rasprodat(p) ? 'OutOfStock' : 'InStock'), url: cfg.sajt + Z.url(p.handle) } };
  strana(`products/${slug(p.handle)}.html`, { naslov: p.seoTitle.includes('uxlight') ? p.seoTitle : p.seoTitle + ' | Luxlight', opis: p.seoDesc?.startsWith(def) ? OP : p.seoDesc, telo, url: Z.url(p.handle), slikaUrl: img, ld: `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>` });
  sitemap.push({ u: Z.url(p.handle), s: p.images.slice(0, 5).map(x => cfg.sajt + Z.src(m(x), 960)) });
}
const sl = P.map(p => slug(p.handle)); if (new Set(sl).size !== sl.length) throw Error('Dva proizvoda imaju istu adresu');
wr('data/katalog.json', JSON.stringify({ p: KAT, k: K.map(c => ({ h: c.handle, n: PRIK[c.handle] || c.name, r: c.parent ? kat[c.parent].name : '' })) }));
wr('data/cene.json', JSON.stringify(cene));
fs.writeFileSync(path.join(R, 'worker/podaci.js'), `// Pravi ga build.mjs, ne menjati rucno\nexport const CENE = ${JSON.stringify(cene)};\nexport const CFG = ${JSON.stringify(cfg)};\n// slike proizvoda za mejlove\nexport const SLIKE = ${JSON.stringify(Object.fromEntries(P.filter(p => p.thumb).map(p => [p.handle, fs.existsSync(path.join(R, `public/img/m/${p.thumb}.jpg`)) ? `m/${p.thumb}.jpg` : Z.src(m(p.thumb), 240).slice(5)])))};\n`);

// Podaci za AI asistenta: kratak opis svakog proizvoda i reci za pretragu (worker/asistent.js)
{
  const txt = h => String(h || '').replace(/<br\s*\/?>/gi, ' ').replace(/<\/(p|li|h\d|div|tr)>/gi, '. ').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ').replace(/(\s*\.\s*){2,}/g, '. ').replace(/^\.\s*/, '').trim();
  const norm = s => String(s).toLowerCase().replace(/đ/g, 'dj').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(), koren = w => (w.length <= 5 && w.length >= 4 && /[aeiou]$/.test(w) ? w.slice(0, -1) : w).slice(0, 5), reci = s => [...new Set(norm(s).split(' ').filter(w => w.length >= 3 || /\d/.test(w)).map(koren))].join(' ');
  const AIK = P.map(p => { const k = (p.cats || []).map(c => PRIK[c] || kat[c]?.name).filter(Boolean), o = p.options.map(x => `${x.title}: ${x.values.join(', ')}`).join('; '), prvi = p.options[0]?.title; return { h: p.handle, t: p.title, k, o: txt(p.intro).slice(0, 280), s: txt(p.specs).slice(0, 460), op: o.slice(0, 420), v: p.variants.map(v => [v.id, prvi ? v.o?.[prvi] || '' : '']), rt: reci(p.title), rk: reci(k.join(' ')), ro: reci(`${o} ${txt(p.intro)} ${txt(p.specs)}`) }; });
  fs.writeFileSync(path.join(R, 'worker/asistent-podaci.js'), `// Pravi ga build.mjs, ne menjati rucno\nexport const KAT = ${JSON.stringify(AIK)};\n`);
}
// mapa sajta za Google: sve strane, kategorije i proizvodi (proizvodi i sa slikama, za Google slike)
wr('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${sitemap.map(x => typeof x === 'string' ? { u: x, s: [] } : x).map(({ u, s }) => `<url><loc>${esc(cfg.sajt + u)}</loc>${s.map(i => `<image:image><image:loc>${esc(i)}</image:loc></image:image>`).join('')}</url>`).join('\n')}\n</urlset>\n`);
wr('admin.html', rd('admin/index.html').replaceAll('%%V%%', V)); const FF = rd('osnova.css').match(/@font-face\{[^}]*\}/g).filter(x => /font-style:normal/.test(x) && (/family:Inter;.*weight:[4567]00/.test(x) || /family:Playfair Display;.*weight:600/.test(x))).join(''); wr('admin/admin.css', FF + rd('admin/admin.css')); for (const f of ['admin.js', 'grafikoni.js', 'ikone.js']) wr('admin/' + f, rd('admin/' + f).replace(/((?:from |import\()'\.{1,2}\/[\w]+\.js)'/g, `$1?v=${V}'`)); wr('admin/manifest.json', rd('admin/manifest.json')); wr('admin-sw.js', rd('admin/admin-sw.js'));
wr('robots.txt', `User-agent: *\nDisallow: /checkout\nDisallow: /admin\nDisallow: /nalog\nDisallow: /odjava\nDisallow: /api/\nSitemap: ${cfg.sajt}/sitemap.xml\n`);
wr('_headers', `/admin*\n  X-Robots-Tag: noindex\n  X-Frame-Options: DENY\n  Content-Security-Policy: default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'\n  Cache-Control: no-cache\nhttps://:projekat.:nalog.workers.dev/*\n  X-Robots-Tag: noindex\n/img/*\n  Cache-Control: public, max-age=31536000, immutable\n/fonts/*\n  Cache-Control: public, max-age=31536000, immutable\n/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n`);
console.log(`Gotovo: ${P.length} proizvoda, ${K.length} kategorija, ${sitemap.length} adresa u mapi sajta.`);
