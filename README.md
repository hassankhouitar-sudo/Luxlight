# LuxLight prodavnica

Ceo sajt luxlight.rs kao obične stranice, plus mali program (Cloudflare Worker) koji prima porudžbine i šalje ih na email.

## Puštanje na internet (jednom)

1. **GitHub**: ubaci ovaj folder u privatni repozitorijum `luxlight`.
2. **Cloudflare**: Workers & Pages > Create > Import a repository > `luxlight`. Build komanda: `npm run build`, deploy komanda: `npx wrangler deploy`. Dobijaš privremenu adresu `luxlight.<nalog>.workers.dev`.
3. **Resend** (slanje emailova): dodaj domen `luxlight.rs`, upiši DNS zapise koje traži, pa napravi API ključ.
4. U Cloudflare projektu: Settings > Variables and Secrets > dodaj *Secret* `RESEND_API_KEY`.
5. Napravi probnu porudžbinu na privremenoj adresi.
6. Poveži domen `luxlight.rs` i `www.luxlight.rs`: Settings > Domains & Routes.

Dok `RESEND_API_KEY` nije upisan, kasa ne gubi porudžbine: kupac dobija dugme da istu porudžbinu pošalje preko Vibera.

## Podešavanja

| Šta | Gde |
|---|---|
| Proizvodi, cene, opisi | `src/data/products.json` (`price` je cena u RSD, `stara` je precrtana cena) |
| Račun, telefon, email za porudžbine, prag besplatne dostave | `src/podesavanja.json` |
| Kodovi za popust | `POPUSTI` na vrhu `worker/index.js` |
| Tekstovi strana (O nama, FAQ, Dostava...) | `src/strane/` |
| Email za porudžbine bez menjanja koda | promenljiva `EMAIL_ZA` u Cloudflare-u |

Posle svake izmene na GitHub-u sajt se sam ponovo napravi, obično za 1–2 minuta.

## Nova slika

`python3 tools/images.py <folder sa slikama> public/img src/data/images.json` napravi sve veličine. Ime iz `images.json` upiši u `images`, `cardImages` i `thumb` proizvoda.

## Rad na računaru

`npm install`, pa `npm run dev` otvara sajt na adresi http://localhost:8787.
