# LuxLight prodavnica

Ceo sajt luxlight.rs kao obične stranice, plus mali program (Cloudflare Worker) koji prima porudžbine, čuva ih u bazi i šalje emailove. Admin panel je na adresi `/admin`.

## Puštanje na internet (jednom)

1. **GitHub**: ubaci ovaj folder u privatni repozitorijum `luxlight`.
2. **Cloudflare**: Workers & Pages > Create > Import a repository > `luxlight`. Build komanda: `npm run build`, deploy komanda: `npx wrangler deploy`. Dobijaš privremenu adresu `luxlight.<nalog>.workers.dev`.
3. **Resend** (slanje emailova): dodaj domen `podrska.luxlight.rs` (poddomen, jer `luxlight.rs` zapise već koristi Amboras), upiši DNS zapise koje traži, pa napravi API ključ.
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
| Email za porudžbine bez menjanja koda | promenljiva `EMAIL_ZA` u Cloudflare-u |

Posle svake izmene na GitHub-u sajt se sam ponovo napravi, obično za 1–2 minuta.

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
