/* Archiwum dokumentów: spis rodów, filtrowanie i podgląd dokumentu na stronie */
(function () {
  var spis = document.getElementById('arSpis'), pulpit = document.getElementById('arPulpit');
  if (!spis || !pulpit) return;
  var szukaj = document.getElementById('arSzukaj'), brak = document.getElementById('arBrak');
  var filtry = document.querySelectorAll('.ar-filtry button');
  var lb = document.getElementById('arLb');
  var D = null, czekaj = null, typ = '', akt = null;
  var NAZWY = {chr: 'Chrzest lub urodzenie', sl: 'Ślub', zg: 'Zgon', gr: 'Grób', 'in': 'Inny dokument'};

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); }
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l'); }
  function typD(a) { var m = a.className.match(/ar-t-(\w+)/); return m ? m[1] : 'in'; }
  function dane(cb) {
    if (D) return cb(D);
    if (!czekaj) czekaj = fetch('dane_archiwum.json').then(function (r) { return r.json(); }).then(function (j) { D = j; indeksuj(); return j; });
    czekaj.then(cb, function () { pulpit.innerHTML = '<p class="ar-brak">Nie udało się wczytać dokumentów. Odśwież stronę.</p>'; });
  }

  /* ---- filtrowanie ---- */
  function indeksuj() {
    spis.querySelectorAll('.ar-d').forEach(function (a) { var d = D[a.dataset.doc]; a.dataset.s = norm(a.textContent + ' ' + (d ? d.title : '')); });
  }
  function filtruj() {
    var q = norm(szukaj.value.trim()), slowa = q ? q.split(/\s+/) : [], ile = 0;
    spis.querySelectorAll('.ar-rod').forEach(function (rod) {
      var nr = norm(rod.dataset.rod), widac = 0;
      rod.querySelectorAll('.ar-os').forEach(function (os) {
        var no = norm(os.querySelector('b').textContent), wos = 0;
        os.querySelectorAll('.ar-d').forEach(function (a) {
          var tekst = nr + ' ' + no + ' ' + (a.dataset.s || norm(a.textContent));
          var ok = (!typ || typD(a) === typ) && slowa.every(function (s) { return tekst.indexOf(s) >= 0; });
          a.hidden = !ok; if (ok) wos++;
        });
        os.hidden = !wos; widac += wos;
      });
      rod.hidden = !widac; ile += widac;
      rod.querySelector('.ar-ile').textContent = widac;
      if (slowa.length || typ) rod.open = widac > 0 && (slowa.length > 0 || widac < 40);
    });
    brak.hidden = ile > 0;
  }
  if (szukaj) szukaj.addEventListener('input', function () { if (!D) dane(filtruj); filtruj(); });
  filtry.forEach(function (b) {
    b.addEventListener('click', function () {
      typ = b.dataset.t;
      filtry.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      filtruj();
      if (!typ && !szukaj.value.trim()) spis.querySelectorAll('.ar-rod').forEach(function (r) { r.open = !!(akt && r.contains(akt)); });
    });
  });

  /* ---- podgląd dokumentu ---- */
  function widoczne() { return Array.prototype.filter.call(spis.querySelectorAll('.ar-d'), function (a) { return !a.hidden && !a.closest('[hidden]'); }); }
  function mapa(html) {
    var m = /src="([^"]+)"/.exec(html || '');
    if (!m) return '';
    var src = m[1].replace(/&amp;/g, '&');
    if (!/^https:\/\/(www\.)?(maps\.)?google\.[a-z.]+\//.test(src)) return '';
    return '<div class="ar-mapa"><h3>Miejsce na mapie</h3><iframe src="' + esc(src) + '" loading="lazy" allowfullscreen title="Mapa"></iframe></div>';
  }
  function otworz(a, przewin) {
    dane(function () {
      var id = a.dataset.doc, d = D[id];
      if (!d) return;
      if (akt) akt.classList.remove('ar-akt');
      akt = a; a.classList.add('ar-akt');
      var rod = a.closest('.ar-rod'), os = a.closest('.ar-os'); rod.open = true;
      var t = typD(a), zdj = d.images || [], mini = d.mini || zdj;
      var inne = os.querySelectorAll('.ar-d');
      var h = '<div class="ar-glowa"><span class="ar-sciezka">' + esc(rod.querySelector('.ar-rod-n').textContent) + ' · <b>' + esc(os.querySelector('b').textContent) + '</b></span>' +
        '<span class="ar-typ"><i class="ar-k-' + t + '"></i>' + esc(NAZWY[t]) + ' · ' + esc(a.textContent) + '</span></div>' +
        '<h2>' + esc(d.title || a.textContent) + '</h2>';
      if (inne.length > 1) h += '<div class="ar-inne" aria-label="Inne dokumenty tej osoby">' + Array.prototype.map.call(inne, function (x) {
        return '<a href="?doc=' + esc(x.dataset.doc) + '" data-i="' + Array.prototype.indexOf.call(inne, x) + '" class="ar-d ar-t-' + typD(x) + (x === a ? ' ar-akt' : '') + '">' + esc(x.textContent) + '</a>';
      }).join('') + '</div>';
      if (zdj.length) {
        h += '<figure class="ar-skan"><button type="button" data-z="0" aria-label="Powiększ skan"><img src="' + esc(mini[0]) + '" alt="' + esc(d.title || '') + '"></button>' +
          (zdj.length > 1 ? '<figcaption>1 / ' + zdj.length + '</figcaption>' : '') + '</figure>';
        if (zdj.length > 1) h += '<div class="ar-miniatury">' + zdj.map(function (s, i) {
          return '<button type="button" data-m="' + i + '" aria-label="Skan ' + (i + 1) + '"' + (i ? '' : ' aria-current="true"') + ' style="background-image:url(&quot;' + esc(mini[i]) + '&quot;)"></button>';
        }).join('') + '</div>';
      }
      if (d.text && d.text.trim()) h += '<div class="ar-tekst">' + d.text.trim() + '</div>';
      if (d.powiazane && d.powiazane.length) h += '<div class="ar-pow"><h3>Zobacz też</h3><div>' + d.powiazane.map(function (p) {
        return '<a class="pm-chip" href="' + esc(p.u) + '">' + esc(p.t) + '</a>';
      }).join('') + '</div></div>';
      h += mapa(d.map_iframe);
      h += '<div class="ar-nawig"><button type="button" data-k="-1"><span>‹ Poprzedni</span></button><button type="button" class="ar-dospisu" data-spis>Spis</button><button type="button" data-k="1"><span>Następny ›</span></button></div>';
      pulpit.innerHTML = h; pulpit.scrollTop = 0;
      pulpit.querySelectorAll('.ar-tekst a[href^="http"]').forEach(function (x) { x.target = '_blank'; x.rel = 'noopener'; });
      var w = widoczne(), i = w.indexOf(a);
      pulpit.querySelector('[data-k="-1"]').hidden = i <= 0;
      pulpit.querySelector('[data-k="1"]').hidden = i < 0 || i >= w.length - 1;
      pulpit.dataset.zdj = JSON.stringify(zdj); pulpit.dataset.mini = JSON.stringify(mini);
      try { history.replaceState(null, '', '?doc=' + encodeURIComponent(id)); } catch (e) {}
      var gladko = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
      if (window.innerWidth <= 860) { if (przewin) pulpit.scrollIntoView({behavior: gladko, block: 'start'}); }
      else a.scrollIntoView({block: 'nearest', behavior: gladko});
    });
  }
  spis.addEventListener('click', function (e) {
    var a = e.target.closest('.ar-d'); if (!a) return;
    e.preventDefault(); otworz(a, true);
  });
  pulpit.addEventListener('click', function (e) {
    var x = e.target.closest('.ar-inne .ar-d');
    if (x) { e.preventDefault(); otworz(akt.closest('.ar-os').querySelectorAll('.ar-d')[+x.dataset.i], false); return; }
    if (e.target.closest('[data-spis]')) { akt.scrollIntoView({block: 'center'}); return; }
    var n = e.target.closest('[data-k]');
    if (n) { var w = widoczne(), i = w.indexOf(akt) + (+n.dataset.k); if (w[i]) otworz(w[i], true); return; }
    var m = e.target.closest('[data-m]');
    if (m) {
      var zdj = JSON.parse(pulpit.dataset.zdj || '[]'), k = +m.dataset.m, gl = pulpit.querySelector('.ar-skan');
      gl.querySelector('img').src = (JSON.parse(pulpit.dataset.mini || '[]')[k]) || zdj[k]; gl.querySelector('button').dataset.z = k;
      var c = gl.querySelector('figcaption'); if (c) c.textContent = (k + 1) + ' / ' + zdj.length;
      pulpit.querySelectorAll('[data-m]').forEach(function (b) { b.setAttribute('aria-current', b === m ? 'true' : 'false'); });
      return;
    }
    var z = e.target.closest('[data-z]');
    if (z) pokaz(+z.dataset.z);
  });

  /* ---- powiększenie skanu ---- */
  var kz = 0;
  function zdjecia() { return JSON.parse(pulpit.dataset.zdj || '[]'); }
  function ustaw(i) {
    var Z = zdjecia(); if (!Z.length) return;
    kz = (i + Z.length) % Z.length;
    lb.querySelector('img').src = Z[kz];
    lb.querySelector('.zd-lb-st span').textContent = (kz + 1) + ' / ' + Z.length;
    lb.classList.toggle('zd-lb-1', Z.length < 2);
  }
  function pokaz(i) {
    if (!lb || typeof lb.showModal !== 'function') { var Z = zdjecia(); if (Z[i]) window.open(Z[i], '_blank'); return; }
    ustaw(i); lb.showModal(); document.body.style.overflow = 'hidden';
  }
  if (lb) {
    lb.querySelector('.zd-lb-p').addEventListener('click', function () { ustaw(kz - 1); });
    lb.querySelector('.zd-lb-n').addEventListener('click', function () { ustaw(kz + 1); });
    lb.querySelector('.zd-lb-x').addEventListener('click', function () { lb.close(); });
    lb.querySelector('img').addEventListener('click', function () { ustaw(kz + 1); });
    lb.addEventListener('close', function () { document.body.style.overflow = ''; });
    lb.addEventListener('click', function (e) { if (e.target === lb) lb.close(); });
    lb.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') ustaw(kz - 1); if (e.key === 'ArrowRight') ustaw(kz + 1); });
    var x0 = null;
    lb.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, {passive: true});
    lb.addEventListener('touchend', function (e) { if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 50) ustaw(kz + (dx < 0 ? 1 : -1)); x0 = null; });
  }

  /* ---- link z sygnaturą: archiwum.html?doc=SYGNATURA ---- */
  var id = new URLSearchParams(location.search).get('doc');
  if (id && /^[A-Za-z0-9_-]+$/.test(id)) {
    var a = spis.querySelector('.ar-d[data-doc="' + id + '"]');
    if (a) otworz(a, true);
  } else dane(function () {});
})();
