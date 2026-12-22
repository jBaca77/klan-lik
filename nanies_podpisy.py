#!/usr/bin/env python3
"""
Przenosi podpisy osób zebrane na stronie narzedzia/podpisy.html na strony zjazdów.

  python3 nanies_podpisy.py            – wszystkie zjazdy z nowymi podpisami, prosto z serwera
                                      (jego adres w podpisy-ustawienia.json)
  python3 nanies_podpisy.py 19         – tylko XIX Zjazd
  python3 nanies_podpisy.py --plik podpisy-wszystkie.json  – z pliku pobranego z serwera (podpisy-serwer.php?pobierz=1)
                                                             albo przyciskiem „Pobierz plik z podpisami”

Zapisuje docs/img/zjazdy/…/osoby.json, włącza podpisy na stronie zjazdu i buduje stronę od nowa.
"""
import json, os, re, sys, urllib.request
import zbuduj

DANE = os.path.join(zbuduj.STARE_PLIKI, 'narzedzia', 'podpisy-dane.json')
USTAWIENIA = os.path.join(zbuduj.STARE_PLIKI, 'narzedzia', 'podpisy-ustawienia.json')
PASEK = ('<div class="zd-osoba" aria-live="polite"><span>Wskazany uczestnik:</span><b id="zdOsoba">kliknij osobę na zdjęciu</b>'
         '<label class="zd-szukaj"><span class="zd-ukryte">Znajdź osobę na zdjęciu</span><input type="search" id="zdSzukaj" '
         'list="zdOsobyLista" placeholder="Znajdź osobę…" autocomplete="off"></label><datalist id="zdOsobyLista"></datalist></div>')

def srodek(s):
    """Punkt twarzy — tak samo liczy go podpisy.html."""
    if 'c' in s:
        return s['c'][1], -s['c'][0]
    xs = [pt[1] for poly in s['p'] for pt in poly[0]]
    ys = [-pt[0] for poly in s['p'] for pt in poly[0]]
    return (min(xs) + max(xs)) / 2, min(ys) + (max(ys) - min(ys)) * 0.18

def naloz(osoby, zmiany):
    """Nakłada zmiany z arkusza na dotychczasowe podpisy."""
    wynik = {}
    for i, s in enumerate(osoby):
        s = dict(s); s.setdefault('id', f'b{i}'); wynik[s['id']] = s
    usuniete = {}
    for z in sorted(zmiany, key=lambda z: z['czas']):
        if z['akcja'] == 'usun':
            if z['id'] in wynik:
                usuniete[z['id']] = wynik.pop(z['id'])
            continue
        s = wynik.get(z['id']) or usuniete.pop(z['id'], None) or {'id': z['id']}
        s['n'] = z['nazwa'] or s.get('n', '')
        x, y = srodek(s) if 'c' in s or 'p' in s else (-99, -99)
        if abs(x - z['x']) > 1 or abs(y - z['y']) > 1:  # nowa albo przesunięta osoba: kółko zamiast obrysu
            s.pop('p', None)
            s['c'] = [-z['y'], z['x']]; s['r'] = z['r'] or 26
        if z.get('galaz'):
            for k in ('drzewo', 'kto', 'drzewoNazwa'):
                s.pop(k, None)
            s['galaz'] = z['galaz']
            if z.get('drzewo'):
                s.update(drzewo=int(z['drzewo']), kto=z['kto'], drzewoNazwa=z['drzewoNazwa'])
        wynik[z['id']] = s
    return list(wynik.values())

def sciezka_osob(z):
    return os.path.join(zbuduj.WYJSCIE, os.path.dirname(z['src'])[3:], 'osoby.json')

def wlacz_na_stronie(z):
    p = os.path.join(zbuduj.STRONY, 'zjazdy', f'zjazd{z["nr"]}.html')
    t = zbuduj.czytaj(p)
    if 'data-osoby=' in t:
        return
    adres = '{{ROOT}}' + os.path.dirname(z['src'])[3:] + '/osoby.json'
    t, a = re.subn(r'(<div class="zd-zoom"[^>]*?data-h="\d+")', lambda m: f'{m[1]} data-osoby="{adres}"', t, count=1)
    t, b = re.subn(r'(<figure class="zd-grupa">.*?</div>)(\s*<figcaption>)', lambda m: m[1] + PASEK + m[2], t, count=1, flags=re.S)
    if not (a and b):
        sys.exit(f'Nie rozpoznaję zdjęcia grupowego w {p}')
    zbuduj.zapisz(p, t)

def main():
    arg = sys.argv[1:]
    dane = json.loads(zbuduj.czytaj(DANE))
    plik = json.loads(zbuduj.czytaj(arg[1])) if len(arg) == 2 and arg[0] == '--plik' else None
    if isinstance(plik, list):  # plik z serwera: lista zmian
        wszystkie, plik = plik, None
    elif not plik:
        if len(arg) > 1 or (arg and not arg[0].isdigit()):
            sys.exit(__doc__)
        adres = json.loads(zbuduj.czytaj(USTAWIENIA)).get('adres')
        if not adres:
            sys.exit('Zapis w chmurze nie jest włączony: brak adresu w zrodla/pliki/narzedzia/podpisy-ustawienia.json')
        with urllib.request.urlopen(adres + (f'?zjazd={arg[0]}' if arg else ''), timeout=60) as r:
            wszystkie = json.loads(r.read().decode('utf-8'))
    ile = 0
    for z in dane['zjazdy']:
        cel = sciezka_osob(z)
        if plik:
            if plik['nr'] != z['nr']:
                continue
            osoby, od = plik['osoby'], plik.get('od')
        else:
            zmiany = [w for w in wszystkie if str(w['zjazd']) == str(z['nr']) and w['czas'] > z.get('od', '')]
            if not zmiany:
                continue
            osoby = naloz(json.loads(zbuduj.czytaj(cel))['osoby'] if z['osoby'] else [], zmiany)
            od = max(w['czas'] for w in zmiany)
        zbuduj.zapisz(cel, json.dumps({'w': z['w'], 'h': z['h'], 'osoby': osoby}, ensure_ascii=False, separators=(',', ':')))
        z['osoby'] = os.path.dirname(z['src']) + '/osoby.json'
        if od:
            z['od'] = od
        wlacz_na_stronie(z)
        print(f'{z["n"]} Zjazd: {len(osoby)} podpisanych osób')
        ile += 1
    if not ile:
        print('Nie ma nowych podpisów.')
        return
    zbuduj.zapisz(DANE, json.dumps(dane, ensure_ascii=False, separators=(',', ':')))
    zbuduj.main()

if __name__ == '__main__':
    main()
