/* Drzewo Kraińskich — zestawienie XV pokoleń z Krainki Kraińskich h. Jelita (Antoni Kraiński, 1950).
   Dane: genealogia/drzewo-krainskich-dane.json */
(function () {
var DK = document.getElementById('dkRamka');
if (!DK) return;
fetch(DK.getAttribute('data-dane')).then(function (r) { return r.json(); }).then(function (D) {
const DOK = id => '../archiwum/archiwum.html?doc=' + id;
const W = 208, H = 56, GX = 26, GY = 6;
let k = 1;
const norm = s => (s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/ł/g,'l');
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const bb = s => esc(s).replace(/&lt;(\/?)b&gt;/g,'<$1b>');
const czyste = s => s.replace(/<\/?b>/g,'');
const GALEZ = D.galezie;
const START = {}; Object.entries(GALEZ).forEach(([k,v]) => v.od.forEach(i => START[i] = k));
const rzym = ['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV','XV','XVI'];
const P = [], BY = {};
D.osoby.forEach(o => {
  const p = Object.assign({dz:[],zw:false}, o);
  p.opis = p.opis||[];
  p.doki = [...new Set([...(p.opis), ...(p.malz?p.malz.opis:[]), ...(p.wspolne||[])].flatMap(l=>l.d||[]))];
  p.niep = !!(p.n || p.niepewny_rodzic || p.opis.some(l=>l.n) || (p.malz&&(p.malz.n||p.malz.opis.some(l=>l.n))));
  p.s = norm(czyste([p.imie, p.malz?p.malz.imie:'', ...p.opis.map(l=>l.t), ...(p.malz?p.malz.opis.map(l=>l.t):[])].join(' ')));
  P.push(p); BY[p.id] = p;
});
P.forEach(o => { if (o.rodzic>=0) BY[o.rodzic].dz.push(o); });
P.forEach(o => { let q = o; while (q && !(q.id in START)) q = BY[q.rodzic]; o.lin = q ? START[q.id] : 'o'; });
const KOR = P.filter(o => o.rodzic<0);
const ile = o => o.dz.reduce((n,c)=>n+1+ile(c),0);
// krótkie daty: „ur. 1757 · † 1819”
function daty(o) {
  const lata = t => t.match(/\b1[5-9]\d\d\b/g)||[];
  let u = o.opis.find(l=>/^(ur|chrz)\./.test(l.t)), z = o.opis.find(l=>/^(zm\.|zmarł)/.test(l.t)), out = [];
  if (u && lata(u.t).length) out.push((/^chrz/.test(u.t)?'chrz. ':'ur. ') + (/ok\./.test(u.t)?'ok. ':'') + lata(u.t)[0]);
  if (z) { const y = lata(z.t); if (y.length) out.push('† ' + (/między/.test(z.t)?y.join('/'):(/przed/.test(z.t)?'przed ':/\bpo\b/.test(z.t)?'po ':'') + y[y.length-1])); }
  return out.join(' · ');
}
const DATOWE = /^(ur|chrz|zm|zmarł|poch|śl|metr|cer)(\.|\s|$)/;
const rola = o => { const l = o.opis.find(l=>!DATOWE.test(l.t)); return l ? l.t : ''; };

const ODS = document.createElement('div'); ODS.className = 'dk-odstep'; document.getElementById('dkRamka').appendChild(ODS);
const K = document.getElementById('dkKarta');
const siatka = document.getElementById('dkSiatka'), svg = document.getElementById('dkLin'), wn = document.getElementById('dkWn'), ramka = document.getElementById('dkRamka');
const maxPok = Math.max(...P.map(o=>o.pok));
const okres = i => { const y = P.filter(o=>o.pok===i).flatMap(o=>o.opis.map(l=>l.t)).join(' ').match(/\b1[6-9]\d\d\b/g)||[]; return y.length?(Math.min(...y)===Math.max(...y)?String(y[0]):Math.min(...y)+'–'+Math.max(...y)):''; };
document.getElementById('dkPok').innerHTML = Array.from({length:maxPok+1},(_,i)=>`<span style="width:${W+GX}px;padding-left:22px">${rzym[i]} pokolenie<em>${okres(i)}</em></span>`).join('');
const IKD = '<svg width="10" height="12" viewBox="0 0 12 14" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M1.5 1.5h6l3 3v8h-9z"/></svg>';

P.forEach(o => {
  const e = document.createElement('div');
  e.className = 'dk-os' + (o.pusta?' dk-pusta':'') + (o.n?' dk-niepew':''); e.tabIndex = 0; e.setAttribute('role','button');
  if (!o.pusta) e.title = [czyste(o.imie), daty(o), rola(o), o.malz ? czyste(o.malz.imie) : ''].filter(Boolean).join('\n');
  e.style.setProperty('--k', GALEZ[o.lin].kolor); e.style.setProperty('--w', W+'px'); e.style.setProperty('--h', H+'px');
  const mz = o.malz ? czyste(o.malz.imie).replace(/^(ż|m)\.?\s*/,'') : '';
  e.innerHTML = o.pusta ? `<b class="dk-im">?</b><span class="dk-dt">rodzic nieustalony</span>` :
    `<span class="dk-zn">${o.dop?'<span class="dk-dq" title="Dopisek ręczny na tablicy"></span>':''}${o.niep?'<span class="dk-nq" title="Odczyt niepewny — do sprawdzenia"></span>':''}</span>`
    + `<b class="dk-im">${bb(o.imie)}</b><span class="dk-dt">${esc([daty(o), mz ? '∞ ' + mz : ''].filter(Boolean).join(' · '))}</span>`
    + (o.dz.length?`<span class="dk-zw" role="button" aria-label="Zwiń potomków">−</span>`:'');
  e.addEventListener('click', ev => {
    if (ev.target.classList.contains('dk-zw')) {
      ev.stopPropagation();
      const przed = o.e.getBoundingClientRect().top;
      przelacz(o); uklad();
      window.scrollBy(0, o.e.getBoundingClientRect().top - przed);
    } else if (!o.pusta) karta(o);
  });
  e.addEventListener('keydown', ev => { if (ev.key==='Enter' && !o.pusta) karta(o); });
  o.e = e; siatka.appendChild(e);
});
function przelacz(o, stan) {
  o.zw = stan===undefined ? !o.zw : stan;
  o.e.classList.toggle('dk-zwi', o.zw);
  const z = o.e.querySelector('.dk-zw'); if (z) z.textContent = o.zw ? '+'+ile(o) : '−';
}
let wybrany = null;
function uklad() {
  let y = 0;
  const ukryj = o => { o.v = false; o.dz.forEach(ukryj); };
  const poloz = (o, vis) => {
    o.v = vis; o.x = o.pok*(W+GX)+16;
    const dz = (vis && !o.zw) ? o.dz : [];
    if (!dz.length) { o.y = y; y += H+GY; o.dz.forEach(ukryj); }
    else { const g = y; dz.forEach(c=>poloz(c,true)); o.y = g; }
  };
  KOR.forEach((r,i) => { if (i) y += 40; poloz(r,true); });
  P.forEach(o => { o.e.style.display = o.v?'':'none'; if (o.v) { o.e.style.left = o.x+'px'; o.e.style.top = (o.y+16)+'px'; } });
  const w = (maxPok+1)*(W+GX)+16, h = y+30;
  siatka.style.width = w+'px'; siatka.style.height = h+'px';
  svg.setAttribute('width',w); svg.setAttribute('height',h);
  svg.innerHTML = P.filter(o=>o.v&&!o.zw&&o.dz.length).map(o => o.dz.map(c => {
    const x1=o.x+W, y1=o.y+16+H/2, x2=c.x, y2=c.y+16+H/2, xm=x1+GX/2;
    const r = Math.min(8, Math.abs(y2-y1)/2), s = y2>y1?1:-1;
    const d = Math.abs(y2-y1)<1 ? `M${x1} ${y1}H${x2}` : `M${x1} ${y1}H${xm-r}Q${xm} ${y1} ${xm} ${y1+s*r}V${y2-s*r}Q${xm} ${y2} ${xm+r} ${y2}H${x2}`;
    return `<path d="${d}" data-c="${c.id}" stroke="${GALEZ[c.lin].kolor}"${(c.pusta||o.pusta)?' class="dk-niep"':''}/>`;
  }).join('')).join('');
  skaluj();
  if (wybrany) zaznacz(wybrany);
}
function skaluj() {
  wn.style.transform = `scale(${k})`;
  wn.style.width = siatka.offsetWidth+'px';
  ramka.style.height = ((siatka.offsetHeight + 44)*k)+'px';
  document.getElementById('dkZoom').textContent = Math.round(k*100)+'%';
  // miejsce po prawej, żeby karta osoby nie zasłaniała ostatnich pokoleń
  ODS.style.left = (siatka.offsetWidth*k + (!K.hidden && innerWidth>=700 ? 430 : 0)) + 'px';
}
function dopasuj() { k = innerWidth < 700 ? 0.75 : 0.9; }
function zoomDo(nowe, cx, cy) {
  const r = ramka.getBoundingClientRect();
  if (cx === undefined) { cx = r.left + ramka.clientWidth/2; cy = Math.min(innerHeight, r.bottom)/2 + Math.max(0, r.top)/2; }
  nowe = Math.max(0.35, Math.min(1.6, nowe));
  const px = (ramka.scrollLeft + cx - r.left) / k, py = (cy - r.top) / k;
  k = nowe; skaluj();
  ramka.scrollLeft = px*k - (cx - r.left);
  window.scrollBy(0, (ramka.getBoundingClientRect().top + py*k) - cy);
}
document.getElementById('dkWiecej').onclick = () => zoomDo(+(k+0.1).toFixed(2));
document.getElementById('dkMniej').onclick = () => zoomDo(+(k-0.1).toFixed(2));

// przesuwanie jak w mapach
let ciag = null, ruszyl = false, rozped = null, szczyp = null;
const punkty = new Map();
ramka.addEventListener('pointerdown', e => {
  if (e.target.closest('.dk-zw')) return;
  cancelAnimationFrame(rozped);
  punkty.set(e.pointerId, {x:e.clientX, y:e.clientY});
  if (e.pointerType === 'mouse' && e.button === 0) { ciag = {x:e.clientX, y:e.clientY, t:performance.now(), vx:0, vy:0}; ruszyl = false; }
  if (punkty.size === 2) { const [a,b] = [...punkty.values()]; szczyp = {d:Math.hypot(a.x-b.x,a.y-b.y), k}; }
});
ramka.addEventListener('pointermove', e => {
  if (punkty.has(e.pointerId)) punkty.set(e.pointerId, {x:e.clientX, y:e.clientY});
  if (szczyp && punkty.size === 2) { const [a,b] = [...punkty.values()]; zoomDo(szczyp.k * Math.hypot(a.x-b.x,a.y-b.y) / szczyp.d, (a.x+b.x)/2, (a.y+b.y)/2); return; }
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
    const leci = () => { vx *= 0.94; vy *= 0.94; ramka.scrollLeft -= vx; window.scrollBy(0, -vy); if (Math.abs(vx) + Math.abs(vy) > 0.4) rozped = requestAnimationFrame(leci); };
    rozped = requestAnimationFrame(leci);
  }
  ciag = null;
  setTimeout(() => { ruszyl = false; }, 0);
}
ramka.addEventListener('pointerup', puscil);
ramka.addEventListener('pointercancel', puscil);
ramka.addEventListener('click', e => { if (ruszyl) { e.stopPropagation(); e.preventDefault(); } }, true);
ramka.addEventListener('wheel', e => {
  if (!e.ctrlKey && !e.metaKey) return;
  e.preventDefault();
  zoomDo(k * Math.exp(-Math.max(-40, Math.min(40, e.deltaY)) * 0.006), e.clientX, e.clientY);
}, {passive:false});
let gk = null;
ramka.addEventListener('gesturestart', e => { e.preventDefault(); gk = k; });
ramka.addEventListener('gesturechange', e => { e.preventDefault(); zoomDo(gk * e.scale, e.clientX, e.clientY); });
const zwBtn = document.getElementById('dkZwin'); let zwiniete = false;
zwBtn.onclick = () => { if (tryb === 'lista') { listaPelna = !listaPelna; rozwinDo(listaPelna ? 99 : ZW); zwBtn.textContent = listaPelna ? 'Zwiń gałęzie' : 'Rozwiń wszystko'; return; } zwiniete = !zwiniete; P.forEach(o => { if (o.dz.length) przelacz(o, zwiniete && o.pok>=ZW); }); zwBtn.textContent = zwiniete ? 'Rozwiń wszystko' : 'Zwiń gałęzie'; uklad(); };

// gałęzie
const ln = document.getElementById('dkLinie');
Object.entries(GALEZ).forEach(([kl,v]) => {
  const b = document.createElement('button'); b.className = 'dk-chip';
  b.innerHTML = `<span class="dk-kr" style="background:${v.kolor}"></span>${esc(v.nazwa)}`;
  b.onclick = () => { const o = P.filter(p=>p.lin===kl && !p.pusta).sort((a,c)=>a.pok-c.pok)[0]; pokaz(o,true); };
  ln.appendChild(b);
});

// zaznaczenie linii przodków + „Jesteś tu”
const SC = document.getElementById('dkSciezka');
const przodkowie = o => { const a = []; let q = o; while (q.rodzic>=0) { q = BY[q.rodzic]; a.unshift(q); } return a; };
function zaznacz(o) {
  wybrany = o; const prz = przodkowie(o);
  P.forEach(p=>p.e.classList.remove('dk-hl','dk-przodek'));
  o.e.classList.add('dk-hl'); prz.forEach(a=>a.e.classList.add('dk-przodek'));
  ramka.classList.add('dk-zazn');
  const ids = new Set([o, ...prz].map(p=>String(p.id)));
  svg.querySelectorAll('path').forEach(p => p.classList.toggle('dk-sc', ids.has(p.dataset.c)));
  SC.innerHTML = '<span class="dk-sc-tyt">Jesteś tu:</span>' + [...prz.filter(a=>!a.pusta), o].map(a => `<button type="button" class="dk-sc-os${a===o?' dk-sc-ja':''}" data-id="${a.id}"><span class="dk-kr" style="background:${GALEZ[a.lin].kolor}"></span>${esc((w => w.length>1 ? w[0]+' '+w[w.length-1] : w[0])(czyste(a.imie).split(' ')))}</button>`).join('<span class="dk-sc-strz" aria-hidden="true">›</span>') + '<button type="button" class="dk-sc-x" aria-label="Wyczyść zaznaczenie">×</button>';
  SC.hidden = false;
  SC.querySelectorAll('[data-id]').forEach(b => b.onclick = () => pokaz(BY[b.dataset.id], true));
  SC.querySelector('.dk-sc-x').onclick = () => { K.hidden = true; document.body.classList.remove('dk-zkarta'); odznacz(); skaluj(); };
  SC.scrollLeft = SC.scrollWidth;
}
function odznacz() { wybrany = null; P.forEach(p=>p.e.classList.remove('dk-hl','dk-przodek')); ramka.classList.remove('dk-zazn'); svg.querySelectorAll('.dk-sc').forEach(p=>p.classList.remove('dk-sc')); SC.hidden = true; }

// karta osoby
const linia = l => `<li${l.n?' class="dk-n" title="Informacja do weryfikacji"':''}>${bb(l.t)}${(l.d||[]).map(d=>`<a class="dk-dok" href="${DOK(d)}" target="_blank" rel="noopener">${IKD} dokument</a>`).join('')}</li>`;
function karta(o) {
  const prz = przodkowie(o).filter(a=>!a.pusta);
  K.innerHTML = `<button class="dk-x" aria-label="Zamknij">×</button><span class="dk-ln"><span class="dk-kr" style="background:${GALEZ[o.lin].kolor}"></span>${esc(GALEZ[o.lin].nazwa)} · ${rzym[o.pok]} pokolenie</span>`
   + `<h2${o.n?' class="dk-n"':''}>${bb(o.imie)}</h2>` + (o.herb?`<div class="dk-herb">herbu Łada</div>`:'')
   + (o.opis.length?`<ul class="dk-op">${o.opis.map(linia).join('')}</ul>`:'')
   + (o.malz?`<div class="dk-mzl"><strong${o.malz.n?' class="dk-n"':''}>${bb(o.malz.imie)}</strong>${o.malz.opis.length?`<ul class="dk-op">${o.malz.opis.map(linia).join('')}</ul>`:''}</div>`:'')
   + (o.wspolne?`<h3>Razem</h3><ul class="dk-op">${o.wspolne.map(linia).join('')}</ul>`:'')
   + (o.zdjecie?`<figure class="dk-podpis"><img src="../img/genealogia/${o.zdjecie}" alt="Podpisy Antoniego i Zofii Ewy Ładomirskich"><figcaption>Własnoręczne podpisy, 1726</figcaption></figure>`:'')
   + (o.n?`<div class="dk-uw">Odczyt tej pozycji ze skanu jest niepewny (nieczytelne pismo albo niejasne powiązanie) — do sprawdzenia.</div>`:'')
   + (o.dop?`<div class="dk-dp">Dopisane ręcznie na tablicy po 1950 r.</div>`:'')
   + (prz.length?`<h3>Przodkowie</h3><ul>${prz.map(a=>`<li><a data-id="${a.id}">${bb(a.imie)}</a></li>`).join('')}</ul>`:'')
   + (o.dz.length?`<h3>Dzieci (${o.dz.length})</h3><ul>${o.dz.map(c=>`<li><a data-id="${c.id}">${bb(c.imie)}</a> <small style="color:var(--sep)">${esc(daty(c))}</small></li>`).join('')}</ul>`:'');
  K.hidden = false; K.scrollTop = 0; document.body.classList.add('dk-zkarta'); skaluj();
  K.querySelector('.dk-x').onclick = () => { K.hidden = true; document.body.classList.remove('dk-zkarta'); odznacz(); skaluj(); };
  K.querySelectorAll('a[data-id]').forEach(a => a.onclick = () => pokaz(BY[a.dataset.id], true));
  zaznacz(o);
}
function pokaz(o, otworz) {
  if (tryb === 'lista') {
    przodkowie(o).forEach(a => rozwin(a, true));
    if (otworz !== false) karta(o);
    zazLista(o);
    if (o.lr) o.lr.scrollIntoView({block: innerWidth < 700 ? 'start' : 'center', behavior: 'smooth'});
    return;
  }
  let q = o, zm = false; while (q.rodzic>=0) { q = BY[q.rodzic]; if (q.zw) { przelacz(q,false); zm = true; } }
  if (zm) uklad();
  const r = ramka.getBoundingClientRect();
  const sz = ramka.clientWidth - (innerWidth>=700 && otworz!==false ? 430 : 0);
  if (otworz!==false) karta(o);
  ramka.scrollLeft = Math.max(0, o.x*k - sz/2 + W*k/2);
  const cel = innerWidth < 700 ? innerHeight*0.28 : innerHeight/2;
  window.scrollTo({top: window.scrollY + r.top + (o.y+60)*k - cel, behavior:'smooth'});
  if (otworz===false) zaznacz(o);
}

// wyszukiwarka
const q = document.getElementById('dkSzukaj'), pd = document.getElementById('dkPodp'); let tr = [], ak = -1;
q.addEventListener('input', () => {
  const s = norm(q.value.trim()).split(/\s+/).filter(Boolean); ak = -1;
  if (!s.length || q.value.trim().length<2) { pd.hidden = true; return; }
  tr = P.filter(o => !o.pusta && s.every(w => o.s.includes(w))).slice(0,12);
  pd.innerHTML = tr.length ? tr.map((o,i)=>`<li data-i="${i}"><span class="dk-kr" style="background:${GALEZ[o.lin].kolor}"></span><span><strong>${bb(o.imie)}</strong> <small>${esc(daty(o))}</small>${o.malz?'<br><small>'+bb(o.malz.imie)+'</small>':''}</span></li>`).join('') : '<li><small>Nie znaleziono — spróbuj nazwiska, miejscowości albo roku</small></li>';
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
function wybierz(o) { pd.hidden = true; q.value = czyste(o.imie); pokaz(o, true); }

// ---- widok listy (zwarty, pokolenie pod pokoleniem) ----
const LI = document.getElementById('dkLista');
let tryb = 'lista';
try { if (localStorage.getItem('dk-widok') === 'drzewo') tryb = 'drzewo'; } catch (e) {}
function wiersz(o) {
  const mz = o.malz ? czyste(o.malz.imie).replace(/^(ż|m)\.?\s*/,'') : '';
  const li = document.createElement('li'); li.className = 'dl-os' + (o.dz.length ? '' : ' dl-lisc');
  li.style.setProperty('--k', GALEZ[o.lin].kolor);
  const n = ile(o);
  li.innerHTML = `<div class="dl-w${o.pusta?' dl-pusta':''}${o.n?' dl-niep':''}">`
    + (o.dz.length ? `<button type="button" class="dl-t" aria-expanded="false" aria-label="Pokaż potomków (${n})"><span>›</span></button>` : '<span class="dl-t dl-t0" aria-hidden="true"></span>')
    + `<span class="dl-pk" title="${rzym[o.pok]} pokolenie">${rzym[o.pok]}</span>`
    + (o.pusta ? `<span class="dl-im">rodzic nieustalony</span>` :
      `<button type="button" class="dl-im">${bb(o.imie)}</button>`
      + `<span class="dl-mt">${esc(daty(o))}${mz ? `<span class="dl-mz">∞ ${esc(mz)}</span>` : ''}${rola(o) ? `<i>${esc(rola(o))}</i>` : ''}</span>`)
    + (o.dz.length ? `<span class="dl-n" title="Liczba potomków">${n}</span>` : '')
    + `</div>`;
  o.li = li; o.lr = li.firstChild;
  if (o.dz.length) {
    const ul = document.createElement('ul'); ul.className = 'dl-dz'; ul.hidden = true; li.appendChild(ul);
    o.ul = ul; o.zbud = false;
    li.querySelector('.dl-t').onclick = () => rozwin(o, o.ul.hidden);
  }
  const im = li.querySelector('button.dl-im'); if (im) im.onclick = () => { karta(o); zazLista(o); };
  return li;
}
function rozwin(o, stan) {
  if (!o.ul) return;
  if (stan && !o.zbud) { o.dz.forEach(c => o.ul.appendChild(wiersz(c))); o.zbud = true; }
  o.ul.hidden = !stan; const t = o.li.querySelector('.dl-t'); t.setAttribute('aria-expanded', stan ? 'true' : 'false');
}
function rozwinDo(pok) { const idz = o => { if (o.pok < pok && o.dz.length) { rozwin(o, true); o.dz.forEach(idz); } else if (o.ul) rozwin(o, false); }; KOR.forEach(idz); }
function zazLista(o) {
  LI.querySelectorAll('.dl-hl,.dl-pr').forEach(e => e.classList.remove('dl-hl','dl-pr'));
  przodkowie(o).forEach(a => a.lr && a.lr.classList.add('dl-pr'));
  if (o.lr) o.lr.classList.add('dl-hl');
}
KOR.forEach(o => LI.appendChild(wiersz(o)));
function ustawTryb(t) {
  tryb = t; try { localStorage.setItem('dk-widok', t); } catch (e) {}
  document.body.classList.toggle('dk-tryb-lista', t === 'lista');
  document.querySelectorAll('[data-widok]').forEach(b => b.setAttribute('aria-pressed', b.dataset.widok === t ? 'true' : 'false'));
  zwBtn.textContent = t === 'lista' ? (listaPelna ? 'Zwiń gałęzie' : 'Rozwiń wszystko') : (zwiniete ? 'Rozwiń wszystko' : 'Zwiń gałęzie');
  if (t === 'drzewo') uklad();
}
let listaPelna = false;
document.querySelectorAll('[data-widok]').forEach(b => b.onclick = () => { ustawTryb(b.dataset.widok); if (wybrany) pokaz(wybrany, false); });
const ZW = 9; zwiniete = true; P.forEach(o => { if (o.dz.length) przelacz(o, o.pok>=ZW); }); zwBtn.textContent = 'Rozwiń wszystko';
dopasuj(); rozwinDo(ZW); ustawTryb(tryb);
addEventListener('resize', () => skaluj());
const cel = new URLSearchParams(location.search).get('osoba');
if (cel && BY[cel] && !BY[cel].pusta) setTimeout(() => pokaz(BY[cel], true), 200);
}).catch(function () { DK.insertAdjacentHTML('afterbegin', '<p style="padding:24px;color:#7a6548">Nie udało się wczytać drzewa.</p>'); });
})();
