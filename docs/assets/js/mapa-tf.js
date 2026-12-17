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
