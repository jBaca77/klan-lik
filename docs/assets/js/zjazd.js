// Podstrona zjazdu: pasek zjazdów (przewinięcie do bieżącego) i powiększanie zdjęć fotokroniki
(function(){
  var pas = document.querySelector('.zd-pasek'), akt = pas && pas.querySelector('[aria-current]');
  // bieżący zjazd na środku paska — tylko raz, przy wejściu na stronę (bez animacji)
  if (akt) { var wysrodkuj = function(){ pas.scrollTo({left: akt.offsetLeft - pas.offsetLeft - (pas.clientWidth - akt.offsetWidth) / 2, behavior: 'instant'}); }; wysrodkuj(); }
  if (pas) {
    var r = pas.parentNode, l = r.querySelector('.zd-pasek-l'), p = r.querySelector('.zd-pasek-p');
    var stan = function(){ var max = pas.scrollWidth - pas.clientWidth - 2; r.classList.toggle('zd-moze-l', pas.scrollLeft > 2); r.classList.toggle('zd-moze-p', pas.scrollLeft < max); };
    var krok = function(d){ pas.scrollBy({left: d * pas.clientWidth * 0.7, behavior: 'smooth'}); };
    if (l) l.addEventListener('click', function(){ krok(-1); });
    if (p) p.addEventListener('click', function(){ krok(1); });
    pas.addEventListener('scroll', stan, {passive:true}); window.addEventListener('resize', stan); stan();
    // kółko myszy przewija pasek w bok
    // kursor nad paskiem: strona stoi, przesuwa się tylko pasek zjazdów
    r.addEventListener('wheel', function(e){ e.preventDefault(); var d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; if (e.deltaMode === 1) d *= 40; pas.scrollBy({left: d, behavior: 'instant'}); }, {passive:false});
    // przeciąganie myszą
    var mx0 = null, ms0 = 0, mRuch = false;
    pas.addEventListener('pointerdown', function(e){ if (e.pointerType !== 'mouse') return; mx0 = e.clientX; ms0 = pas.scrollLeft; mRuch = false; });
    window.addEventListener('pointermove', function(e){ if (mx0 === null) return; var d = e.clientX - mx0; if (Math.abs(d) > 5) { mRuch = true; pas.classList.add('zd-ciag'); } if (mRuch) pas.scrollLeft = ms0 - d; });
    window.addEventListener('pointerup', function(){ mx0 = null; setTimeout(function(){ pas.classList.remove('zd-ciag'); }, 0); });
    pas.addEventListener('click', function(e){ if (mRuch) { e.preventDefault(); mRuch = false; } }, true);
    pas.addEventListener('dragstart', function(e){ e.preventDefault(); });
  }
  // rozwijanie i zwijanie fotokroniki (i portretów)
  document.querySelectorAll('.zd-rozwin').forEach(function(rozw){
    var cel = document.getElementById(rozw.getAttribute('aria-controls')); if (!cel) return;
    var t = rozw.querySelector('.zd-rozwin-t'), co = /portret/i.test(t.textContent) ? 'portrety' : 'zdjęcia';
    rozw.addEventListener('click', function(){
      var otw = rozw.getAttribute('aria-expanded') !== 'true';
      rozw.setAttribute('aria-expanded', otw); cel.hidden = !otw;
      t.textContent = (otw ? 'Ukryj ' : 'Pokaż ') + co;
      if (!otw) rozw.closest('section').scrollIntoView({block:'nearest'});
    });
  });
  // zdjęcie grupowe: przybliżanie i przesuwanie (jak na dawnej stronie)
  if (window.L) document.querySelectorAll('.zd-zoom[data-src]').forEach(function(el){
    var w = +el.dataset.w, h = +el.dataset.h, src = el.dataset.src;
    el.innerHTML = '';
    var m = L.map(el, {crs: L.CRS.Simple, minZoom: -5, zoomSnap: .25, zoomDelta: .5, wheelPxPerZoomLevel: 120, attributionControl: false, scrollWheelZoom: true, maxBoundsViscosity: 1});
    var b = [[0,0],[h,w]];
    L.imageOverlay(src, b, {alt: el.getAttribute('aria-label') || ''}).addTo(m);
    var dopasuj = function(){ m.invalidateSize(); m.fitBounds(b); var z = m.getZoom(); m.setMinZoom(z); m.setMaxZoom(z + 3); m.setMaxBounds(b); };
    dopasuj(); window.addEventListener('resize', function(){ var z = m.getZoom(), mn = m.getMinZoom(); m.invalidateSize(); if (z <= mn + .01) dopasuj(); });
    el.addEventListener('wheel', function(e){ e.preventDefault(); }, {passive:false});
    if (el.dataset.osoby) podpisz(m, el);
  });
  // podpisane osoby na zdjęciu grupowym: obrysy, dymek z imieniem, wyszukiwarka
  function podpisz(m, el){
    var pole = document.getElementById('zdOsoba'), szuk = document.getElementById('zdSzukaj'), dl = document.getElementById('zdOsobyLista');
    var styl0 = {stroke:false, fillOpacity:0, fillColor:'#c8a96e'};
    var stylH = {stroke:true, color:'#c8a96e', weight:2.5, opacity:1, dashArray:'', fill:true, fillOpacity:.12};
    var stylA = {stroke:true, color:'#e8c87a', weight:3.5, opacity:1, dashArray:'6 5', fill:true, fillOpacity:.18};
    var akt = null, warstwy = [];
    function wybierz(w, przybliz){
      if (akt && akt !== w) akt.setStyle(styl0);
      akt = w; w.setStyle(stylA); w.bringToFront();
      pole.textContent = w.imie;
      if (przybliz) m.flyToBounds(w.getBounds(), {padding:[60,60], maxZoom: m.getMinZoom() + 2, duration:.6});
    }
    fetch(el.dataset.osoby).then(function(r){ return r.json(); }).then(function(d){
      var esc = function(t){ return String(t).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };
      d.osoby.forEach(function(o){
        var w = o.c ? L.circle([d.h + o.c[0], o.c[1]], Object.assign({radius: o.r || 25}, styl0)).addTo(m)
                    : L.polygon(o.p.map(function(poly){ return poly.map(function(ring){ return ring.map(function(pt){ return [d.h + pt[0], pt[1]]; }); }); }), styl0).addTo(m);
        w.imie = o.n;
        w.bindTooltip(esc(o.n), {sticky:true, direction:'top', className:'zd-dymek-osoba', offset:[0,-8]});
        w.on('mouseover', function(){ if (w !== akt) w.setStyle(stylH); });
        w.on('mouseout', function(){ if (w !== akt) w.setStyle(styl0); });
        w.on('click', function(){ wybierz(w, false); });
        warstwy.push(w);
      });
      if (dl) dl.innerHTML = warstwy.map(function(w){ return w.imie; }).filter(function(v,i,a){ return a.indexOf(v) === i; }).sort(function(a,b){ return a.localeCompare(b,'pl'); }).map(function(n){ return '<option value="' + esc(n) + '"></option>'; }).join('');
      if (szuk) szuk.addEventListener('change', function(){
        var q = szuk.value.trim().toLowerCase(); if (!q) return;
        var tr = warstwy.filter(function(w){ return w.imie.toLowerCase() === q; });
        if (!tr.length) tr = warstwy.filter(function(w){ return w.imie.toLowerCase().indexOf(q) > -1; });
        if (tr.length) { wybierz(tr[0], true); el.scrollIntoView({block:'nearest', behavior:'smooth'}); } else pole.textContent = 'nie znaleziono: ' + szuk.value;
      });
    }).catch(function(){ if (pole) pole.textContent = 'nie udało się wczytać podpisów'; });
  }
  // powiększanie: fotokronika, portrety, pamiątki — każda grupa osobno
  var lb = document.getElementById('zdLb');
  if (!lb) return;
  var img = document.getElementById('zdLbImg'), nr = document.getElementById('zdLbNr'), Z = [], k = 0;
  function pokaz(i){ k = (i + Z.length) % Z.length; img.src = Z[k].src; img.alt = Z[k].opis; nr.textContent = (Z[k].opis ? Z[k].opis + ' · ' : '') + (k + 1) + ' / ' + Z.length; lb.classList.toggle('zd-lb-1', Z.length < 2); }
  function zamknij(){ if (lb.close) lb.close(); else lb.removeAttribute('open'); }
  document.addEventListener('click', function(e){
    var b = e.target.closest('.zd-kafel,.zd-pok'); if (!b) return;
    var gr = document.querySelectorAll('[data-grupa="' + b.dataset.grupa + '"]');
    Z = [].map.call(gr, function(x){ var i = x.querySelector('img'); return {src: i.getAttribute('src'), opis: i.getAttribute('alt') || ''}; });
    pokaz([].indexOf.call(gr, b));
    if (lb.showModal) { if (!lb.open) lb.showModal(); } else lb.setAttribute('open','');
  });
  lb.querySelector('.zd-lb-p').addEventListener('click', function(){ pokaz(k - 1); });
  lb.querySelector('.zd-lb-n').addEventListener('click', function(){ pokaz(k + 1); });
  lb.querySelector('.zd-lb-x').addEventListener('click', zamknij);
  img.addEventListener('click', function(){ pokaz(k + 1); });
  lb.addEventListener('click', function(e){ if (e.target === lb) zamknij(); });
  lb.addEventListener('keydown', function(e){ if (e.key === 'ArrowRight') pokaz(k + 1); if (e.key === 'ArrowLeft') pokaz(k - 1); });
  var x0 = 0, wiele = false;
  lb.addEventListener('touchstart', function(e){ wiele = e.touches.length > 1; if (!wiele) x0 = e.changedTouches[0].screenX; }, {passive:true});
  lb.addEventListener('touchend', function(e){ if (wiele) return; var d = e.changedTouches[0].screenX - x0; if (d < -70) pokaz(k + 1); if (d > 70) pokaz(k - 1); }, {passive:true});
})();
