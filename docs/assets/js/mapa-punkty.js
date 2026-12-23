/* Mapa z punktami przeniesionymi ze starej strony (dawniej mapy Google).
   Użycie: <div class="tf-mapa mapa-punkty" data-punkty='[{"n":"Nazwa","lat":..,"lng":..,"t":"okres","o":"opis"}]'
                data-zoom="13" data-lista="1"></div>
   data-zoom — przybliżenie przy jednym punkcie; data-lista — lista punktów pod mapą (klik otwiera dymek);
   data-obszar — plik GeoJSON z obrysem terenu (np. granice folwarku), rysowany na mapie. */
(function(){
  if(!window.L) return;
  function esc(s){ return String(s||'').replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
  document.querySelectorAll('.mapa-punkty[data-punkty]').forEach(function(el){
    var P; try{ P=JSON.parse(el.getAttribute('data-punkty')); }catch(e){ return; }
    if(!P.length) return;
    var m=L.map(el,{scrollWheelZoom:false,attributionControl:true});
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,attribution:'&copy; OpenStreetMap'}).addTo(m);
    var ic=L.divIcon({className:'tf-pin',html:'<span></span>',iconSize:[22,22],iconAnchor:[11,11],popupAnchor:[0,-10]});
    var g=[], mk=[];
    P.forEach(function(p){
      g.push([p.lat,p.lng]);
      var html='<div class="tf-pop"><b>'+esc(p.n)+'</b>'+(p.t?'<i>'+esc(p.t)+'</i>':'')+(p.o?'<p>'+esc(p.o)+'</p>':'')+'</div>';
      mk.push(L.marker([p.lat,p.lng],{icon:ic,title:p.n,alt:p.n}).addTo(m).bindPopup(html,{maxWidth:260}));
    });
    var ob=el.getAttribute('data-obszar');
    if(ob) fetch(ob).then(function(r){return r.json();}).then(function(j){
      var w=L.geoJSON(j,{style:{color:'#b5523f',weight:2,fillColor:'#b5523f',fillOpacity:.18},interactive:false}).addTo(m);
      try{ m.fitBounds(w.getBounds().extend(L.latLngBounds(g)),{padding:[30,30]}); }catch(e){}
    }).catch(function(){});
    var z=parseInt(el.getAttribute('data-zoom'),10);
    if(g.length===1) m.setView(g[0], z||12); else m.fitBounds(g,{padding:[30,30],maxZoom:z||16});
    el.addEventListener('wheel',function(e){ if(e.ctrlKey){ e.preventDefault(); m.scrollWheelZoom.enable(); setTimeout(function(){m.scrollWheelZoom.disable();},400);} },{passive:false});
    if(el.hasAttribute('data-lista')){
      var ol=document.createElement('ol'); ol.className='mapa-lista';
      P.forEach(function(p,i){
        var li=document.createElement('li'), a=document.createElement('a');
        a.href='#'; a.textContent=p.t||p.n;
        a.addEventListener('click',function(e){ e.preventDefault(); m.setView(g[i],Math.max(m.getZoom(),9)); mk[i].openPopup(); el.scrollIntoView({behavior:'smooth',block:'center'}); });
        li.appendChild(a); ol.appendChild(li);
      });
      el.parentNode.insertBefore(ol, el.nextSibling);
    }
  });
})();
