# LuxLight prodavnica

Ceo sajt luxlight.rs kao obične stranice, plus mali program (Cloudflare Worker) koji prima porudžbine, čuva ih u bazi i šalje emailove. Admin panel je na adresi `/admin`.

## Puštanje na internet (jednom)

1. **GitHub**: ubaci ovaj folder u privatni repozitorijum `luxlight`.
2. **Cloudflare**: Workers & Pages > Create > Import a repository > `luxlight`. Build komanda: `npm run build`, deploy komanda: `npx wrangler deploy`. Dobijaš privremenu adresu `luxlight.<nalog>.workers.dev`.
3. **Resend** (slanje emailova): domen `podrska.luxlight.rs` (zapisi su u Cloudflare DNS-u; `send.luxlight.rs` i `resend._domainkey.luxlight.rs` su stari zapisi od ranije, ne dirati), mejlovi idu sa `info@podrska.luxlight.rs`, a odgovori kupaca na `info@luxlight.rs`; API ključ se upisuje kao tajna `RESEND_API_KEY` u Cloudflare-u. Odgovori kupaca na info@luxlight.rs stižu na Gmail preko Cloudflare Email Routing-a.
4. U Cloudflare projektu: Settings > Variables and Secrets > dodaj dva *Secret* polja: `RESEND_API_KEY` i `ADMIN_LOZINKA` (lozinka za panel, najmanje 12 znakova, smisli je sam). Korisničko ime je `hassan`. Ako želiš drugo, dodaj i promenljivu `ADMIN_KORISNIK`.
5. Napravi probnu porudžbinu na privremenoj adresi.
6. Poveži domen `luxlight.rs` i `www.luxlight.rs`: Settings > Domains & Routes.

Baza (Cloudflare D1, `luxlight-baza`) i tabele u njoj prave se same pri prvom puštanju.

Porudžbina se ne gubi: ako email ne radi, upisana je u panel. Ako baza ne radi, stiže emailom uz upozorenje. Ako ne radi nijedno, kupac dobija dugme da istu porudžbinu pošalje preko Vibera.

## Podešavanja

| Šta | Gde |
|---|---|
| Početne cene i opisi | `src/data/products.json` (`price` je cena u RSD, `stara` je precrtana cena) |
| Račun, telefon, email za porudžbine, prag besplatne dostave | `src/podesavanja.json` |
| Kodovi za popust | u panelu, Popusti |
| Promena cene, sniženje, nema na stanju, sakrivanje proizvoda | u panelu, Proizvodi (važi odmah, bez novog puštanja sajta) |
| Novi proizvod sa slikama | `src/data/products.json` |
| Tekstovi strana (O nama, FAQ, Dostava...) | `src/strane/` |
| Email na koji stižu porudžbine | u panelu, Podešavanja (dok nije upisan, `emailPorudzbine` iz `src/podesavanja.json`) |

Posle svake izmene na GitHub-u sajt se sam ponovo napravi, obično za 1–2 minuta.

## Nalozi kupaca

- Strana `/nalog`. Kupac upiše email, dobije kod od 6 cifara i prijavljen je, bez lozinke. Radi tek kad je upisan `RESEND_API_KEY`.
- U nalogu su omiljeni proizvodi (isti na svakom uređaju), porudžbine sa tog emaila i podaci za dostavu.
- Kod važi 10 minuta i 5 pokušaja. Najviše 6 kodova dnevno po adresi i 60 za ceo sajt, da u besplatnom Resend paketu (100 emailova dnevno) ostane mesta za potvrde porudžbina.
- Kod: `worker/nalog.js`, `src/nalog.js`.

## Mejlovi

- Svi izgledi su u `worker/mejl.js`. U panelu, Podešavanja > Izgled mejlova, vidi se svaki i može da se pošalje na probu.
- Podsetnici za korpu: posle 30 minuta, 24 sata (kod `KORPA10`) i 48 sati. Pokreće ih Cloudflare na svakih 10 minuta (`crons` u `wrangler.jsonc`, kod `worker/podsetnici.js`). Prestaju čim kupac poruči, odjavi se ili u panelu klikneš „Javio sam se”. Najviše 40 dnevno. Isključuju se u Podešavanjima.
- Link iz mejla vraća korpu i na drugom uređaju i odmah upisuje kod.
- Male slike proizvoda za mejlove pravi `python3 tools/mejl_slike.py` (posle dodavanja novih proizvoda).

## Predračun i otpremnica

- Dugmad na strani porudžbine. U prozoru za štampu može i „Sačuvaj kao PDF”, ime fajla se samo upiše.
- Naziv firme, adresa, PIB i matični broj: Podešavanja > Podaci firme. Izgled: funkcija `dokument` u `src/admin/admin.js` i deo `@media print` u `src/admin/admin.css`.
- Ovo nisu fiskalni računi.

## Uživo na sajtu

- Na vrhu Pregleda. Otvorena strana se javlja serveru na 25 sekundi, dok je kupac aktivan (u poslednja 3 minuta). Broje se oni koji su se javili u poslednjih 60 sekundi.
- Uređaj na kom si prijavljen u panel se ne broji. Podaci se brišu posle sat vremena (tabela `prisutni`).

## Obaveštenja na telefonu

- Panel > Podešavanja > Uključi na ovom uređaju. Javlja za novu porudžbinu, potvrdu ili otkazivanje kupca i poruku sa sajta. Ne zavisi od Resend-a.
- Na iPhone-u panel prvo mora da se doda na početni ekran.
- Ključevi se prave sami i stoje u bazi. Kod: `worker/push.js`, `src/admin/admin-sw.js`.
- Kad se promeni adresa sajta (na primer sa workers.dev na luxlight.rs), obaveštenja treba uključiti ponovo na novoj adresi.

## Admin panel

- Adresa `/admin`, radi i na telefonu (Podeli > Dodaj na početni ekran).
- Pet pogrešnih prijava zaključava tu mrežu na 15 minuta. Prijava traje 30 dana. Nova `ADMIN_LOZINKA` odjavljuje sve uređaje.
- Posete se broje bez kolačića, bez čuvanja IP adrese. Nedovršene kupovine se brišu posle 30 dana.
- Otpremnica iz panela nije fiskalni račun.
- Kod: `worker/admin.js` (server), `worker/baza.js` (baza), `worker/mejl.js` (emailovi), `src/admin/` (izgled).

## Nova slika

`python3 tools/images.py <folder sa slikama> public/img src/data/images.json` napravi sve veličine. Ime iz `images.json` upiši u `images`, `cardImages` i `thumb` proizvoda.

## Rad na računaru

`npm install`, pa `npm run dev` otvara sajt na adresi http://localhost:8787.

## AI asistent

Dugme „Pitajte nas" dole desno otvara razgovor sa AI asistentom (nema ga na kasi i potvrdi porudžbine).

- Radi preko Cloudflare Workers AI (`"ai": { "binding": "AI" }` u `wrangler.jsonc`), bez posebnog ključa. Besplatno je 10.000 „neurona" dnevno (resetuje se u 01:00 po našem vremenu); asistent staje na 8.500 i kupcu nudi Viber i telefon do sutra.
- Zna katalog (pravi ga `build.mjs` u `worker/asistent-podaci.js`), trenutne cene i zalihe iz panela, pravila prodavnice (dostava, plaćanje, garancija, projektovanje). Uputstva su u `worker/asistent.js` (`UPUTSTVO`).
- Za svako pitanje bira do 7 najbližih proizvoda (reči iz pitanja, strana koju kupac gleda, korpa) i samo njih sme da preporuči. Proizvodi koje pomene pojavljuju se kao kartice sa slikom i cenom.
- Razgovori se čuvaju 30 dana (tabela `razgovori`) i vide u panelu pod **Razgovori**. Kad kupac ostavi telefon ili e-mail, stiže obaveštenje na telefon.
- U **Podešavanjima** se asistent uključuje i isključuje i bira model. Do 40 pitanja po razgovoru i 8 u minuti po kupcu.
- Lokalne probe: `AI_PROBA` pokazuje na lažni AI server (vidi `as.mjs`).
