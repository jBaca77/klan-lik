/* Oś czasu pamięci — okresy, wyszukiwarka, powiększanie zdjęć (generowane: tools/os_pamieci.py) */
(function(){
  var oki=[].slice.call(document.querySelectorAll('.op-ok')); if(!oki.length) return;
  var karty=[].slice.call(document.querySelectorAll('.op-karta')),q=document.getElementById('opQ'),tyt=document.getElementById('opTyt'),brak=document.getElementById('opBrak'),dalej=document.getElementById('opDalej');
  var akt=oki[oki.length-1].dataset.ok;
  function nrm(t){return t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l');}
  function pokaz(){
    var s=nrm(q.value.trim()).split(/\s+/).filter(Boolean),ile=0;
    karty.forEach(function(k){var ok=s.length?s.every(function(w){return k.dataset.n.indexOf(w)>-1;}):k.dataset.ok===akt;k.hidden=!ok;if(ok)ile++;});
    oki.forEach(function(b){var on=!s.length&&b.dataset.ok===akt;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);if(on){var r=b.parentNode;r.scrollLeft=b.offsetLeft-r.clientWidth/2+b.offsetWidth/2;}});
    var bt=oki.filter(function(b){return b.dataset.ok===akt;})[0];
    tyt.textContent=s.length?('Wyniki wyszukiwania · '+ile):bt.textContent;
    brak.hidden=ile>0;
    var i=oki.indexOf(bt);dalej.innerHTML='';
    if(!s.length){
      if(i>0){var p=document.createElement('button');p.type='button';p.className='mj-btn';p.textContent='‹ '+oki[i-1].textContent;p.onclick=function(){wybierz(oki[i-1].dataset.ok,1);};dalej.appendChild(p);}
      if(i<oki.length-1){var n=document.createElement('button');n.type='button';n.className='mj-btn';n.textContent=oki[i+1].textContent+' ›';n.onclick=function(){wybierz(oki[i+1].dataset.ok,1);};dalej.appendChild(n);}
    }
  }
  function wybierz(o,przewin){akt=o;q.value='';pokaz();try{history.replaceState(null,'','#okres-'+o);}catch(e){}
    if(przewin){var p=document.getElementById('opPasek');window.scrollTo({top:tyt.getBoundingClientRect().top+window.scrollY-p.offsetHeight-30,behavior:'smooth'});}}
  oki.forEach(function(b){b.addEventListener('click',function(){wybierz(b.dataset.ok);});});
  q.addEventListener('input',pokaz);
  /* przewijany pasek okresów: przeciąganie, kółko, strzałki */
  var r=document.getElementById('opOki'),w=r.parentNode,sl=w.querySelector('.op-str-l'),sp=w.querySelector('.op-str-p');
  function brzegi(){var m=r.scrollWidth-r.clientWidth;w.classList.toggle('op-l',r.scrollLeft>2);w.classList.toggle('op-p',r.scrollLeft<m-2);}
  r.addEventListener('scroll',brzegi);window.addEventListener('resize',brzegi);
  sl.onclick=function(){r.scrollBy({left:-r.clientWidth*.7,behavior:'smooth'});};
  sp.onclick=function(){r.scrollBy({left:r.clientWidth*.7,behavior:'smooth'});};
  r.addEventListener('wheel',function(e){if(r.scrollWidth<=r.clientWidth)return;if(Math.abs(e.deltaY)>Math.abs(e.deltaX)){e.preventDefault();r.scrollLeft+=e.deltaY;}},{passive:false});
  var dr=null,ruch=false;
  r.addEventListener('pointerdown',function(e){if(e.pointerType!=='mouse')return;dr={x:e.clientX,l:r.scrollLeft};ruch=false;});
  window.addEventListener('pointermove',function(e){if(!dr)return;var d=e.clientX-dr.x;if(Math.abs(d)>4){ruch=true;r.classList.add('op-ciag');}if(ruch)r.scrollLeft=dr.l-d;});
  window.addEventListener('pointerup',function(){dr=null;setTimeout(function(){r.classList.remove('op-ciag');ruch=false;},0);});
  r.addEventListener('click',function(e){if(ruch){e.stopPropagation();e.preventDefault();}},true);
  setTimeout(brzegi,50);
  var h=location.hash.match(/okres-(\d{4})/); if(h&&oki.some(function(b){return b.dataset.ok===h[1];})){akt=h[1];}
  pokaz();
  /* powiększenie zdjęcia */
  var ov=null,ost=null;
  function zamknij(){if(!ov)return;ov.remove();ov=null;document.removeEventListener('keydown',kl);if(ost)ost.focus();}
  function kl(e){if(e.key==='Escape')zamknij();}
  [].forEach.call(document.querySelectorAll('.op-fot'),function(k){k.addEventListener('click',function(){
    ost=k;var kar=k.parentNode;ov=document.createElement('div');ov.className='op-lb';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-label',k.dataset.imie);ov.style.setProperty('--k',kar.style.getPropertyValue('--k'));
    ov.innerHTML='<figure><span class="op-lb-ramka"><img alt=""></span><figcaption><b></b><i></i></figcaption></figure><button type="button" class="op-lb-x" aria-label="Zamknij">×</button>';
    ov.querySelector('img').src=k.dataset.foto;ov.querySelector('b').textContent=k.dataset.imie;ov.querySelector('i').textContent=k.dataset.lata;
    var a=kar.querySelector('a.op-tx');if(a){var l=document.createElement('a');l.className='op-lb-dr';l.href=a.href;l.textContent='Pokaż w drzewie klanowym ›';ov.querySelector('figcaption').appendChild(l);}
    ov.addEventListener('click',function(e){if(e.target===ov||e.target.closest('.op-lb-x'))zamknij();});
    document.body.appendChild(ov);document.addEventListener('keydown',kl);ov.querySelector('.op-lb-x').focus();});});
})();
