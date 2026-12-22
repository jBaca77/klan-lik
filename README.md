# Klan Ładomirskich i Kraińskich — strona rodzinna

Nowa wersja strony archiwum rodzinnego. Wygląd i treści pochodzą z repozytorium
[rod-nazwisko](https://github.com/jBaca77/rod-nazwisko), które zostaje jako archiwum.

## Jak to jest zbudowane

```
zrodla/                 ← TU SIĘ PRACUJE
  strony/               ← treść każdej podstrony (te same foldery co na stronie)
  szablon/              ← wspólny wygląd: nagłówek, menu, stopka
  menu.json             ← menu (działy i podstrony)
  zjazd.json            ← najbliższy zjazd (licznik na stronie głównej)
  pliki/                ← pliki kopiowane bez zmian (dane archiwum, przeglądarka dokumentów)
zbuduj.py               ← składa gotową stronę
docs/                   ← GOTOWA STRONA (tego nie edytuj ręcznie, poza zdjęciami w docs/img)
  assets/               ← style, skrypty, czcionki, biblioteki
  img/                  ← zdjęcia (zmniejszone)
```

Nagłówek, menu i stopka są w jednym miejscu (`zrodla/szablon/`), więc zmiana menu albo wyglądu
od razu obejmuje wszystkie podstrony.

## Najczęstsze zadania

**Zmiana daty kolejnego zjazdu** — w `zrodla/zjazd.json` wpisz np. `"data": "2028-09-15T09:00"`,
miejsce i organizatora, potem zbuduj stronę.

**Nowa podstrona** — utwórz plik w `zrodla/strony/…`, na początku wpisz:

```html
<!--strona
{
 "tytul": "Tytuł strony",
 "opis": "Jedno zdanie opisu (dla Google i podglądu linku)",
 "uklad": "tresc",
 "hero": { "znak": "Mała etykieta nad tytułem", "tytul_html": "Tytuł <em>strony</em>", "podtytul": "Cytat lub podtytuł" }
}
-->
<div class="tresc karta">
  <p>Treść…</p>
</div>
```

Tytuł z pola `hero` trafia do zielonego nagłówka (tak jak na wszystkich podstronach).
Wspólny wygląd treści (karty, zdjęcia, przyciski) jest w `docs/assets/css/styl.css`, w części „PODSTRONY”.

Dopisz ją do `zrodla/menu.json`, jeśli ma być w menu.

**Budowanie strony** (po każdej zmianie w `zrodla/`):

```
python3 zbuduj.py
```

Potrzebny jest tylko Python 3. Skrypt odświeża też indeks wyszukiwarki (`docs/szukaj-indeks.json`).

## Podpisywanie osób na zdjęciach zjazdów

Strona robocza: `narzedzia/podpisy.html` (nie ma jej w menu, działa dla każdego, kto ma link; `?zjazd=19` otwiera
od razu XIX Zjazd). Każdy podpis to imię i nazwisko, miejsce na zdjęciu oraz osoba wskazana na drzewie klanowym (gałąź rodu).

**Zapis na własnym serwerze** (AWS, serwer domowy, hosting z PHP): nic nie trzeba ustawiać — strona sama wykrywa
plik `narzedzia/podpisy-serwer.php` leżący obok niej. Serwer z Ubuntu stawia `serwer/instaluj.sh`
(`sudo bash instaluj.sh podpisy.example.pl`). Zebrane podpisy są w `narzedzia/podpisy-zapis/` na serwerze: nie kasuj
tego folderu przy wgrywaniu strony. Pobieranie: `podpisy-serwer.php?pobierz=1` (dla `nanies_podpisy.py --plik`)
albo `podpisy-serwer.php?format=csv` (Excel, z położeniem pinezek).

**Zdjęcia grupowe w wysokiej rozdzielczości:** `python3 podmien_zdjecie.py 19 zdjecie.jpg` — ten sam kadr, pinezki zostają.

**Zapis w arkuszu Google (zamiast własnego serwera):**

1. Utwórz pusty arkusz Google, w nim Rozszerzenia → Apps Script, i wklej cały plik `zrodla/pliki/narzedzia/podpisy-arkusz.gs`.
2. Wdróż → Nowe wdrożenie → Aplikacja internetowa; Wykonaj jako: Ja; Kto ma dostęp: Każdy. Skopiuj adres kończący się na `/exec`.
3. Wpisz ten adres w `zrodla/pliki/narzedzia/podpisy-ustawienia.json`: `{"adres": "https://script.google.com/…/exec"}`
   i zbuduj stronę.

**Przeniesienie zebranych podpisów na strony zjazdów:** `python3 nanies_podpisy.py` (wszystkie zjazdy) albo
`python3 nanies_podpisy.py 19` (jeden). Skrypt pobiera podpisy z chmury, zapisuje `osoby.json` przy zdjęciu,
włącza podpisy na stronie zjazdu i buduje stronę.

## Publikacja (GitHub Pages)

Settings → Pages → *Build and deployment*: **Deploy from a branch**, gałąź `main`, folder **`/docs`**.
Strona będzie pod adresem `https://jbaca77.github.io/klan-lik/`.

## Co zostało poprawione względem starej wersji

- jeden wspólny szablon i nowe menu z rozwijanymi działami (komputer i telefon),
- 310 starych linków `.php` prowadzi teraz do właściwych dokumentów w Archiwum Cyfrowym
  (`archiwum/archiwum.html?doc=SYGNATURA`), poprawione literówki w ścieżkach,
- działająca wyszukiwarka (strony i 279 dokumentów archiwum),
- zdjęcia zmniejszone z ok. 690 MB do ok. 345 MB, wczytywane dopiero przy przewijaniu,
- czcionki, Leaflet i pdf.js wczytywane z tej strony zamiast z Google/unpkg/cdnjs,
- załatana luka XSS w `archiwum/viewer.html`,
- poprawiona nota RODO.

## Publikacja na serwerze lik.info.pl

Nowa strona jest statyczna (HTML, CSS, JS) — nie potrzebuje PHP ani bazy danych.

1. Zbuduj stronę: `python3 zbuduj.py`.
2. Skopiuj **całą zawartość folderu `docs/`** do głównego katalogu strony na serwerze
   (razem z ukrytym plikiem `.htaccess`), zastępując stare pliki `.php`, `.txt`, `style.css` itd.
3. Na serwerze zostaw `pdfy/drzewo_15_pok_Krainskich.pdf` (181 MB) — nie mieści się w repozytorium
   (GitHub przyjmuje pliki do 100 MB), a strona drzewa Kraińskich odwołuje się do niego pod adresem
   `https://lik.info.pl/pdfy/drzewo_15_pok_Krainskich.pdf`.
4. `.htaccess` (dla serwera Apache) ustawia `index.html` jako stronę startową i przekierowuje
   wszystkie 376 starych adresów `.php` na odpowiednie nowe podstrony (dokumenty archiwum na
   `archiwum/archiwum.html?doc=…`), a stare adresy plików (`/zdjecia/…`, `/pdfy/…`, `/mapy/…`) — na nowe miejsca.
   Lista przekierowań jest w `zrodla/pliki/.htaccess`.

Strona działa z dowolnego katalogu (wszystkie ścieżki są względne), więc ta sama zawartość `docs/`
działa i na GitHub Pages, i na serwerze.

## Zawartość przeniesiona ze starej strony

- zdjęcia (`docs/img/zdjecia/`), PDF-y (`docs/img/pdfy/`), ikony map (`docs/img/mapy/`),
  mapa Polanki (`docs/polanka-mapy/`, strona `slownik-geo/polanka.html`),
- 62 nagrania ks. Tadeusza Fedorowicza (`docs/audio/tadfedor/`, MP3 mono 40 kb/s),
- mapy z punktami ze starych map Google (zjazdy, Markowce, Horyhlady, Ubinie, Miejsce Piastowe,
  Konstanty Ładomirski) — skrypt `assets/js/mapa-punkty.js`.

Strona `slownik-biogr/naukiTF.html` pokazuje te same nagrania co stara strona; 17 nagrań,
które na starej stronie były ukryte, jest na serwerze w `audio/tadfedor/`, ale nie ma ich na liście.
