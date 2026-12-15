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

## Do uzupełnienia

Tych plików nie było w starym repozytorium (prawdopodobnie zostały na starym serwerze):

- `slownik-biogr/` — zdjęcia i nagrania z biografii ks. Tadeusza Fedorowicza (m.in. 62 nagrania
  w `audio/tf/`), zdjęcia do biografii Władysława i Jadwigi Kraińskich, zdjęcia i PDF-y w monografiach
  (`zdjecia/…`, `pdfy/…`),
- `genealogia/pdfy/drzewo_15_pok_Krainskich.pdf`,
- `img/zjazdy/zjazdxxi/podpis.png`.

Kilka stron używa jeszcze zastępczych obrazków z `via.placeholder.com` (serwis już nie działa) —
do podmiany na prawdziwe zdjęcia.
