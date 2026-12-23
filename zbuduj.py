#!/usr/bin/env python3
"""
Generator strony Klanu Ładomirskich i Kraińskich.

Składa gotowe strony w folderze docs/ z:
  zrodla/strony/   – treść każdej podstrony (ten sam układ folderów co na stronie)
  zrodla/szablon/  – wspólny wygląd: nagłówek, menu, stopka
  zrodla/menu.json – menu (działy i podstrony)
  zrodla/zjazd.json – najbliższy zjazd (licznik na stronie głównej)

Uruchomienie:  python3 zbuduj.py
Wymaga tylko Pythona 3 (bez dodatkowych bibliotek).
"""
import urllib.parse
import html, json, os, re, shutil, datetime

KATALOG = os.path.dirname(os.path.abspath(__file__))
ZRODLA = os.path.join(KATALOG, 'zrodla')
STRONY = os.path.join(ZRODLA, 'strony')
WYJSCIE = os.path.join(KATALOG, 'docs')
STARE_PLIKI = os.path.join(ZRODLA, 'pliki')  # pliki kopiowane 1:1 (np. dane archiwum, przeglądarka dokumentów)

def czytaj(p):
    with open(p, encoding='utf-8') as f:
        return f.read()

def zapisz(p, t):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'w', encoding='utf-8') as f:
        f.write(t)

MENU = json.loads(czytaj(os.path.join(ZRODLA, 'menu.json')))
ZJAZD = json.loads(czytaj(os.path.join(ZRODLA, 'zjazd.json')))
PNG_NA_JPG = json.loads(czytaj(os.path.join(ZRODLA, 'png_na_jpg.json'))) if os.path.exists(os.path.join(ZRODLA, 'png_na_jpg.json')) else {}
SZABLON = czytaj(os.path.join(ZRODLA, 'szablon', 'strona.html'))
NAGLOWEK = czytaj(os.path.join(ZRODLA, 'szablon', 'naglowek.html'))
ROK = str(datetime.date.today().year)

import hashlib
def wersja(rel):
    p = os.path.join(WYJSCIE, rel)
    return hashlib.md5(open(p, 'rb').read()).hexdigest()[:8] if os.path.exists(p) else '1'

def wczytaj_strone(p):
    t = czytaj(p)
    m = re.match(r'\s*<!--strona\s*(\{.*?\})\s*-->\s*', t, re.S)
    dane = json.loads(m.group(1)) if m else {}
    return dane, t[m.end():] if m else t

def root_dla(rel):
    glebokosc = rel.count('/')
    return '../' * glebokosc

def dzial_strony(rel):
    folder = rel.split('/')[0] if '/' in rel else ''
    for d in MENU['dzialy']:
        if folder and folder in d.get('foldery', []):
            return d
        if rel in d.get('strony', []):
            return d
        for l in d['linki']:
            if l.get('url') == rel or any(c.get('url') == rel for c in l.get('dzieci', [])):
                return d
    return None

def zbuduj_menu(rel, root):
    e = html.escape
    wiersze = []
    for l in MENU['na_gorze']:
        cur = ' aria-current="page"' if l['url'] == rel else ''
        wiersze.append(f'    <a href="{root}{l["url"]}"{cur}>{e(l["nazwa"])}</a>')
    aktualny = dzial_strony(rel)
    for i, d in enumerate(MENU['dzialy']):
        on = d is aktualny
        pozycje = []
        for l in d['linki']:
            if 'podtytul' in l:
                pozycje.append(f'<li><span class="dzial__podtytul">{e(l["podtytul"])}</span></li>')
                continue
            if l.get('url'):
                cur = ' aria-current="page"' if l['url'] == rel else ''
                glowna = f'<a class="poz" href="{root}{l["url"]}"{cur}>{e(l["nazwa"])}</a>'
            else:
                glowna = f'<span class="poz poz--grupa">{e(l["nazwa"])}</span>'
            dzieci = ''
            if l.get('dzieci'):
                el = []
                for c in l['dzieci']:
                    cur = ' aria-current="page"' if c['url'] == rel else ''
                    el.append(f'<li><a href="{root}{c["url"]}"{cur}>{e(c["nazwa"])}</a></li>')
                dzieci = '<ul class="podpoz">' + ''.join(el) + '</ul>'
            pozycje.append(f'<li>{glowna}{dzieci}</li>')
        wiersze.append(
            f'    <div class="dzial{" on" if on else ""}">'
            f'<button type="button" class="dzial__btn" aria-expanded="{"true" if on else "false"}" aria-controls="dzial{i}">{e(d["nazwa"])}<span class="pm" aria-hidden="true"><i></i><i></i></span></button>'
            f'<div class="dzial__lista" id="dzial{i}"><div><ul>{"".join(pozycje)}</ul></div></div></div>')
    for l in MENU['na_dole']:
        cur = ' aria-current="page"' if l['url'] == rel else ''
        wiersze.append(f'    <a href="{root}{l["url"]}"{cur}>{e(l["nazwa"])}</a>')
    return '\n'.join(wiersze)

def zbuduj_okruszki(rel, root, tytul, dane):
    e = html.escape
    czesci = [f'<li><a href="{root}index.html">Strona główna</a></li>']
    d = dzial_strony(rel)
    nazwa_dzialu = dane.get('dzial') or (d['nazwa'] if d else None)
    if nazwa_dzialu:
        pierwszy = d['linki'][0]['url'] if d else None
        if pierwszy and pierwszy != rel:
            czesci.append(f'<li><a href="{root}{pierwszy}">{e(nazwa_dzialu)}</a></li>')
        elif not d or pierwszy != rel:
            czesci.append(f'<li>{e(nazwa_dzialu)}</li>')
    czesci.append(f'<li aria-current="page">{e(tytul)}</li>')
    return '<nav class="okruszki" aria-label="Okruszki"><ol>' + ''.join(czesci) + '</ol></nav>'

def popraw_png(t):
    for stary, nowy in PNG_NA_JPG.items():
        t = t.replace('img/' + stary, 'img/' + nowy)
        t = t.replace('img/' + stary.replace(' ', '%20'), 'img/' + nowy.replace(' ', '%20'))
    for a, b in (('https://unpkg.com/leaflet@1.9.4/dist/', '{{ROOT}}assets/vendor/leaflet/'),
                 ('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/', '{{ROOT}}assets/vendor/pdfjs/')):
        t = t.replace(a, b)
    return t

def zbuduj_hero(dane):
    h = dane.get('hero')
    if not h:
        return ''
    e = html.escape
    czesci = ['<div class="hero-pod">']
    if h.get('znak'):
        czesci.append(f'<span class="hero__znak">{e(h["znak"])}</span>')
    czesci.append(f'<h1>{h["tytul_html"]}</h1>')
    if h.get('podtytul'):
        autor = f' <span class="hero-pod__autor">— {e(h["autor"])}</span>' if h.get('autor') else ''
        czesci.append(f'<p class="hero-pod__cytat">{e(h["podtytul"])}{autor}</p>')
    czesci.append('</div>')
    return ''.join(czesci)

def tekst_do_indeksu(t):
    t = re.sub(r'<(script|style)\b.*?</\1>', ' ', t, flags=re.S | re.I)
    t = re.sub(r'<[^>]+>', ' ', t)
    t = html.unescape(t)
    return re.sub(r'\s+', ' ', t).strip()

# ---- Optymalizacja zdjęć w gotowych stronach ----
# - duże zdjęcia (> 250 KB i > 1000 px) dostają lżejszą kopię w img/_min/ (pełne zdjęcie zostaje w data-pelne i w odnośniku),
# - tła w style="...url(...)" > 150 KB dostają małą kopię (400 px),
# - każde zdjęcie dostaje width/height (brak "skakania" strony podczas ładowania),
# - odnośnik, którego jedyną treścią jest zdjęcie bez opisu, dostaje opis dla czytników ekranu.
try:
    from PIL import Image
except ImportError:  # bez biblioteki Pillow strona buduje się jak dawniej
    Image = None
_WYMIARY = {}

def _plik_z_adresu(rel, adres):
    if re.match(r'^(https?:|data:|//|#|mailto:)', adres):
        return None
    sciezka = os.path.normpath(os.path.join(WYJSCIE, os.path.dirname(rel), urllib.parse.unquote(adres.split('?')[0])))
    return sciezka if os.path.isfile(sciezka) and sciezka.startswith(os.path.abspath(WYJSCIE)) else None

def _miniatura(sciezka, bok):
    """Zwraca ścieżkę lżejszej kopii (tworzy ją, gdy trzeba) albo None."""
    if Image is None or not sciezka.lower().endswith(('.jpg', '.jpeg', '.png')):
        return None
    pod = os.path.relpath(sciezka, os.path.join(WYJSCIE, 'img'))
    if pod.startswith('..') or pod.startswith('_min'):
        return None
    try:
        with Image.open(sciezka) as im:
            if max(im.size) <= bok:
                return None
            przezr = False
            if im.mode in ('RGBA', 'LA', 'P') and sciezka.lower().endswith('.png'):
                kanal = im.convert('RGBA').getchannel('A')
                przezr = kanal.getextrema()[0] < 250
            cel = os.path.join(WYJSCIE, 'img', '_min', str(bok), os.path.splitext(pod)[0] + ('.png' if przezr else '.jpg'))
            if os.path.exists(cel) and os.path.getmtime(cel) >= os.path.getmtime(sciezka):
                return cel
            os.makedirs(os.path.dirname(cel), exist_ok=True)
            im = im.copy()
            im.thumbnail((bok, bok), Image.LANCZOS)
            if przezr:
                im.save(cel, optimize=True)
            else:
                im.convert('RGB').save(cel, quality=72, optimize=True, progressive=True)
            if os.path.getsize(cel) > 0.6 * os.path.getsize(sciezka):  # kopia nie daje dużej oszczędności
                os.remove(cel)
                return None
            return cel
    except Exception:
        return None

def _wymiary(sciezka):
    if sciezka not in _WYMIARY:
        try:
            with Image.open(sciezka) as im:
                _WYMIARY[sciezka] = im.size
        except Exception:
            _WYMIARY[sciezka] = None
    return _WYMIARY[sciezka]

def _adres(rel, sciezka):
    return urllib.parse.quote(os.path.relpath(sciezka, os.path.join(WYJSCIE, os.path.dirname(rel))).replace(os.sep, '/'))

def optymalizuj_zdjecia(strona, rel):
    if Image is None:
        return strona
    def img(m):
        tag = m.group(0)
        src = re.search(r'\ssrc="([^"]+)"', tag)
        if not src:
            return tag
        sciezka = _plik_z_adresu(rel, html.unescape(src.group(1)))
        if not sciezka:
            return tag
        if 'data-pelne=' not in tag and os.path.getsize(sciezka) > 250_000:
            mini = _miniatura(sciezka, 1000)
            if mini:
                tag = tag.replace(src.group(0), f' src="{_adres(rel, mini)}" data-pelne="{src.group(1)}"', 1)
                sciezka = mini
        if not re.search(r'\s(width|height)=', tag):
            wym = _wymiary(sciezka)
            if wym:
                tag = re.sub(r'^<img', f'<img width="{wym[0]}" height="{wym[1]}"', tag)
        return tag
    strona = re.sub(r'<img\b[^>]*>', img, strona)
    def tlo(m):
        adres = m.group(2)
        sciezka = _plik_z_adresu(rel, html.unescape(adres))
        if sciezka and os.path.getsize(sciezka) > 150_000:
            mini = _miniatura(sciezka, 400)
            if mini:
                return f'url({m.group(1)}{_adres(rel, mini)}{m.group(1)})'
        return m.group(0)
    strona = re.sub(r"url\((['\"]?)([^'\")]+\.(?:jpe?g|png))\1\)", tlo, strona)
    strona = re.sub(r'<a\b(?![^>]*aria-label)([^>]*)>(\s*<img\b[^>]*\balt=""[^>]*>\s*)</a>',
                    r'<a\1 aria-label="Otwórz zdjęcie w pełnym rozmiarze">\2</a>', strona)
    return strona

ADRES_STRONY = 'https://lik.info.pl/'  # adres docelowej strony (mapa strony dla wyszukiwarek)

def main():
    indeks = []
    mapa_strony = []
    zbudowane = 0
    for d, _, pliki in os.walk(STRONY):
        for f in sorted(pliki):
            if not f.endswith('.html'):
                continue
            sciezka = os.path.join(d, f)
            rel = os.path.relpath(sciezka, STRONY).replace(os.sep, '/')
            dane, tresc = wczytaj_strone(sciezka)
            root = root_dla(rel)
            uklad = dane.get('uklad', 'legacy')
            tytul = dane.get('tytul') or rel
            if dane.get('hero') and len(tytul) > 70:
                tytul = re.sub('<[^>]+>', '', dane['hero']['tytul_html'])
            # skrypty strony (w treści na końcu) zostają tam, gdzie są
            tresc = popraw_png(tresc).replace('{{ROOT}}', root)
            for k, v in ZJAZD.items():
                tresc = tresc.replace('{{ZJAZD_' + k.upper() + '}}', html.escape(str(v)))
            # rozdziel skrypty od reszty treści, by trafiły na koniec strony
            skrypty = ''.join(re.findall(r'<script\b.*?</script>', tresc, flags=re.S | re.I))
            tresc_bez = re.sub(r'<script\b.*?</script>', '', tresc, flags=re.S | re.I)
            for s in dane.get('skrypty', []):
                skrypty += f'\n<script src="{root}{s}?v={wersja(s)}"></script>'
            head = '\n'.join(h.replace('{{ROOT}}', root) for h in dane.get('head', []))
            if uklad == 'glowna':
                naglowek = ''
                klasa_main = ''
                tytul_pelny = tytul
            else:
                naglowek = NAGLOWEK.replace('{{HERO}}', zbuduj_hero(dane)).replace('{{OKRUSZKI}}', zbuduj_okruszki(rel, root, tytul.split(':')[0] if len(tytul) > 60 else tytul, dane))
                klasa_main = 'legacy' if uklad == 'legacy' else ''
                tytul_pelny = f'{tytul} | Klan Ładomirskich i Kraińskich'
            strona = (SZABLON
                .replace('{{NAGLOWEK}}', naglowek)
                .replace('{{MENU}}', zbuduj_menu(rel, root))
                .replace('{{HEAD}}', head)
                .replace('{{KLASA_BODY}}', 'strona-' + uklad)
                .replace('{{KLASA_MAIN}}', klasa_main)
                .replace('{{TYTUL_PELNY}}', html.escape(tytul_pelny))
                .replace('{{OPIS}}', html.escape(dane.get('opis') or f'{tytul} — archiwum rodzinne Klanu Ładomirskich i Kraińskich.'))
                .replace('{{ROK}}', ROK)
                .replace('assets/css/styl.css"', 'assets/css/styl.css?v=' + wersja('assets/css/styl.css') + '"')
                .replace('assets/js/strona.js"', 'assets/js/strona.js?v=' + wersja('assets/js/strona.js') + '"')
                .replace('{{SKRYPTY}}', skrypty)
                .replace('{{ROOT}}', root)
                .replace('{{TRESC}}', tresc_bez)
                .replace('{{TAG}}', 'div' if re.search(r'<main\b', tresc_bez) else 'main'))
            strona = optymalizuj_zdjecia(strona, rel)
            if dane.get('baza_dynamiczna'):
                # strona błędu 404 może się otworzyć pod dowolnym adresem: adresy liczymy od głównego folderu strony
                baza = "<script>document.write('<base href=\"'+(/\\.github\\.io$/.test(location.hostname)?'/'+location.pathname.split('/')[1]+'/':'/')+'\">');</script>"
                strona = strona.replace('<meta charset="UTF-8">', '<meta charset="UTF-8">\n' + baza, 1)
            zapisz(os.path.join(WYJSCIE, rel), strona)
            zbudowane += 1
            if not dane.get('bez_indeksu') and not any('noindex' in h for h in dane.get('head', [])):
                mapa_strony.append('' if rel == 'index.html' else rel)
            if rel != 'szukaj.html' and not dane.get('bez_indeksu'):
                d_ = dzial_strony(rel)
                indeks.append({'tytul': tytul.split(' | ')[0], 'url': rel, 'dzial': dane.get('dzial') or (d_['nazwa'] if d_ else ('Strona główna' if rel == 'index.html' else 'Strona')), 'tekst': tekst_do_indeksu(tresc_bez)[:6000]})
    # pliki kopiowane bez zmian (z poprawką nazw PNG -> JPG)
    if os.path.isdir(STARE_PLIKI):
        for d, _, pliki in os.walk(STARE_PLIKI):
            for f in pliki:
                src = os.path.join(d, f)
                rel = os.path.relpath(src, STARE_PLIKI)
                dst = os.path.join(WYJSCIE, rel)
                if f.endswith(('.json', '.js', '.html')):
                    zapisz(dst, popraw_png(czytaj(src)).replace('{{ROOT}}', root_dla(rel.replace(os.sep, '/'))))
                else:
                    os.makedirs(os.path.dirname(dst), exist_ok=True); shutil.copy2(src, dst)
    # lżejsze kopie skanów archiwum (podgląd na stronie); pełny skan zostaje do powiększenia
    dane_arch = os.path.join(WYJSCIE, 'archiwum', 'dane_archiwum.json')
    if Image is not None and os.path.exists(dane_arch):
        da = json.loads(czytaj(dane_arch))
        for v in da.values():
            mini = []
            for adres in v.get('images', []):
                sc = _plik_z_adresu('archiwum/archiwum.html', adres)
                m = _miniatura(sc, 1000) if sc and os.path.getsize(sc) > 250_000 else None
                mini.append(_adres('archiwum/archiwum.html', m) if m else adres)
            if mini != v.get('images', []):
                v['mini'] = mini
        zapisz(dane_arch, json.dumps(da, ensure_ascii=False))
    # dokumenty archiwum w wyszukiwarce
    dane_arch = os.path.join(WYJSCIE, 'archiwum', 'dane_archiwum.json')
    if os.path.exists(dane_arch):
        for k, v in json.loads(czytaj(dane_arch)).items():
            indeks.append({'tytul': v.get('title', k), 'url': 'archiwum/archiwum.html?doc=' + k, 'dzial': 'Archiwum dokumentów', 'tekst': re.sub(r'\s+', ' ', v.get('text', ''))[:2000]})
    # osoby z drzewa klanowego w wyszukiwarce
    dane_drzewa = os.path.join(WYJSCIE, 'genealogia', 'drzewo-dane.json')
    if os.path.exists(dane_drzewa):
        for o in json.loads(czytaj(dane_drzewa))['osoby']:
            tekst = re.sub(r'</?b>', '', o[5]).split('|')
            indeks.append({'tytul': re.sub(r'\s*\*.*$', '', tekst[0]).strip() or tekst[0], 'url': 'genealogia/drzewo-klanowe.html?osoba=' + str(o[0]), 'dzial': 'Drzewo klanowe', 'tekst': ' · '.join(tekst)})
    # osoby z drzew Ładomirskich i Kraińskich w wyszukiwarce
    for plik, strona, dzial in (('drzewo-ladomirskich-dane.json', 'drzewo-ladomirskich.html', 'Drzewo Ładomirskich'),
                                ('drzewo-krainskich-dane.json', 'drzewo-krainskich.html', 'Drzewo Kraińskich')):
        dane_lad = os.path.join(WYJSCIE, 'genealogia', plik)
        if not os.path.exists(dane_lad):
            continue
        for o in json.loads(czytaj(dane_lad))['osoby']:
            if o.get('pusta'):
                continue
            linie = [o['imie']] + [l['t'] for l in o['opis']]
            if o.get('malz'):
                linie += [o['malz']['imie']] + [l['t'] for l in o['malz']['opis']]
            linie = [re.sub(r'</?b>', '', x) for x in linie]
            indeks.append({'tytul': linie[0], 'url': 'genealogia/' + strona + '?osoba=' + str(o['id']), 'dzial': dzial, 'tekst': ' · '.join(linie)})
    # osoby z wywodów przodków
    dane_wyw = os.path.join(WYJSCIE, 'genealogia', 'wywody-dane.json')
    if os.path.exists(dane_wyw):
        for t in json.loads(czytaj(dane_wyw)):
            for o in t['rodzice'] + t['dziadkowie'] + t['pradziadkowie']:
                im = re.sub(r'</?b>', '', o['imie'])
                opis = re.sub(r'\[d:\w+\]|</?b>', '', ' · '.join(x for x in (o['tytul'], o['daty']) if x))
                indeks.append({'tytul': im, 'url': 'genealogia/wywody-przodkow.html#' + t['id'], 'dzial': 'Wywody przodków · ' + t['etykieta'].replace(' | ', ' i '), 'tekst': re.sub(r'\s+', ' ', opis)})
    zapisz(os.path.join(WYJSCIE, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(f'  <url><loc>{ADRES_STRONY}{html.escape(u)}</loc></url>\n' for u in sorted(mapa_strony)) + '</urlset>\n')
    zapisz(os.path.join(WYJSCIE, 'szukaj-indeks.json'), json.dumps(indeks, ensure_ascii=False, separators=(',', ':')))
    zapisz(os.path.join(WYJSCIE, '.nojekyll'), '')
    print(f'Zbudowano {zbudowane} stron, {len(indeks)} pozycji w wyszukiwarce.')

if __name__ == '__main__':
    main()
