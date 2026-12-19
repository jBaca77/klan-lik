// Kronika zjazdów: mapa, lista i filtr organizatorów
(function(){
const L_ = document.getElementById('zjLista'); if (!L_) return;
const Z = JSON.parse(L_.dataset.zjazdy);
const KOL = {'Ładomirscy':'#c9a227','Kraińscy':'#b5523f','Domańscy':'#6f9a3a'};
// znaczek jubileuszu: złoty medalion z wieńcem laurowym
const LISC = (k) => { let h=''; for (let i=0;i<8;i++){ const a=122+i*17, t=a*Math.PI/180, R=25+(i%2?3:-3), x=32+R*Math.cos(t), y=32+R*Math.sin(t), r=a+(i%2?35:-35); h+=`<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="2" ry="4.6" transform="rotate(${r.toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`; } return `<g class="zj-lisc"${k?' transform="translate(64 0) scale(-1 1)"':''}><path d="M28 57 A25 25 0 0 1 12 15" fill="none" stroke="#9b7d4a" stroke-width="1.1"/>${h}</g>`; };
const JUB = (lat) => `<span class="zj-jub" title="Zjazd jubileuszowy — ${lat}-lecie zjazdów" aria-label="Zjazd jubileuszowy, ${lat}-lecie"><svg viewBox="0 0 64 64" aria-hidden="true">${LISC(0)}${LISC(1)}<circle class="zj-jub-o" cx="32" cy="31" r="18"/><circle class="zj-jub-r" cx="32" cy="31" r="14.5"/><text x="32" y="33.5" class="zj-jub-n">${lat}</text><text x="32" y="41.5" class="zj-jub-l">LAT</text><path class="zj-jub-w" d="M25 55 L32 52 L39 55 L37 60 L32 58 L27 60 Z"/></svg><small>${lat}-lecie</small></span>`;
const esc = t => String(t).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
L_.innerHTML = Z.map((z,i) => `<li data-g="${esc(z.g)}"><a class="zj-w" href="${esc(z.u)}" data-i="${i}" style="--k:${KOL[z.g]}">
  <span class="zj-nr">${esc(z.n)}</span>
  <span class="zj-m"><b>${esc(z.p)}</b><small>${esc(z.n)} Zjazd Rodzinny${z.j?`<span class="zj-jt"> · <em>zjazd jubileuszowy</em></span>`:''}</small></span>
  ${z.j?JUB(parseInt(z.j)):''}
  <span class="zj-r"><b>${esc(z.d)}</b><small>${esc(z.g)}</small></span></a></li>`).join('');
let map = null, M = [];
const el = document.getElementById('zjMapa');
if (window.L && el) {
  map = L.map(el, {scrollWheelZoom:false, zoomSnap:.5}).setView([52.0, 19.3], 6);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom:18, attribution:'&copy; OpenStreetMap'}).addTo(map);
  M = Z.map((z,i) => {
    const icon = L.divIcon({className:'zj-pin-w', html:`<span class="zj-pin${z.j?' zj-pin-jub':''}" style="--k:${KOL[z.g]}">${esc(z.n)}</span>`, iconSize:[30,30], iconAnchor:[15,15]});
    const m = L.marker(z.c, {icon, title:`${z.n} Zjazd — ${z.p} ${z.d}`, riseOnHover:true}).addTo(map);
    m.bindPopup(`<div class="zj-dymek">${z.j?JUB(parseInt(z.j)):''}<small>${esc(z.n)} Zjazd Rodzinny</small><b>${esc(z.p)}</b><span>${esc(z.d)} · ${esc(z.g)}</span><a href="${esc(z.u)}">Przejdź do zjazdu ›</a></div>`, {offset:[0,-8]});
    return m;
  });
}
const wiersze = [...L_.querySelectorAll('.zj-w')];
const zaznacz = (i,on) => { const p = M[i] && M[i].getElement(); if (p) p.classList.toggle('zj-akt', on); if (on && M[i]) M[i].setZIndexOffset(1000); else if (M[i]) M[i].setZIndexOffset(0); };
wiersze.forEach(w => { const i = +w.dataset.i;
  w.addEventListener('mouseenter', () => zaznacz(i,true)); w.addEventListener('mouseleave', () => zaznacz(i,false));
  w.addEventListener('focus', () => zaznacz(i,true)); w.addEventListener('blur', () => zaznacz(i,false)); });
M.forEach((m,i) => { m.on('mouseover', () => wiersze[i].classList.add('zj-hl')); m.on('mouseout', () => wiersze[i].classList.remove('zj-hl')); });
document.querySelectorAll('.zj-filtry button').forEach(b => b.addEventListener('click', () => {
  const g = b.dataset.g;
  document.querySelectorAll('.zj-filtry button').forEach(x => x.setAttribute('aria-pressed', x === b));
  L_.querySelectorAll('li').forEach(li => li.hidden = !!g && li.dataset.g !== g);
  const wid = [];
  M.forEach((m,i) => { const ok = !g || Z[i].g === g; if (ok) { m.addTo(map); wid.push(Z[i].c); } else m.remove(); });
  if (map && wid.length) map.fitBounds(wid, {padding:[40,40], maxZoom:7});
}));
})();
