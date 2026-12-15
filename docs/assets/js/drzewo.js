/* Interaktywne drzewo klanowe: przybliżanie, przesuwanie, wyszukiwanie, zwijanie gałęzi.
   Dane: genealogia/drzewo-dane.json (osoby: [id, rodzic, linia, małżeństwo, pokolenie, opis]) */
(function () {
  var kontener = document.getElementById('drzewo');
  if (!kontener) return;
  var scena = document.getElementById('drzewoScena');
  var svg = document.getElementById('drzewoLinie');
  var wezlyBox = document.getElementById('drzewoWezly');
  var pole = document.getElementById('drzewoSzukaj');
  var podpowiedzi = document.getElementById('drzewoPodpowiedzi');
  var karta = document.getElementById('drzewoKarta');
  var skalaInfo = document.getElementById('drzewoSkala');

  var SZER = 250, WYS = 56, ODST_X = 56, ODST_Y = 8;
  var osoby = [], wgId = {}, linie = {}, korzenie = [];
  var skala = 1, tx = 0, ty = 0, szerokosc = 0, wysokosc = 0;

  function norm(s) { return (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l'); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function bezpieczne(s) { return esc(s).replace(/&lt;(\/?)b&gt;/g, '<$1b>'); } // tylko <b> z danych

  function rozbierz(tekst) {
    var czesci = tekst.split('|');
    var pierwsza = czesci.shift();
    var m = pierwsza.match(/^(.*?)\s*(\*.*)$/);
    var imie = m ? m[1] : pierwsza, daty = m ? m[2] : '';
    // s. Olga ... |(Franciszkanka) *1908†2000
    if (!daty && czesci.length && /^\(.*\)\s*\*/.test(czesci[0])) { var d = czesci.shift().match(/^(\(.*?\))\s*(\*.*)$/); imie += ' ' + d[1]; daty = d[2]; }
    daty = daty.replace(/^\*\s*/, '').replace('†', ' – †');
    return { imie: imie.trim(), daty: daty.trim(), malzonkowie: czesci.map(function (c) { return c.trim(); }).filter(Boolean) };
  }

  fetch(kontener.getAttribute('data-dane')).then(function (r) { return r.json(); }).then(function (d) {
    linie = d.linie;
    d.osoby.forEach(function (o) {
      var r = rozbierz(o[5]);
      var os = { id: o[0], rodzic: o[1], linia: o[2], malz: o[3], pok: o[4], tekst: o[5], imie: r.imie, daty: r.daty, malzonkowie: r.malzonkowie, dzieci: [], zwiniete: false };
      os.szukaj = norm(o[5].replace(/<\/?b>/g, ''));
      osoby.push(os); wgId[os.id] = os;
    });
    osoby.forEach(function (o) { if (o.rodzic >= 0) wgId[o.rodzic].dzieci.push(o); else korzenie.push(o); });
    var l = kontener.querySelector('.drzewo__ladowanie'); if (l) l.remove();
    budujWezly(); uklad(); legenda();
    dopasujSzerokosc();
    var cel = new URLSearchParams(location.search).get('osoba');
    if (cel && wgId[cel]) pokazOsobe(wgId[cel]);
  }).catch(function () { kontener.querySelector('.drzewo__ladowanie').textContent = 'Nie udało się wczytać drzewa.'; });

  // ---------- węzły ----------
  function budujWezly() {
    osoby.forEach(function (o) {
      var el = document.createElement('div');
      el.className = 'wezel';
      el.style.setProperty('--kolor', (linie[o.linia] || {}).kolor || '#9b8f7c');
      el.setAttribute('role', 'button'); el.tabIndex = 0;
      el.setAttribute('aria-label', o.imie + ' ' + o.daty);
      var malz = o.malzonkowie.length ? '<span class="wezel__malz">' + bezpieczne(o.malzonkowie[0]) + (o.malzonkowie.length > 1 ? ' <i>+' + (o.malzonkowie.length - 1) + '</i>' : '') + '</span>' : '';
      el.innerHTML = '<span class="wezel__imie">' + bezpieczne(o.imie) + '</span><span class="wezel__daty">' + esc(o.daty) + '</span>' + malz;
      if (o.dzieci.length) {
        var t = document.createElement('button');
        t.type = 'button'; t.className = 'wezel__zwin';
        t.setAttribute('aria-label', 'Zwiń lub rozwiń potomków: ' + o.imie);
        t.textContent = '−';
        t.addEventListener('click', function (e) { e.stopPropagation(); o.zwiniete = !o.zwiniete; t.textContent = o.zwiniete ? '+' + liczPotomkow(o) : '−'; el.classList.toggle('zwiniety', o.zwiniete); uklad(); });
        el.appendChild(t);
      }
      el.addEventListener('click', function (e) { if (przesunieto || skala < 0.16) return; e.stopPropagation(); otworzKarte(o); });
      el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); otworzKarte(o); } });
      o.el = el; wezlyBox.appendChild(el);
    });
  }
  function liczPotomkow(o) { var n = 0; o.dzieci.forEach(function (c) { n += 1 + liczPotomkow(c); }); return n; }

  // ---------- układ (drzewo poziome, rodzic na środku dzieci) ----------
  function uklad() {
    var y = 0;
    function poloz(o, x, widoczny) {
      o.widoczny = widoczny;
      o.x = x;
      var dzieci = (!o.zwiniete && widoczny) ? o.dzieci : [];
      o.dzieci.forEach(function (c) { if (o.zwiniete || !widoczny) ukryj(c); });
      if (!dzieci.length) { o.y = y; y += WYS + ODST_Y; }
      else {
        var gora = y;
        dzieci.forEach(function (c) { poloz(c, x + SZER + ODST_X, true); });
        o.y = gora; // rodzic na wysokości pierwszego dziecka — jak w dawnym drzewie
      }
    }
    function ukryj(o) { o.widoczny = false; o.dzieci.forEach(ukryj); }
    korzenie.forEach(function (k, i) { if (i) y += 60; poloz(k, 0, true); });
    var maxPok = 0;
    osoby.forEach(function (o) {
      o.el.style.display = o.widoczny ? '' : 'none';
      if (o.widoczny) { o.el.style.transform = 'translate(' + o.x + 'px,' + o.y + 'px)'; if (o.x > maxPok) maxPok = o.x; }
    });
    szerokosc = maxPok + SZER; wysokosc = y;
    scena.style.width = szerokosc + 'px'; scena.style.height = wysokosc + 'px';
    svg.setAttribute('width', szerokosc); svg.setAttribute('height', wysokosc);
    rysujLinie();
  }
  function rysujLinie() {
    var sciezki = [];
    osoby.forEach(function (o) {
      if (!o.widoczny || o.zwiniete || !o.dzieci.length) return;
      var x1 = o.x + SZER, y1 = o.y + WYS / 2;
      o.dzieci.forEach(function (c) {
        var x2 = c.x, y2 = c.y + WYS / 2, xm = x1 + ODST_X / 2;
        var kol = (linie[c.linia] || {}).kolor || '#9b8f7c';
        var d = y2 === y1 ? 'M' + x1 + ' ' + y1 + ' H' + x2
          : 'M' + xm + ' ' + y1 + ' V' + (y2 - 10) + ' Q' + xm + ' ' + y2 + ' ' + (xm + 10) + ' ' + y2 + ' H' + x2;
        sciezki.push('<path d="' + d + '" stroke="' + kol + '" vector-effect="non-scaling-stroke"/>');
      });
    });
    svg.innerHTML = sciezki.join('');
  }

  // ---------- przybliżanie i przesuwanie ----------
  function zastosuj(anim) {
    scena.style.transition = anim ? 'transform .45s cubic-bezier(.22,.8,.24,1)' : 'none';
    scena.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + skala + ')';
    if (skalaInfo) skalaInfo.textContent = Math.round(skala * 100) + '%';
    kontener.classList.toggle('drzewo--daleko', skala < 0.45);
    kontener.classList.toggle('drzewo--mapa', skala < 0.16);
  }
  function przybliz(wsp, cx, cy, anim) {
    var r = kontener.getBoundingClientRect();
    if (cx === undefined) { cx = r.width / 2; cy = r.height / 2; }
    var nowa = Math.min(2.2, Math.max(0.06, skala * wsp));
    tx = cx - (cx - tx) * (nowa / skala); ty = cy - (cy - ty) * (nowa / skala); skala = nowa; zastosuj(anim);
  }
  function dopasujSzerokosc() {
    var r = kontener.getBoundingClientRect();
    skala = Math.max(0.55, Math.min(1, (r.width - 40) / szerokosc)); tx = 20; ty = 20; zastosuj(true);
  }
  function caleDrzewo() {
    var r = kontener.getBoundingClientRect();
    skala = Math.min((r.width - 40) / szerokosc, (r.height - 40) / wysokosc); tx = (r.width - szerokosc * skala) / 2; ty = 20; zastosuj(true);
  }
  document.getElementById('drzewoPlus').addEventListener('click', function () { przybliz(1.3, undefined, undefined, true); });
  document.getElementById('drzewoMinus').addEventListener('click', function () { przybliz(1 / 1.3, undefined, undefined, true); });
  document.getElementById('drzewoCale').addEventListener('click', caleDrzewo);
  document.getElementById('drzewoSzerokosc').addEventListener('click', dopasujSzerokosc);
  document.getElementById('drzewoRozwin').addEventListener('click', function () {
    osoby.forEach(function (o) { o.zwiniete = false; o.el.classList.remove('zwiniety'); var t = o.el.querySelector('.wezel__zwin'); if (t) t.textContent = '−'; }); uklad();
  });
  // kółko myszy = przybliżanie; gładzik (małe kroki) = przesuwanie, gest szczypania = przybliżanie
  kontener.addEventListener('wheel', function (e) {
    e.preventDefault();
    var r = kontener.getBoundingClientRect();
    var mysz = e.deltaMode === 1 || (Math.abs(e.deltaY) >= 40 && Math.abs(e.deltaX) < 2);
    if (e.ctrlKey || e.metaKey || mysz) przybliz(Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.0018)), e.clientX - r.left, e.clientY - r.top, false);
    else { tx -= e.deltaX; ty -= e.deltaY; zastosuj(false); }
  }, { passive: false });

  var wskazniki = {}, start = null, przesunieto = false;
  kontener.addEventListener('pointerdown', function (e) {
    if (e.target.closest('.wezel__zwin')) return;
    wskazniki[e.pointerId] = { x: e.clientX, y: e.clientY };
    kontener.setPointerCapture(e.pointerId);
    przesunieto = false;
    start = { tx: tx, ty: ty, skala: skala, p: kopiuj() };
  });
  function kopiuj() { var o = {}; for (var k in wskazniki) o[k] = { x: wskazniki[k].x, y: wskazniki[k].y }; return o; }
  kontener.addEventListener('pointermove', function (e) {
    if (!wskazniki[e.pointerId] || !start) return;
    wskazniki[e.pointerId] = { x: e.clientX, y: e.clientY };
    var ids = Object.keys(wskazniki);
    if (ids.length === 1) {
      var p0 = start.p[ids[0]]; if (!p0) return;
      var dx = e.clientX - p0.x, dy = e.clientY - p0.y;
      if (Math.abs(dx) + Math.abs(dy) > 4) { przesunieto = true; kontener.classList.add('przesuwanie'); }
      tx = start.tx + dx; ty = start.ty + dy; zastosuj(false);
    } else if (ids.length === 2) {
      var a = wskazniki[ids[0]], b = wskazniki[ids[1]], a0 = start.p[ids[0]], b0 = start.p[ids[1]];
      if (!a0 || !b0) { start = { tx: tx, ty: ty, skala: skala, p: kopiuj() }; return; }
      var d0 = Math.hypot(a0.x - b0.x, a0.y - b0.y), d1 = Math.hypot(a.x - b.x, a.y - b.y);
      var r = kontener.getBoundingClientRect();
      var cx = (a.x + b.x) / 2 - r.left, cy = (a.y + b.y) / 2 - r.top;
      var nowa = Math.min(2.2, Math.max(0.06, start.skala * d1 / d0));
      tx = cx - (cx - start.tx) * (nowa / start.skala); ty = cy - (cy - start.ty) * (nowa / start.skala); skala = nowa;
      przesunieto = true; zastosuj(false);
    }
  });
  function koniec(e) {
    delete wskazniki[e.pointerId];
    start = Object.keys(wskazniki).length ? { tx: tx, ty: ty, skala: skala, p: kopiuj() } : null;
    kontener.classList.remove('przesuwanie');
    setTimeout(function () { przesunieto = false; }, 0);
  }
  kontener.addEventListener('click', function (e) {
    if (przesunieto || skala >= 0.16 || e.target.closest('.drzewo-karta')) return;
    var r = kontener.getBoundingClientRect();
    var cx = e.clientX - r.left, cy = e.clientY - r.top;
    var nowa = 0.85; tx = cx - (cx - tx) * (nowa / skala); ty = cy - (cy - ty) * (nowa / skala); skala = nowa;
    tx += r.width / 2 - cx; ty += r.height / 2 - cy; zastosuj(true);
  });
  kontener.addEventListener('pointerup', koniec);
  kontener.addEventListener('pointercancel', koniec);

  // ---------- wyszukiwanie ----------
  var trafienia = [], aktywny = -1;
  pole.addEventListener('input', function () {
    var q = norm(pole.value.trim());
    podpowiedzi.innerHTML = ''; aktywny = -1;
    if (q.length < 2) { podpowiedzi.hidden = true; return; }
    var slowa = q.split(/\s+/);
    trafienia = osoby.filter(function (o) { return slowa.every(function (s) { return o.szukaj.indexOf(s) >= 0; }); }).slice(0, 12);
    if (!trafienia.length) { podpowiedzi.innerHTML = '<li class="brak">Nie znaleziono — spróbuj samego imienia lub nazwiska</li>'; podpowiedzi.hidden = false; return; }
    trafienia.forEach(function (o, i) {
      var li = document.createElement('li');
      li.setAttribute('role', 'option'); li.id = 'podp' + i;
      li.innerHTML = '<span class="kropka" style="background:' + ((linie[o.linia] || {}).kolor) + '"></span><span><strong>' + bezpieczne(o.imie) + '</strong> <small>' + esc(o.daty) + '</small>' + (o.malzonkowie[0] ? '<br><small>' + bezpieczne(o.malzonkowie[0]) + '</small>' : '') + '</span>';
      li.addEventListener('mousedown', function (e) { e.preventDefault(); wybierz(o); });
      podpowiedzi.appendChild(li);
    });
    podpowiedzi.hidden = false; pole.setAttribute('aria-expanded', 'true');
  });
  pole.addEventListener('keydown', function (e) {
    var el = podpowiedzi.querySelectorAll('li[role=option]');
    if (e.key === 'ArrowDown') { e.preventDefault(); aktywny = Math.min(el.length - 1, aktywny + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); aktywny = Math.max(0, aktywny - 1); }
    else if (e.key === 'Enter') { e.preventDefault(); if (trafienia[Math.max(0, aktywny)]) wybierz(trafienia[Math.max(0, aktywny)]); return; }
    else if (e.key === 'Escape') { podpowiedzi.hidden = true; return; }
    el.forEach(function (x, i) { x.classList.toggle('on', i === aktywny); });
    pole.setAttribute('aria-activedescendant', aktywny >= 0 ? 'podp' + aktywny : '');
  });
  pole.addEventListener('blur', function () { setTimeout(function () { podpowiedzi.hidden = true; }, 150); });
  function wybierz(o) { podpowiedzi.hidden = true; pole.value = o.imie.replace(/<\/?b>/g, ''); pokazOsobe(o); }

  function pokazOsobe(o) {
    var p = o, zmiana = false;
    while (p.rodzic >= 0) { p = wgId[p.rodzic]; if (p.zwiniete) { p.zwiniete = false; p.el.classList.remove('zwiniety'); p.el.querySelector('.wezel__zwin').textContent = '−'; zmiana = true; } }
    if (zmiana) uklad();
    var r = kontener.getBoundingClientRect();
    skala = Math.max(skala, 0.9);
    tx = r.width / 2 - (o.x + SZER / 2) * skala; ty = r.height / 2 - (o.y + WYS / 2) * skala;
    zastosuj(true);
    osoby.forEach(function (x) { x.el.classList.remove('wyrozniony', 'sciezka'); });
    var q = o; while (q.rodzic >= 0) { q = wgId[q.rodzic]; q.el.classList.add('sciezka'); }
    o.el.classList.add('wyrozniony');
    otworzKarte(o);
  }

  // ---------- karta osoby ----------
  function otworzKarte(o) {
    var lin = linie[o.linia] || {};
    var przodkowie = [], q = o;
    while (q.rodzic >= 0) { q = wgId[q.rodzic]; przodkowie.unshift(q); }
    var h = '<button type="button" class="drzewo-karta__zamknij" aria-label="Zamknij">×</button>';
    h += '<span class="drzewo-karta__linia"><span class="kropka" style="background:' + lin.kolor + '"></span>' + esc(lin.nazwa || '') + ' · ' + (o.pok + 1) + '. pokolenie</span>';
    h += '<h3>' + bezpieczne(o.imie) + '</h3>';
    if (o.daty) h += '<p class="drzewo-karta__daty">' + esc(o.daty.replace('–', '·')) + '</p>';
    if (o.malzonkowie.length) h += '<ul class="drzewo-karta__malz">' + o.malzonkowie.map(function (m) { return '<li>' + bezpieczne(m.replace(/^\//, '').replace(/\/$/, '')) + '</li>'; }).join('') + '</ul>';
    if (o.malz) h += '<p class="drzewo-karta__uwaga">Dziecko z ' + o.malz + '. małżeństwa rodzica</p>';
    if (przodkowie.length) h += '<p class="drzewo-karta__tyt">Przodkowie</p><ol class="drzewo-karta__sciezka">' + przodkowie.map(function (a) { return '<li><a href="#" data-id="' + a.id + '">' + bezpieczne(a.imie) + '</a></li>'; }).join('') + '</ol>';
    if (o.dzieci.length) h += '<p class="drzewo-karta__tyt">Dzieci (' + o.dzieci.length + ')</p><ul class="drzewo-karta__dzieci">' + o.dzieci.map(function (c) { return '<li><a href="#" data-id="' + c.id + '">' + bezpieczne(c.imie) + '</a> <small>' + esc(c.daty) + '</small></li>'; }).join('') + '</ul>';
    karta.innerHTML = h;
    karta.hidden = false;
    karta.querySelector('.drzewo-karta__zamknij').addEventListener('click', function () { karta.hidden = true; osoby.forEach(function (x) { x.el.classList.remove('wyrozniony', 'sciezka'); }); });
    karta.querySelectorAll('a[data-id]').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); pokazOsobe(wgId[a.getAttribute('data-id')]); }); });
  }

  // ---------- legenda: kliknięcie podświetla linię ----------
  function legenda() {
    var box = document.getElementById('drzewoLegenda');
    var aktywna = null;
    Object.keys(linie).forEach(function (k) {
      if (k === 's') return;
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'linia-chip';
      b.innerHTML = '<span class="kropka" style="background:' + linie[k].kolor + '"></span>' + esc(linie[k].nazwa);
      b.addEventListener('click', function () {
        aktywna = aktywna === k ? null : k;
        box.querySelectorAll('.linia-chip').forEach(function (x) { x.classList.toggle('on', x === b && aktywna); });
        kontener.classList.toggle('drzewo--filtr', !!aktywna);
        osoby.forEach(function (o) { o.el.classList.toggle('w-linii', o.linia === aktywna); });
        if (aktywna) {
          var pierwsza = osoby.filter(function (o) { return o.linia === k && o.widoczny; }).sort(function (a, c) { return a.pok - c.pok; })[0];
          if (pierwsza) { var r = kontener.getBoundingClientRect(); skala = Math.max(Math.min(skala, 0.7), 0.35); tx = 30 - pierwsza.x * skala + 20; ty = r.height / 3 - pierwsza.y * skala; zastosuj(true); }
        }
      });
      box.appendChild(b);
    });
  }
})();
