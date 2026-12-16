/* Geografia rodowa — mapa miejsc rodów (Leaflet), granice historyczne, lista według rodów, wyszukiwarka.
   Dane: slownik-geo/geografia-dane.json */
(function () {
const EL = document.getElementById('grMapa');
if (!EL || !window.L) return;
fetch(EL.getAttribute('data-dane')).then(r => r.json()).then(D => {
const MIEJSCA = D.miejsca, GR = D.granice;

const RODY = {
  do:{n:'Domańscy',k:'#8fa53a'}, go:{n:'Gołębscy',k:'#5f9a3a'}, kr:{n:'Krobiccy',k:'#2f7d4a'}, la:{n:'Ładomirscy',k:'#c9a227'},
  fe:{n:'Fedorowiczowie',k:'#c98a9a'}, ka:{n:'Kraińscy',k:'#c8684f'}, wl:{n:'Włodkowie',k:'#4f8fa8'}, wi:{n:'Wiszniewscy',k:'#a83a32'}
};
// wywody przodków: który wywód obejmuje które rody
const WYW = [['domanscy-ladomirscy','Domańscy i Ładomirscy',['do','la']],['golebscy-ladomirscy','Gołębscy i Ładomirscy',['go','la']],['krobiccy-ladomirscy','Krobiccy i Ładomirscy',['kr','la']],['ladomirscy-krainscy','Ładomirscy i Kraińscy',['la','ka']],['fedorowiczowie-krainscy','Fedorowiczowie i Kraińscy',['fe','ka']],['krainscy-wlodkowie','Kraińscy i Włodkowie',['ka','wl']],['wiszniewscy-krainscy','Wiszniewscy i Kraińscy',['wi','ka']]];
const WYW_URL = id => '../genealogia/wywody-przodkow.html#' + id;
const FILTR = {'c1-c4':['do','la'],'c2-c4':['go','la'],'c3-c4':['kr','la'],'c4-c6':['la','ka'],'c5-c6':['fe','ka'],'c6-c8':['ka','wl'],'c7-c6':['wi','ka']};
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l');
const tlo = r => r.length > 1 ? `linear-gradient(90deg,${RODY[r[0]].k} 50%,${RODY[r[1]].k} 50%)` : RODY[r[0]].k;

const map = L.map('grMapa', {zoomControl:false, scrollWheelZoom:false, zoomSnap:0.25, attributionControl:true, worldCopyJump:true});
L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>', subdomains:'abcd', maxZoom:18}).addTo(map);
// granice historyczne
const granice = L.layerGroup([
  L.polygon(GR.galicja, {stroke:true, color:'#6b7f9e', weight:1, fillColor:'#7890aa', fillOpacity:.22, interactive:false}),
  L.polygon(GR.krolestwo, {stroke:true, color:'#8a8a8a', weight:1, fillColor:'#a0a0a0', fillOpacity:.22, interactive:false}),
  L.polygon(GR.poznan, {stroke:true, color:'#78502e', weight:1, fillColor:'#78502e', fillOpacity:.2, interactive:false}),
  L.polyline(GR.rp, {color:'#2c3e2d', weight:2.5, dashArray:'7 6', interactive:false})
]).addTo(map);
const POLSKA = L.latLngBounds([[47.6,14.2],[55.2,28.6]]);
map.fitBounds(POLSKA, {padding:[10,10]});
// znaczniki
MIEJSCA.forEach((m,i) => {
  m.i = i; m.s = norm(m.n);
  m.mk = L.marker(m.c, {icon: L.divIcon({className:'', html:`<div class="gr-pin" style="background:${tlo(m.r)}"></div>`, iconSize:[18,18], iconAnchor:[9,9], popupAnchor:[0,-8]}), title:m.n, riseOnHover:true}).addTo(map);
  m.mk.bindPopup(() => `<div class="gr-pop"><b>${esc(m.n)}</b><div class="gr-pr">${m.r.map(r=>`<span><i style="background:${RODY[r].k}"></i>${RODY[r].n}</span>`).join('')}</div>`
    + (m.u ? `<a href="${m.u}">Opis miejscowości ›</a><br>` : '')
    + `<small>Wywody: ${WYW.filter(w=>m.r.some(r=>w[2].includes(r))).map(w=>`<a href="${WYW_URL(w[0])}">${esc(w[1])}</a>`).join(', ')}</small></div>`, {maxWidth:280});
  m.mk.on('popupopen', () => podswietl(m)); m.mk.on('popupclose', () => podswietl(null));
});
const pin = m => m.mk.getElement() && m.mk.getElement().firstChild;
function podswietl(m) {
  MIEJSCA.forEach(x => { const p = pin(x); if (p) p.classList.toggle('duzy', x===m); });
  document.querySelectorAll('.gr-m').forEach(b => b.classList.toggle('on', m && +b.dataset.i===m.i));
}
// filtr rodów
let filtr = null;
function filtruj(rody, przybliz) {
  filtr = rody;
  MIEJSCA.forEach(m => { const p = pin(m); const w = !rody || m.r.some(r=>rody.includes(r)); if (p) p.classList.toggle('wyg', !w); m.mk.setZIndexOffset(w?500:0); });
  document.querySelectorAll('.gr-rod').forEach(e => e.classList.toggle('on', !!rody && rody.includes(e.dataset.r)));
  document.getElementById('grIle').textContent = rody ? rody.map(r=>RODY[r].n).join(' i ') : 'Wszystkie rody';
  document.getElementById('grWszy').hidden = !rody;
  if (przybliz) {
    const pkt = MIEJSCA.filter(m => !rody || m.r.some(r=>rody.includes(r))).map(m=>m.c);
    const b = L.latLngBounds(pkt);
    map.flyToBounds(rody ? b : POLSKA, {padding:[50,50], maxZoom:8, duration:.8});
  }
}
// panel
const P = document.getElementById('grPanel');
P.innerHTML = `<div class="gr-wszy"><span><small>Pokazane na mapie</small><br><b id="grIle">Wszystkie rody</b></span><button type="button" id="grWszy" hidden>Pokaż wszystkie</button></div>`
 + Object.entries(RODY).map(([k,r]) => {
   const lista = MIEJSCA.filter(m=>m.r.includes(k)).sort((a,b)=>a.n.localeCompare(b.n,'pl'));
   const wyw = WYW.filter(w=>w[2].includes(k));
   return `<section class="gr-rod" data-r="${k}" style="--k:${r.k}">
     <button class="gr-rod-g" type="button" aria-expanded="false"><span class="gr-kr"></span><b>${r.n}</b><small>${lista.length} miejsc</small><span class="gr-strz" aria-hidden="true">▾</span></button>
     <div class="gr-lista"><div><ul>${lista.map(m=>`<li><button class="gr-m" type="button" data-i="${m.i}">${esc(m.n)}${m.u?'<span class="gr-op">opis</span>':''}${m.r.length>1?`<span class="gr-dwa" title="Wspólne z: ${m.r.filter(x=>x!==k).map(x=>RODY[x].n).join(', ')}">${m.r.map(x=>`<i style="background:${RODY[x].k}"></i>`).join('')}</span>`:''}</button></li>`).join('')}</ul>
     <div class="gr-wyw">Wywody: ${wyw.map(w=>`<a href="${WYW_URL(w[0])}">${esc(w[1])}</a>`).join('')}</div></div></div>
   </section>`;
 }).join('');
P.querySelectorAll('.gr-rod-g').forEach(b => b.onclick = () => {
  const s = b.parentElement, k = s.dataset.r, otw = !s.classList.contains('otw');
  s.classList.toggle('otw', otw); b.setAttribute('aria-expanded', otw);
  if (otw) filtruj([k], true); else if (filtr && filtr.length===1 && filtr[0]===k) filtruj(null, true);
});
document.getElementById('grWszy').onclick = () => { P.querySelectorAll('.gr-rod.otw').forEach(s => { s.classList.remove('otw'); s.firstElementChild.setAttribute('aria-expanded', false); }); map.closePopup(); filtruj(null, true); };
P.querySelectorAll('.gr-m').forEach(b => b.onclick = () => pokaz(MIEJSCA[+b.dataset.i]));
function pokaz(m) {
  const mob = innerWidth <= 980;
  if (mob) document.querySelector('.gr-mapa-w').scrollIntoView({behavior:'smooth', block:'center'});
  map.flyTo(m.c, Math.max(map.getZoom(), 8), {duration:.8});
  map.once('moveend', () => m.mk.openPopup());
}
// przyciski mapy
document.getElementById('grPlus').onclick = () => map.zoomIn();
document.getElementById('grMinus').onclick = () => map.zoomOut();
document.getElementById('grCala').onclick = () => map.flyToBounds(L.latLngBounds(MIEJSCA.map(m=>m.c)), {padding:[30,30], duration:.9});
const gb = document.getElementById('grGranice');
gb.onclick = () => { const on = gb.getAttribute('aria-pressed') !== 'true'; gb.setAttribute('aria-pressed', on); document.getElementById('grLeg').hidden = !on; on ? granice.addTo(map) : granice.remove(); };
// kółko: Ctrl + kółko przybliża, samo kółko przewija stronę
const W = document.getElementById('grWskaz'); let wt;
map.getContainer().addEventListener('wheel', e => {
  if (e.ctrlKey || e.metaKey) { e.preventDefault(); map.setZoomAround(map.mouseEventToContainerPoint(e), map.getZoom() - Math.sign(e.deltaY)*0.5); }
  else { W.classList.add('on'); clearTimeout(wt); wt = setTimeout(() => W.classList.remove('on'), 1200); }
}, {passive:false});
// wyszukiwarka
const q = document.getElementById('grSzukaj'), pd = document.getElementById('grPodp'); let tr = [], ak = -1;
q.addEventListener('input', () => {
  const s = norm(q.value.trim()); ak = -1;
  if (s.length < 2) { pd.hidden = true; return; }
  tr = MIEJSCA.filter(m => m.s.includes(s)).slice(0, 10);
  pd.innerHTML = tr.length ? tr.map((m,i) => `<li data-i="${i}"><span class="gr-kr" style="--k:${RODY[m.r[0]].k};background:${tlo(m.r)}"></span><span>${esc(m.n)} <small>${m.r.map(r=>RODY[r].n).join(', ')}</small></span></li>`).join('') : '<li><small>Nie ma takiej miejscowości w słowniczku</small></li>';
  pd.hidden = false;
  pd.querySelectorAll('li[data-i]').forEach(li => li.onmousedown = e => { e.preventDefault(); wybierz(tr[+li.dataset.i]); });
});
q.addEventListener('keydown', e => {
  const li = pd.querySelectorAll('li[data-i]');
  if (e.key==='ArrowDown') { e.preventDefault(); ak = Math.min(li.length-1, ak+1); }
  else if (e.key==='ArrowUp') { e.preventDefault(); ak = Math.max(0, ak-1); }
  else if (e.key==='Enter') { e.preventDefault(); if (tr[Math.max(0,ak)]) wybierz(tr[Math.max(0,ak)]); return; }
  else if (e.key==='Escape') { pd.hidden = true; return; }
  li.forEach((x,i) => x.classList.toggle('on', i===ak));
});
q.addEventListener('blur', () => setTimeout(() => pd.hidden = true, 150));
function wybierz(m) { pd.hidden = true; q.value = m.n; pokaz(m); }
// ?filter=c1-c4 (z wywodów przodków)
const f = new URLSearchParams(location.search).get('filter');
if (f && FILTR[f]) setTimeout(() => filtruj(FILTR[f], true), 300);
const mq = new URLSearchParams(location.search).get('miejsce');
const mm = mq && MIEJSCA.find(m => norm(m.n).startsWith(norm(mq)));
if (mm) setTimeout(() => pokaz(mm), 300);
}).catch(() => { EL.insertAdjacentHTML('afterbegin', '<p style="padding:24px;color:#7a6548">Nie udało się wczytać mapy.</p>'); });
})();
