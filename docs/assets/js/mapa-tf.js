/* Mapa miejsc z życia ks. Tadeusza Fedorowicza — punkty jak na starej stronie, opisy z tekstu biografii */
(function(){
  var el=document.getElementById('tfMapa'); if(!el||!window.L) return;
  var P=[
    {n:'Klebanówka',t:'folwark · Podole',lat:49.586984,lng:26.003888,o:'Tu 4 lutego 1907 r. przyszedł na świat, w ziemiańskim domu Aleksandra i Zofii z Kraińskich Fedorowiczów, jako trzecie z dziewięciorga dzieci. Rodzeństwo uczyło się początkowo w domu. Wojna i rewolucja zniszczyły dom rodzinny.'},
    {n:'Lwów',t:'1925 – 1940',lat:49.841629,lng:24.031734,o:'Po utracie majątku przenieśli się tu rodzice. Gimnazjum i matura (1925), studia prawnicze na Uniwersytecie Jana Kazimierza, ruch „Odrodzenie”, seminarium duchowne. 28 czerwca 1936 r. przyjął tu święcenia kapłańskie, potem był duszpasterzem i dyrektorem Domu Ubogich.'},
    {n:'Włodzimierz Wołyński',t:'1930 – 1931',lat:50.846597,lng:24.318645,o:'Służba wojskowa w Dywizjonie Artylerii Konnej Szkoły Podchorążych.'},
    {n:'Tarnopol',t:'po 1936',lat:49.553412,lng:25.594765,o:'Jedna z pierwszych placówek duszpasterskich młodego kapłana po święceniach.'},
    {n:'Kalwaria Zebrzydowska',t:'1948 – 1950',lat:49.867437,lng:19.676642,o:'Przejściowo ojciec duchowny seminarium lwowskiego, przeniesionego tu po wojnie.'},
    {n:'Laski',t:'ok. 1945 – 2002',lat:52.298116,lng:20.839259,o:'Towarzystwo Opieki nad Ociemniałymi. Zaproszony przez ks. Władysława Korniłowicza do pracy wśród niewidomych (najpierw w Żułowie), pracował i mieszkał tu do śmierci w 2002 r. Prowadził m.in. rekolekcje dla małżeństw.'}
  ];
  var m=L.map(el,{scrollWheelZoom:false,attributionControl:true});
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,attribution:'&copy; OpenStreetMap'}).addTo(m);
  var ic=L.divIcon({className:'tf-pin',html:'<span></span>',iconSize:[22,22],iconAnchor:[11,11],popupAnchor:[0,-10]});
  var g=[];
  P.forEach(function(p){
    g.push([p.lat,p.lng]);
    L.marker([p.lat,p.lng],{icon:ic,title:p.n,alt:p.n}).addTo(m)
     .bindPopup('<div class="tf-pop"><b>'+p.n+'</b><i>'+p.t+'</i><p>'+p.o+'</p></div>',{maxWidth:260});
  });
  m.fitBounds(g,{padding:[24,24]});
  el.addEventListener('wheel',function(e){ if(e.ctrlKey){ e.preventDefault(); m.scrollWheelZoom.enable(); setTimeout(function(){m.scrollWheelZoom.disable();},400);} },{passive:false});
})();

/* Szkic trasy — powiększanie po kliknięciu */
(function(){
  var img=document.querySelector('.legacy .sketch-placeholder'); if(!img) return;
  img.classList.add('tf-szkic'); img.setAttribute('tabindex','0'); img.setAttribute('role','button');
  img.setAttribute('aria-label','Powiększ szkic trasy');
  var pod=document.createElement('p'); pod.className='tf-mapa-pod'; pod.textContent='Kliknij szkic, aby go powiększyć.';
  img.parentNode.insertBefore(pod,img.nextSibling);
  var ov,obr,s=1,x=0,y=0;
  function ustaw(){ obr.style.transform='translate('+x+'px,'+y+'px) scale('+s+')'; }
  function zoom(f,cx,cy){
    var r=ov.getBoundingClientRect(); cx=(cx==null?r.width/2:cx)-r.width/2; cy=(cy==null?r.height/2:cy)-r.height/2;
    var n=Math.min(6,Math.max(1,s*f)); f=n/s; x=cx-(cx-x)*f; y=cy-(cy-y)*f; s=n; if(s===1){x=0;y=0;} ustaw();
  }
  function zamknij(){ ov.remove(); document.removeEventListener('keydown',kl); document.body.style.overflow=''; img.focus(); }
  function kl(e){ if(e.key==='Escape') zamknij(); else if(e.key==='+'||e.key==='=') zoom(1.4); else if(e.key==='-') zoom(1/1.4); }
  function otworz(){
    s=1;x=0;y=0;
    ov=document.createElement('div'); ov.className='tf-lb'; ov.setAttribute('role','dialog'); ov.setAttribute('aria-label','Szkic trasy — powiększenie');
    ov.innerHTML='<div class="tf-lb-pole"><img alt="Szkic trasy (Kazachstan)" draggable="false"></div><div class="tf-lb-przyc"><button type="button" data-z="in" aria-label="Przybliż">+</button><button type="button" data-z="out" aria-label="Oddal">−</button><button type="button" data-z="x" aria-label="Zamknij">×</button></div><p class="tf-lb-pod">Kółko myszy lub przyciski — przybliżanie · przeciągnij, aby przesunąć · Esc — zamknij</p>';
    obr=ov.querySelector('img'); obr.src=img.getAttribute('data-pelne')||img.currentSrc||img.src;
    document.body.appendChild(ov); document.body.style.overflow='hidden'; document.addEventListener('keydown',kl);
    ov.querySelector('[data-z="x"]').focus();
    ov.addEventListener('click',function(e){
      var b=e.target.closest('button'); if(b){ var z=b.dataset.z; if(z==='x') zamknij(); else zoom(z==='in'?1.4:1/1.4); return; }
      if(e.target===ov||e.target.classList.contains('tf-lb-pole')) if(!przes) zamknij();
    });
    var pole=ov.querySelector('.tf-lb-pole');
    pole.addEventListener('wheel',function(e){ e.preventDefault(); zoom(e.deltaY<0?1.2:1/1.2,e.clientX,e.clientY); },{passive:false});
    var p={},przes=false,start=null,d0=0,s0=1;
    pole.addEventListener('pointerdown',function(e){ p[e.pointerId]=[e.clientX,e.clientY]; pole.setPointerCapture(e.pointerId); przes=false; start=[e.clientX,e.clientY,x,y];
      var k=Object.keys(p); if(k.length===2){ d0=Math.hypot(p[k[0]][0]-p[k[1]][0],p[k[0]][1]-p[k[1]][1]); s0=s; } });
    pole.addEventListener('pointermove',function(e){ if(!p[e.pointerId]) return; p[e.pointerId]=[e.clientX,e.clientY]; var k=Object.keys(p);
      if(k.length===2){ var d=Math.hypot(p[k[0]][0]-p[k[1]][0],p[k[0]][1]-p[k[1]][1]); zoom((s0*d/d0)/s,(p[k[0]][0]+p[k[1]][0])/2,(p[k[0]][1]+p[k[1]][1])/2); przes=true; return; }
      var dx=e.clientX-start[0],dy=e.clientY-start[1]; if(Math.abs(dx)+Math.abs(dy)>4) przes=true; if(s>1){ x=start[2]+dx; y=start[3]+dy; ustaw(); } });
    function koniec(e){ delete p[e.pointerId]; setTimeout(function(){przes=false;},0); }
    pole.addEventListener('pointerup',koniec); pole.addEventListener('pointercancel',koniec);
    obr.addEventListener('dblclick',function(e){ zoom(s>1?1/s:2.5,e.clientX,e.clientY); });
  }
  img.addEventListener('click',otworz);
  img.addEventListener('keydown',function(e){ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); otworz(); } });
})();
