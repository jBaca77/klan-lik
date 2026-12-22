#!/usr/bin/env python3
"""
Podmienia zdjęcie grupowe zjazdu na wersję w wysokiej rozdzielczości. Pinezki z podpisami zostają na swoich miejscach.

  python3 podmien_zdjecie.py 19 "zjazd 2015.jpg"            – najwyżej 6000 px szerokości (dobre też na telefony)
  python3 podmien_zdjecie.py 19 "zjazd 2015.jpg" --pelne    – bez zmniejszania

Małe zdjęcie zostaje jako szybki podgląd, duże wczytuje się w oknie z przybliżaniem i na stronie podpisy.html.
Nowe zdjęcie musi mieć ten sam kadr co obecne. Wymaga biblioteki Pillow:  python3 -m pip install pillow
"""
import hashlib, json, os, re, sys
import zbuduj
from nanies_podpisy import DANE
try:
    from PIL import Image, ImageOps
except ImportError:
    sys.exit('Brakuje biblioteki Pillow. Zainstaluj: python3 -m pip install pillow')
Image.MAX_IMAGE_PIXELS = None

def main():
    arg = [a for a in sys.argv[1:] if a != '--pelne']
    if len(arg) != 2 or not arg[0].isdigit():
        sys.exit(__doc__)
    dane = json.loads(zbuduj.czytaj(DANE))
    z = next((z for z in dane['zjazdy'] if z['nr'] == int(arg[0])), None)
    if not z:
        sys.exit(f'Nie ma zdjęcia grupowego dla zjazdu nr {arg[0]}')
    im = ImageOps.exif_transpose(Image.open(arg[1]))
    # położenie pinezek liczy się w układzie z['w'] × z['h'], niezależnie od rozdzielczości pliku — liczą się tylko proporcje
    if abs(im.width / im.height / (z['w'] / z['h']) - 1) > 0.01:
        sys.exit(f'Inny kadr: nowe zdjęcie ma {im.width}×{im.height}, a obecne proporcje {z["w"]}×{z["h"]}.\n'
                 f'Przytnij je tak jak obecne (przy tej szerokości wysokość ok. {round(im.width * z["h"] / z["w"])} px), inaczej pinezki się przesuną.')
    if im.width <= z['w']:
        print(f'Uwaga: nowe zdjęcie ({im.width} px) nie jest szersze niż {z["w"]} px — poprawa może być niewidoczna.')
    if '--pelne' not in sys.argv:
        im.thumbnail((6000, 6000), Image.LANCZOS)
    kat = os.path.dirname(z['src'])[3:]
    cel = os.path.join(zbuduj.WYJSCIE, kat, 'grupowe_duze.jpg')
    im.convert('RGB').save(cel, quality=88, progressive=True, icc_profile=im.info.get('icc_profile'))
    with open(cel, 'rb') as f:
        plik = f'{kat}/grupowe_duze.jpg?v={hashlib.md5(f.read()).hexdigest()[:8]}'

    p = os.path.join(zbuduj.STRONY, 'zjazdy', f'zjazd{z["nr"]}.html')
    t, ile = re.subn(r'(<div class="zd-zoom" data-src=")[^"]*', lambda m: m[1] + '{{ROOT}}' + plik, zbuduj.czytaj(p), count=1)
    if not ile:
        sys.exit(f'Nie rozpoznaję zdjęcia grupowego w {p}')
    zbuduj.zapisz(p, t)
    z['src'] = '../' + plik
    zbuduj.zapisz(DANE, json.dumps(dane, ensure_ascii=False, separators=(',', ':')))
    print(f'{z["n"]} Zjazd: {im.width}×{im.height} px, {os.path.getsize(cel) / 1e6:.1f} MB')
    zbuduj.main()

if __name__ == '__main__':
    main()
