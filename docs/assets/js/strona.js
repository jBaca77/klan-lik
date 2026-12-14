/* Klan Ł&K — menu, rozwijane działy, licznik, kopiowanie numeru konta */
(function () {
  var panel = document.getElementById('menuPanel');
  var zaslona = document.getElementById('menuZaslona');
  var otworz = document.querySelectorAll('[data-menu-otworz]');
  var zamknij = document.querySelectorAll('[data-menu-zamknij]');
  var ostatni = null;

  function pokaz() {
    if (!panel) return;
    ostatni = document.activeElement;
    panel.classList.add('przejscie');
    panel.classList.add('on');
    zaslona.classList.add('on');
    document.body.classList.add('menu-otwarte');
    panel.setAttribute('aria-hidden', 'false');
    otworz.forEach(function (b) { b.setAttribute('aria-expanded', 'true'); });
    setTimeout(function () { var z = panel.querySelector('.zamknij'); if (z) z.focus(); }, 60);
  }
  function schowaj() {
    if (!panel || !panel.classList.contains('on')) return;
    panel.classList.remove('on');
    zaslona.classList.remove('on');
    document.body.classList.remove('menu-otwarte');
    panel.setAttribute('aria-hidden', 'true');
    otworz.forEach(function (b) { b.setAttribute('aria-expanded', 'false'); });
    setTimeout(function () { if (!panel.classList.contains('on')) panel.classList.remove('przejscie'); }, 520);
    if (ostatni && ostatni.focus) ostatni.focus();
  }
  otworz.forEach(function (b) { b.addEventListener('click', pokaz); });
  zamknij.forEach(function (b) { b.addEventListener('click', schowaj); });
  if (zaslona) zaslona.addEventListener('click', schowaj);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') schowaj(); });
  if (panel) panel.querySelectorAll('a[href*="#"]').forEach(function (a) { a.addEventListener('click', schowaj); });

  // Rozwijane działy: naraz otwarty jeden
  var dzialy = document.querySelectorAll('.dzial');
  dzialy.forEach(function (d) {
    var btn = d.querySelector('.dzial__btn');
    btn.addEventListener('click', function () {
      var otwarty = d.classList.contains('on');
      dzialy.forEach(function (x) { x.classList.remove('on'); x.querySelector('.dzial__btn').setAttribute('aria-expanded', 'false'); });
      if (!otwarty) { d.classList.add('on'); btn.setAttribute('aria-expanded', 'true'); }
    });
  });

  // Nota RODO
  document.querySelectorAll('.rodo__btn').forEach(function (b) {
    b.addEventListener('click', function () {
      var r = b.closest('.rodo');
      var on = r.classList.toggle('on');
      b.setAttribute('aria-expanded', on ? 'true' : 'false');
    });
  });

  // Kopiowanie numeru konta
  document.querySelectorAll('[data-kopiuj]').forEach(function (b) {
    b.addEventListener('click', function () {
      var t = b.getAttribute('data-kopiuj').replace(/\s/g, '');
      var ok = function () { var s = b.textContent; b.textContent = 'Skopiowano ✓'; setTimeout(function () { b.textContent = s; }, 1800); };
      if (navigator.clipboard) navigator.clipboard.writeText(t).then(ok, function () {});
    });
  });

  // Licznik do zjazdu (data w atrybucie data-data, format RRRR-MM-DDTGG:MM)
  var licznik = document.querySelector('[data-licznik]');
  if (licznik) {
    var cel = licznik.getAttribute('data-licznik');
    var data = cel ? new Date(cel) : null;
    var pola = licznik.querySelectorAll('b');
    if (data && !isNaN(data)) {
      var tick = function () {
        var r = data - new Date();
        if (r < 0) r = 0;
        var v = [Math.floor(r / 864e5), Math.floor(r / 36e5) % 24, Math.floor(r / 6e4) % 60, Math.floor(r / 1e3) % 60];
        pola.forEach(function (p, i) { p.textContent = String(v[i]).padStart(2, '0'); });
      };
      tick(); setInterval(tick, 1000);
    }
  }
})();
