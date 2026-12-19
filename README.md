# Hanin svijet

Crtići i slike koje stvara Hana. Stranica: https://sbatinac.github.io/hanin-svijet/

## Dodavanje filmova i slika
1. Ubaci film u Drive mapu **Video**, a sliku u mapu **Slike** (Hanin Google račun).
2. Osvježi stranicu. Filmovi idu redom po broju u nazivu (1, 2, 3...), a slike od najnovije.

- Naziv datoteke je naslov na stranici: `Mačka i oblak.mp4` postaje "Mačka i oblak".
- Naslovna slika filma uzima se iz sredine filma. Ako želiš drugu, stavi sliku istog naziva uz film (`Kolaci.jpg` uz `Kolaci.mp4`).
- Podmape postaju kartice na stranici (npr. mapa `Životinje` u mapi `Slike`).
- Novi film Google obrađuje neko vrijeme prije nego se može pustiti.

## Lutke na pozornici
Slike lutaka su u mapi `img/`. Ako zamijeniš datoteku istim nazivom i omjerom (prozirna pozadina), mijenja se i na pozornici.

## Glazba
`glazba.mp3` je vlastita melodija skladana za ovu stranicu. Svira samo ako posjetitelj to odabere.

## Lajkovi i poruke
Rade preko Google Apps Scripta (`apps-script/Code.gs`, upute su na vrhu datoteke). URL web-aplikacije ide u `ENDPOINT` u `index.html`; dok je prazan, lajkovi i poruke su skriveni. Svaku poruku roditelj mora odobriti preko linka u mailu.

## Postavke
U `index.html`, dio `POSTAVKE`:
- `FOLDERS`: ID-jevi dviju Drive mapa (dio poveznice iza `/folders/`). Mape moraju biti dijeljene kao **Svi koji imaju vezu, Čitatelj**.
- `DRIVE_KEY`: isti Google API ključ kao na ostalim stranicama, vrijedi za `sbatinac.github.io`.

## Privatnost
Stranica ima `noindex`, pa je tražilice ne bi trebale prikazivati. Svatko s poveznicom može vidjeti sve što je u mapama, zato u njih ne stavljaj fotografije djeteta, adresu ni ime škole.
