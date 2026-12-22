/* Drzewo klanowe — wykres pokoleń: wyszukiwanie, zwijanie gałęzi, przesuwanie jak w mapach, przybliżanie.
   Dane: genealogia/drzewo-dane.json */
(function () {
var DK = document.getElementById('dkRamka');
if (!DK) return;
// Tryb wyboru osoby (okno na stronie narzedzia/podpisy.html): samo drzewo, a w karcie osoby przyciski „to ta osoba”
var WYBOR = new URLSearchParams(location.search).has('wybierz') && window.parent !== window;
if (WYBOR) document.body.classList.add('dk-wybor');
fetch(DK.getAttribute('data-dane')).then(function (r) { return r.json(); }).then(function (D) {
const L = D.linie, ON = [];
const W = 204, H = 84, GX = 28, GY = 8;
let k = 1;
const norm = s => (s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/ł/g,'l');
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const bb = s => esc(s).replace(/&lt;(\/?)b&gt;/g,'<$1b>');
const P = D.osoby.map(o => {
  let cz = o[5].split('|'), f = cz.shift(), m = f.match(/^(.*?)\s*(\*.*)$/), im = m?m[1]:f, dt = m?m[2]:'';
  if (!dt && cz[0] && /^\(.*\)\s*\*/.test(cz[0])) { const d = cz.shift().match(/^(\(.*?\))\s*(\*.*)$/); im += ' '+d[1]; dt = d[2]; }
  dt = dt.replace(/^\*\s*/,'').replace('†',' – †');
  return {id:o[0],rodz:o[1],lin:o[2],malz:o[3],pok:o[4],im:im.trim(),dt:dt.trim(),mz:cz.map(x=>x.trim()).filter(Boolean),dz:[],zw:false,s:norm(o[5].replace(/<\/?b>/g,''))};
});
P.forEach(o => { if (o.rodz>=0) P[o.rodz].dz.push(o); });
const KOR = P.filter(o => o.rodz<0);
const ile = o => o.dz.reduce((n,c)=>n+1+ile(c),0);
const siatka = document.getElementById('dkSiatka'), svg = document.getElementById('dkLin'), wn = document.getElementById('dkWn'), ramka = document.getElementById('dkRamka');
const maxPok = Math.max(...P.map(o=>o.pok));
const rzym = ['I','II','III','IV','V','VI','VII','VIII','IX'];
document.getElementById('dkPok').innerHTML = Array.from({length:maxPok+1},(_,i)=>`<span style="width:${W+GX}px;padding-left:${i?16:16}px">${rzym[i]} pokolenie</span>`).join('');

P.forEach(o => {
  const e = document.createElement('div');
  e.className = 'dk-os'; e.tabIndex = 0; e.setAttribute('role','button');
  e.style.setProperty('--k', L[o.lin].kolor); e.style.setProperty('--w', W+'px'); e.style.setProperty('--h', H+'px');
  e.innerHTML = `<b class="dk-im">${bb(o.im)}</b><span class="dk-dt">${esc(o.dt)}</span>` + (o.mz[0]?`<span class="dk-mz">∞ ${bb(o.mz[0].replace(/^\/?(\d?[mżp]\.|b\.ż\.)\s*/,'').replace(/\/$/,''))}${o.mz.length>1?' +'+(o.mz.length-1):''}</span>`:'') + (o.dz.length?`<span class="dk-zw" role="button" aria-label="Zwiń potomków">−</span>`:'');
  e.addEventListener('click', ev => {
    if (ev.target.classList.contains('dk-zw')) {
      ev.stopPropagation();
      const przed = o.e.getBoundingClientRect().top;
      przelacz(o); uklad();
      window.scrollBy(0, o.e.getBoundingClientRect().top - przed); // osoba zostaje w tym samym miejscu ekranu
    } else karta(o);
  });
  e.addEventListener('keydown', ev => { if (ev.key==='Enter') karta(o); });
  o.e = e; siatka.appendChild(e);
});
function przelacz(o, stan) {
  o.zw = stan===undefined ? !o.zw : stan;
  o.e.classList.toggle('dk-zwi', o.zw);
  const z = o.e.querySelector('.dk-zw'); if (z) z.textContent = o.zw ? '+'+ile(o) : '−';
}
function uklad() {
  let y = 0;
  const poloz = (o, vis) => {
    o.v = vis; o.x = o.pok*(W+GX)+12;
    const dz = (vis && !o.zw) ? o.dz : [];
    if (!dz.length) { o.y = y; y += H+GY; o.dz.forEach(c=>ukryj(c)); }
    else { const g = y; dz.forEach(c=>poloz(c,true)); o.y = g; }
  };
  const ukryj = o => { o.v = false; o.dz.forEach(ukryj); };
  KOR.forEach((r,i) => { if (i) y += 40; poloz(r,true); });
  P.forEach(o => { o.e.style.display = o.v?'':'none'; if (o.v) { o.e.style.left = o.x+'px'; o.e.style.top = (o.y+12)+'px'; } });
  const w = (maxPok+1)*(W+GX)+12, h = y+24;
  siatka.style.width = w+'px'; siatka.style.height = h+'px';
  svg.setAttribute('width',w); svg.setAttribute('height',h);
  svg.innerHTML = P.filter(o=>o.v&&!o.zw&&o.dz.length).map(o => o.dz.map(c => {
    const x1=o.x+W, y1=o.y+12+H/2, x2=c.x, y2=c.y+12+H/2, xm=x1+GX/2;
    const r = Math.min(8, Math.abs(y2-y1)/2), s = y2>y1?1:-1;
    const d = Math.abs(y2-y1)<1 ? `M${x1} ${y1}H${x2}` : `M${x1} ${y1}H${xm-r}Q${xm} ${y1} ${xm} ${y1+s*r}V${y2-s*r}Q${xm} ${y2} ${xm+r} ${y2}H${x2}`;
    return `<path data-c="${c.id}" d="${d}" stroke="${L[c.lin].kolor}"/>`;
  }).join('')).join('');
  if (wybrana) { const prz = []; let a = wybrana; while (a.rodz>=0) { a = P[a.rodz]; prz.unshift(a); } zaznacz(wybrana, prz); }
  skaluj();
}
function skaluj() {
  wn.style.transform = `scale(${k})`;
  const w = siatka.offsetWidth, h = siatka.offsetHeight + 44;
  wn.style.width = w+'px';
  ramka.style.height = (h*k)+'px';
  document.getElementById('dkZoom').textContent = Math.round(k*100)+'%';
}
function dopasuj() { k = innerWidth < 700 ? 0.75 : 0.9; }
function zoomDo(nowe, cx, cy) {
  // cx, cy: punkt na ekranie, który ma zostać w miejscu
  const r = ramka.getBoundingClientRect();
  if (cx === undefined) { cx = r.left + ramka.clientWidth/2; cy = Math.min(innerHeight, r.bottom)/2 + Math.max(0, r.top)/2; }
  nowe = Math.max(0.35, Math.min(1.6, nowe));
  const px = (ramka.scrollLeft + cx - r.left) / k, py = (cy - r.top) / k;
  k = nowe; skaluj();
  ramka.scrollLeft = px*k - (cx - r.left);
  const r2 = ramka.getBoundingClientRect();
  window.scrollBy(0, (r2.top + py*k) - cy);
}
document.getElementById('dkWiecej').onclick = () => zoomDo(+(k+0.1).toFixed(2));
document.getElementById('dkMniej').onclick = () => zoomDo(+(k-0.1).toFixed(2));

// Przesuwanie jak w mapach: mysz — przeciąganie z rozpędem; palce — natywne przewijanie; szczypanie — przybliżanie
let ciag = null, ruszyl = false, rozped = null;
const punkty = new Map();
ramka.addEventListener('pointerdown', e => {
  if (e.target.closest('.dk-zw')) return;
  cancelAnimationFrame(rozped);
  punkty.set(e.pointerId, {x:e.clientX, y:e.clientY});
  if (e.pointerType === 'mouse' && e.button === 0) {
    ciag = {x:e.clientX, y:e.clientY, t:performance.now(), vx:0, vy:0};
    ruszyl = false;
  }
  if (punkty.size === 2) { const [a,b] = [...punkty.values()]; szczyp = {d:Math.hypot(a.x-b.x,a.y-b.y), k}; }
});
let szczyp = null;
ramka.addEventListener('pointermove', e => {
  if (punkty.has(e.pointerId)) punkty.set(e.pointerId, {x:e.clientX, y:e.clientY});
  if (szczyp && punkty.size === 2) {
    const [a,b] = [...punkty.values()];
    zoomDo(szczyp.k * Math.hypot(a.x-b.x,a.y-b.y) / szczyp.d, (a.x+b.x)/2, (a.y+b.y)/2);
    return;
  }
  if (!ciag) return;
  const dx = e.clientX - ciag.x, dy = e.clientY - ciag.y, t = performance.now(), dt = Math.max(1, t - ciag.t);
  if (!ruszyl && Math.abs(dx) + Math.abs(dy) < 5) return;
  if (!ruszyl) { ruszyl = true; ramka.classList.add('dk-ciagnie'); ramka.setPointerCapture(e.pointerId); }
  ramka.scrollLeft -= dx; window.scrollBy(0, -dy);
  ciag.vx = 0.8*(dx/dt) + 0.2*ciag.vx; ciag.vy = 0.8*(dy/dt) + 0.2*ciag.vy;
  ciag.x = e.clientX; ciag.y = e.clientY; ciag.t = t;
});
function puscil(e) {
  punkty.delete(e.pointerId);
  if (punkty.size < 2) szczyp = null;
  if (!ciag) return;
  ramka.classList.remove('dk-ciagnie');
  if (ruszyl && performance.now() - ciag.t < 80) {
    let vx = ciag.vx*16, vy = ciag.vy*16;
    const leci = () => {
      vx *= 0.94; vy *= 0.94;
      ramka.scrollLeft -= vx; window.scrollBy(0, -vy);
      if (Math.abs(vx) + Math.abs(vy) > 0.4) rozped = requestAnimationFrame(leci);
    };
    rozped = requestAnimationFrame(leci);
  }
  ciag = null;
  setTimeout(() => { ruszyl = false; }, 0);
}
ramka.addEventListener('pointerup', puscil);
ramka.addEventListener('pointercancel', puscil);
ramka.addEventListener('click', e => { if (ruszyl) { e.stopPropagation(); e.preventDefault(); } }, true);
// szczypanie na gładziku (przeglądarka zgłasza je jako kółko z Ctrl) i Ctrl + kółko myszy
ramka.addEventListener('wheel', e => {
  if (!e.ctrlKey && !e.metaKey) return;
  e.preventDefault();
  zoomDo(k * Math.exp(-Math.max(-40, Math.min(40, e.deltaY)) * 0.006), e.clientX, e.clientY);
}, {passive:false});
// Safari na Macu: gest szczypania
let gk = null;
ramka.addEventListener('gesturestart', e => { e.preventDefault(); gk = k; });
ramka.addEventListener('gesturechange', e => { e.preventDefault(); zoomDo(gk * e.scale, e.clientX, e.clientY); });
const zwBtn = document.getElementById('dkZwin'); let zwiniete = false;
zwBtn.onclick = () => { zwiniete = !zwiniete; P.forEach(o => { if (o.dz.length) przelacz(o, zwiniete && o.pok>=2); }); zwBtn.textContent = zwiniete ? 'Rozwiń wszystko' : 'Zwiń do 3 pokoleń'; uklad(); };

// linie rodu
const ln = document.getElementById('dkLinie');
Object.entries(L).filter(([k])=>k!=='s').forEach(([kl,v]) => {
  const b = document.createElement('button'); b.className = 'dk-chip';
  b.innerHTML = `<span class="dk-kr" style="background:${v.kolor}"></span>${esc(v.nazwa)}`;
  b.onclick = () => { const o = P.filter(p=>p.lin===kl).sort((a,c)=>a.pok-c.pok)[0]; pokaz(o,false); };
  ln.appendChild(b);
});

// karta osoby
const K = document.getElementById('dkKarta');
function karta(o) {
  const prz = []; let q = o; while (q.rodz>=0) { q = P[q.rodz]; prz.unshift(q); }
  K.innerHTML = `<button class="dk-x" aria-label="Zamknij">×</button><span class="dk-ln"><span class="dk-kr" style="background:${L[o.lin].kolor}"></span>${esc(L[o.lin].nazwa)} · ${rzym[o.pok]} pokolenie</span><h2>${bb(o.im)}</h2><div style="color:var(--sep)">${esc(o.dt.replace('–','·'))}</div>`
   + (o.mz.length?`<ul class="dk-mzl">${o.mz.map(m=>`<li>${bb(m.replace(/^\//,'').replace(/\/$/,''))}</li>`).join('')}</ul>`:'')
   + (o.malz?`<p style="font-size:13px;color:var(--sep);margin:8px 0 0">Dziecko z ${o.malz}. małżeństwa rodzica</p>`:'')
   + (prz.length?`<h3>Przodkowie</h3><ul>${prz.map(a=>`<li><a data-id="${a.id}">${bb(a.im)}</a></li>`).join('')}</ul>`:'')
   + (o.dz.length?`<h3>Dzieci (${o.dz.length})</h3><ul>${o.dz.map(c=>`<li><a data-id="${c.id}">${bb(c.im)}</a> <small style="color:var(--sep)">${esc(c.dt)}</small></li>`).join('')}</ul>`:'');
  if (WYBOR) przyciskiWyboru(o, prz);
  K.hidden = false;
  K.querySelector('.dk-x').onclick = () => { K.hidden = true; odznacz(); };
  K.querySelectorAll('a[data-id]').forEach(a => a.onclick = () => pokaz(P[a.dataset.id], true));
  zaznacz(o, prz);
}
// tryb wyboru: osoba z drzewa, jej małżonek albo ktoś z jej rodziny, kogo na drzewie jeszcze nie ma
function przyciskiWyboru(o, prz) {
  const czyste = s => s.replace(/<\/?b>/g,'').trim();
  const mz = o.mz.map(m => czyste(m.replace(/^\//,'').replace(/\/$/,'').replace(/^(\d?[mżp]\.|b\.ż\.)\s*/,'').replace(/\s*\*.*$/,''))).filter(m => /[a-ząćęłńóśźż]{2}/i.test(m));
  const op = [{kto:'osoba', nazwa:czyste(o.im), t:'Tak, to ta osoba'}]
    .concat(mz.map(m => ({kto:'malzonek', nazwa:m, t:'To małżonek: ' + m})), {kto:'rodzina', nazwa:czyste(o.im), t:'Ktoś z tej rodziny, kogo nie ma na drzewie'});
  const d = document.createElement('div'); d.className = 'dk-wyb';
  d.innerHTML = op.map((x,i) => `<button type="button" class="${i ? '' : 'dk-wyb-g'}">${esc(x.t)}</button>`).join('');
  d.querySelectorAll('button').forEach((b,i) => b.onclick = () => parent.postMessage({typ:'drzewo-wybor', id:o.id, kto:op[i].kto, nazwa:op[i].nazwa, galaz:L[o.lin].nazwa}, location.origin));
  K.querySelector('h2').nextElementSibling.after(d);
}
function pokaz(o, otworz) {
  let q = o, zm = false; while (q.rodz>=0) { q = P[q.rodz]; if (q.zw) { przelacz(q,false); zm = true; } }
  if (zm) uklad();
  const r = ramka.getBoundingClientRect();
  ramka.scrollLeft = Math.max(0, o.x*k - ramka.clientWidth/2 + W*k/2);
  const celY = innerWidth < 700 ? innerHeight*0.36 : innerHeight/2;
  window.scrollTo({top: window.scrollY + r.top + (o.y+56)*k - celY, behavior:'smooth'});
  if (otworz!==false) karta(o); else { const prz = []; let a = o; while (a.rodz>=0) { a = P[a.rodz]; prz.unshift(a); } zaznacz(o, prz); }
}
// Zaznaczenie osoby: jej linia (przodkowie i łączące ich kreski) w złocie, reszta przygaszona, pasek „Jesteś tu”
var wybrana = null;
const SC = document.getElementById('dkSciezka');
function zaznacz(o, prz) {
  wybrana = o;
  P.forEach(p => p.e.classList.remove('dk-hl','dk-przodek'));
  o.e.classList.add('dk-hl'); prz.forEach(a => a.e.classList.add('dk-przodek'));
  ramka.classList.add('dk-zazn');
  const naSciezce = new Set(prz.map(a=>a.id).concat(o.id));
  svg.querySelectorAll('path').forEach(pth => pth.classList.toggle('dk-sc', naSciezce.has(+pth.dataset.c)));
  if (SC) {
    SC.innerHTML = '<span class="dk-sc-tyt">Jesteś tu:</span>' + prz.concat(o).map((a,i,arr) => `<button type="button" class="dk-sc-os${i===arr.length-1?' dk-sc-ja':''}" data-id="${a.id}"><span class="dk-kr" style="background:${L[a.lin].kolor}"></span>${bb(a.im)}</button>`).join('<span class="dk-sc-strz" aria-hidden="true">›</span>') + '<button type="button" class="dk-sc-x" aria-label="Wyczyść zaznaczenie">×</button>';
    SC.hidden = false;
    SC.querySelectorAll('[data-id]').forEach(b => b.onclick = () => pokaz(P[b.dataset.id], true));
    SC.querySelector('.dk-sc-x').onclick = () => { K.hidden = true; odznacz(); };
    SC.scrollLeft = SC.scrollWidth;
  }
}
function odznacz() {
  wybrana = null;
  P.forEach(p => p.e.classList.remove('dk-hl','dk-przodek'));
  ramka.classList.remove('dk-zazn');
  svg.querySelectorAll('path.dk-sc').forEach(pth => pth.classList.remove('dk-sc'));
  if (SC) SC.hidden = true;
}

// wyszukiwarka
const q = document.getElementById('dkSzukaj'), pd = document.getElementById('dkPodp'); let tr = [], ak = -1;
q.addEventListener('input', () => {
  const s = norm(q.value.trim()).split(/\s+/).filter(Boolean); ak = -1;
  if (!s.length || q.value.trim().length<2) { pd.hidden = true; return; }
  tr = P.filter(o => s.every(w => o.s.includes(w)));
  if (WYBOR) {
    // Kowalska znajdzie też męża Kowalskiego; gdy nic nie pasuje w całości, wystarczy dowolne słowo
    const rdz = s.filter(w => w.length > 2).map(w => w.length > 4 ? w.replace(/[aiey]$/,'') : w);
    if (!tr.length) tr = P.filter(o => rdz.length && rdz.every(w => o.s.includes(w)));
    if (!tr.length) tr = P.map(o => [rdz.filter(w => o.s.includes(w)).length, o]).filter(x => x[0]).sort((a,b) => b[0]-a[0]).map(x => x[1]);
  }
  tr = tr.slice(0, WYBOR ? 30 : 12);
  pd.innerHTML = tr.length ? tr.map((o,i)=>`<li data-i="${i}"><span class="dk-kr" style="background:${L[o.lin].kolor}"></span><span><strong>${bb(o.im)}</strong> <small>${esc(o.dt)}</small>${o.mz[0]?'<br><small>'+bb(o.mz[0])+'</small>':''}</span></li>`).join('') : '<li><small>Nie znaleziono — spróbuj samego nazwiska</small></li>';
  pd.hidden = false;
  pd.querySelectorAll('li[data-i]').forEach(li => li.onmousedown = e => { e.preventDefault(); wybierz(tr[li.dataset.i]); });
});
q.addEventListener('keydown', e => {
  const li = pd.querySelectorAll('li[data-i]');
  if (e.key==='ArrowDown') { e.preventDefault(); ak = Math.min(li.length-1, ak+1); }
  else if (e.key==='ArrowUp') { e.preventDefault(); ak = Math.max(0, ak-1); }
  else if (e.key==='Enter') { e.preventDefault(); if (tr[Math.max(0,ak)]) wybierz(tr[Math.max(0,ak)]); return; }
  else if (e.key==='Escape') { pd.hidden = true; return; }
  li.forEach((x,i)=>x.classList.toggle('on', i===ak));
});
q.addEventListener('blur', () => setTimeout(()=>pd.hidden = true, 150));
function wybierz(o) { pd.hidden = true; q.value = o.im.replace(/<\/?b>/g,''); pokaz(o, true); }

uklad(); dopasuj(); skaluj();
addEventListener('resize', () => skaluj());
var cel = new URLSearchParams(location.search).get('osoba');
if (cel && P[cel]) setTimeout(function () { pokaz(P[cel], true); }, 200);
if (WYBOR) {
  ramka.addEventListener('pointerdown', () => { pd.hidden = true; });
  addEventListener('message', e => {
    if (e.origin !== location.origin || e.source !== parent || !e.data || e.data.typ !== 'drzewo-szukaj') return;
    const naZdjeciu = new Set((e.data.zajete || []).map(Number));
    P.forEach(o => o.e.classList.toggle('dk-zaj', naZdjeciu.has(o.id)));
    K.hidden = true; odznacz(); pd.hidden = true; skaluj();
    q.value = e.data.tekst || '';
    const o = P[e.data.osoba];
    if (o) pokaz(o, true); else if (q.value) q.dispatchEvent(new Event('input'));
  });
  parent.postMessage({typ:'drzewo-gotowe'}, location.origin);
}
}).catch(function () { DK.insertAdjacentHTML('afterbegin', '<p style="padding:24px;color:#7a6548">Nie udało się wczytać drzewa.</p>'); });
})();
