/* Wyszukiwarka: przeszukuje plik szukaj-indeks.json zbudowany przez zbuduj.py */
(function () {
  var pole = document.getElementById('szukajPole');
  var lista = document.getElementById('wynikiLista');
  var info = document.getElementById('wynikiInfo');
  if (!pole || !lista) return;
  var indeks = null;

  function norm(s) {
    return (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l');
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function fragment(tekst, slowa) {
    var n = norm(tekst), poz = -1;
    for (var i = 0; i < slowa.length; i++) { poz = n.indexOf(slowa[i]); if (poz >= 0) break; }
    var start = Math.max(0, poz - 80), kawalek = tekst.substr(start, 240);
    var wynik = esc((start > 0 ? '…' : '') + kawalek + (start + 240 < tekst.length ? '…' : ''));
    slowa.forEach(function (s) {
      if (s.length < 2) return;
      // podświetlenie na tekście znormalizowanym, mapowane na oryginał (ta sama długość znaków)
      var nw = norm(wynik), out = '', i = 0, k;
      while ((k = nw.indexOf(s, i)) >= 0) { out += wynik.slice(i, k) + '<mark>' + wynik.slice(k, k + s.length) + '</mark>'; i = k + s.length; }
      wynik = out + wynik.slice(i);
    });
    return wynik;
  }
  function szukaj() {
    var q = pole.value.trim();
    var slowa = norm(q).split(/\s+/).filter(Boolean);
    lista.innerHTML = '';
    if (!slowa.length) { info.textContent = 'Wpisz imię, nazwisko, miejscowość albo rok.'; return; }
    var trafienia = [];
    indeks.forEach(function (s) {
      var t = norm(s.tytul), x = norm(s.tekst), pkt = 0;
      for (var i = 0; i < slowa.length; i++) {
        var w = slowa[i];
        if (t.indexOf(w) >= 0) pkt += 10; else if (x.indexOf(w) >= 0) pkt += 1; else return;
      }
      trafienia.push({ s: s, pkt: pkt });
    });
    trafienia.sort(function (a, b) { return b.pkt - a.pkt; });
    info.textContent = trafienia.length ? 'Znaleziono: ' + trafienia.length : 'Nic nie znaleziono. Spróbuj innego słowa lub samego nazwiska.';
    trafienia.slice(0, 60).forEach(function (r) {
      var a = document.createElement('a');
      a.className = 'wynik';
      a.href = r.s.url;
      a.innerHTML = '<small>' + esc(r.s.dzial) + '</small><strong>' + esc(r.s.tytul) + '</strong><p>' + fragment(r.s.tekst, slowa) + '</p>';
      lista.appendChild(a);
    });
  }
  var q = new URLSearchParams(location.search).get('q');
  if (q) pole.value = q;
  fetch(pole.getAttribute('data-indeks')).then(function (r) { return r.json(); }).then(function (d) {
    indeks = d; szukaj();
    pole.addEventListener('input', szukaj);
  }).catch(function () { info.textContent = 'Nie udało się wczytać wyszukiwarki.'; });
})();
