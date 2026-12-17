/* Miejsca pochówku — mapa, granica II RP, lista krajów, wyszukiwarka (generowane: tools/groby_strona.py) */
(function(){
  var el=document.getElementById('mpMapa'); if(!el||!window.L) return;
  var D=JSON.parse(document.getElementById('mpDane').textContent);
  var map=L.map(el,{scrollWheelZoom:false,zoomSnap:.5,worldCopyJump:true});
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,attribution:'&copy; OpenStreetMap'}).addTo(map);
  var RP=L.polyline(JSON.parse(document.getElementById('mpRP').textContent),{color:'#2c3e2d',weight:2.5,opacity:.85,dashArray:'7 6'}).bindTooltip('II Rzeczpospolita Polska 1921–1938',{sticky:true,className:'mp-tt'}).addTo(map);
  var gb=document.getElementById('mpGr');gb.addEventListener('click',function(){var on=gb.getAttribute('aria-pressed')!=='true';gb.setAttribute('aria-pressed',on);if(on)RP.addTo(map);else RP.remove();});
  var PL=L.latLngBounds([[47.9,14.0],[54.6,29.2]]);
  function widok(w){ if(w==='sw'){var b=L.latLngBounds(D.map(function(d){return [d[0],d[1]];}));map.fitBounds(b,{padding:[30,30]});} else map.fitBounds(PL,{padding:[10,10]});
    [].forEach.call(document.querySelectorAll('.mp-widoki button'),function(b){b.classList.toggle('on',b.dataset.w===w);}); }
  /* grupowanie punktów z tego samego cmentarza */
  var grupy=[];
  D.forEach(function(d,i){var g=grupy.filter(function(x){return Math.abs(x.la-d[0])<.002&&Math.abs(x.lo-d[1])<.002;})[0];if(!g){g={la:d[0],lo:d[1],i:[]};grupy.push(g);}g.i.push(i);});
  function esc(t){return String(t).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
  function zdj(n){return n==1?'1 zdjęcie':(n%10>1&&n%10<5&&(n%100<12||n%100>14)?n+' zdjęcia':n+' zdjęć');}
  function wpis(i){var d=D[i];return '<div class="mp-pw">'+(d[4]?'<img src="'+esc(d[4])+'" alt="">':'')+'<div><b>'+esc(d[2])+'</b><span>'+esc(d[3])+'</span><a href="'+esc(d[5])+'"'+(d[7]?'':' target="_blank" rel="noopener"')+'>'+(d[7]?(d[6]?zdj(d[6]):'opis'):'na starej stronie')+' ›</a></div></div>';}
  var mk={};
  grupy.forEach(function(g){
    var n=g.i.length,r=window.innerWidth<=600?22:30,ic=L.divIcon({className:'mp-pin',html:'<span style="width:'+r+'px;height:'+r+'px;font-size:'+(r<30?12:14)+'px">'+(n>1?n:'†')+'</span>',iconSize:[r,r],iconAnchor:[r/2,r/2],popupAnchor:[0,-r/2]});
    var m=L.marker([g.la,g.lo],{icon:ic,title:D[g.i[0]][2],alt:D[g.i[0]][2]}).addTo(map).bindPopup('<div class="mp-pop">'+g.i.map(wpis).join('')+'</div>',{maxWidth:300,minWidth:240,autoPanPaddingTopLeft:[20,64],autoPanPaddingBottomRight:[20,20]});
    g.i.forEach(function(i){mk[i]=m;});
  });
  widok('pl');
  [].forEach.call(document.querySelectorAll('.mp-widoki button'),function(b){b.addEventListener('click',function(){widok(b.dataset.w);});});
  el.addEventListener('wheel',function(e){if(e.ctrlKey||e.metaKey){e.preventDefault();map.setZoom(map.getZoom()+(e.deltaY<0?.5:-.5));}},{passive:false});
  var akt=null;
  function pokaz(i){var m=mk[i];if(!m)return;var g=document.querySelector('.mp-grob[data-i="'+i+'"]'),k=g&&g.closest('.mp-kraj');if(k&&k.hasAttribute('data-zw')){k.removeAttribute('data-zw');k.querySelector('.mp-kraj-b').setAttribute('aria-expanded','true');}
    if(akt)akt.classList.remove('on');akt=document.querySelector('.mp-grob[data-i="'+i+'"]');if(akt)akt.classList.add('on');
    [].forEach.call(document.querySelectorAll('.mp-widoki button'),function(b){b.classList.remove('on');});
    map.flyTo(m.getLatLng(),Math.max(map.getZoom(),11),{duration:.9});setTimeout(function(){m.openPopup();},950);
    if(window.innerWidth<=900) el.scrollIntoView({behavior:'smooth',block:'center'});}
  [].forEach.call(document.querySelectorAll('.mp-pokaz'),function(b){b.addEventListener('click',function(){pokaz(+b.dataset.i);});});
  /* wyszukiwarka */
  var q=document.getElementById('mpQ'),brak=document.getElementById('mpBrak');
  function nrm(t){return t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l');}
  [].forEach.call(document.querySelectorAll('.mp-kraj-b'),function(b){b.addEventListener('click',function(){var k=b.closest('.mp-kraj'),zw=k.hasAttribute('data-zw');if(zw)k.removeAttribute('data-zw');else k.setAttribute('data-zw','');b.setAttribute('aria-expanded',zw?'true':'false');});});
  q.addEventListener('input',function(){var s=nrm(q.value.trim()).split(/\s+/).filter(Boolean),ile=0;document.getElementById('mpLista').classList.toggle('mp-szukam',s.length>0);
    [].forEach.call(document.querySelectorAll('.mp-grob'),function(g){var ok=s.every(function(w){return g.dataset.n.indexOf(w)>-1;});g.hidden=!ok;if(ok)ile++;});
    [].forEach.call(document.querySelectorAll('.mp-kraj'),function(k){k.hidden=!k.querySelector('.mp-grob:not([hidden])');});
    brak.hidden=ile>0;licz(ile);});
  var il=document.getElementById('mpIle');function licz(n){il.textContent=(n<D.length?n+' z ':'')+D.length+' miejsc · kliknij kraj, aby rozwinąć lub zwinąć listę';}licz(D.length);
  window.addEventListener('resize',function(){map.invalidateSize();});
})();
