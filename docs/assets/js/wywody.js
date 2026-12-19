/* Wywody przodków — siedem tablic genealogicznych na jednej stronie (zakładki, piramida pokoleń).
   Dane: genealogia/wywody-dane.json */
(function () {
var R = document.getElementById('wyWykres');
if (!R) return;
fetch(R.getAttribute('data-dane')).then(function (r) { return r.json(); }).then(function (WYWODY) {
const HERB = s => '../img/genealogia/' + s;
const DOK = id => '../archiwum/archiwum.html?doc=' + id;
/* Wywody przodków — wspólne: dane, karty osób, karta szczegółów, wspólni przodkowie */
const T = WYWODY;
const RZYM = ['I','II','III','IV','V','VI','VII'];
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const bez = s => (s||'').replace(/<\/?b>/g,'').replace(/\[d:\w+\]/g,'').replace(/\s+/g,' ').trim();
const norm = s => bez(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l').replace(/\(.*?\)/g,'').replace(/\s+/g,' ').trim();
const IKD = '<svg width="11" height="13" viewBox="0 0 12 14" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M1.5 1.5h6l3 3v8h-9z"/><path d="M3.5 7h5M3.5 9.5h5"/></svg>';
// tekst z [d:sygn] → html z przyciskami dokumentów; <b> zostaje
function tekst(s, zDok) {
  let h = esc(s||'').replace(/&lt;(\/?)b&gt;/g,'<$1b>').replace(/\n{2,}/g,'\n').trim();
  h = h.replace(/\s*\[d:(\w+)\]/g, (m,id) => zDok ? ` <a class="wy-dok" href="${DOK(id)}" target="_blank" rel="noopener" title="Dokument w archiwum">${IKD}</a>` : '');
  return h.replace(/\n/g,'<br>');
}
const ileDok = s => ((s||'').match(/\[d:/g)||[]).length;
// rozbicie dat: „(Taurów 1832 - Markowce 1895)” → „1832 – 1895”
function lata(o) {
  const t = bez(o.daty).replace(/^\(|\)$/g,'').split('/')[0];
  const cz = t.split(/\s+-\s*|\s*-\s+/);
  const y = x => ((x||'').match(/\b1[5-9]\d\d\b/)||[''])[0];
  const a = y(cz[0]), b = y(cz[1]);
  return a||b ? `${a||'?'} – ${b||''}`.trim() : '';
}
// wszystkie wystąpienia osób w tablicach (ta sama osoba w kilku wywodach)
const OS = {};
T.forEach((t,ti) => {
  t.rodzice.forEach((o,i) => { o.poz = 'r'+i; });
  t.dziadkowie.forEach((o,i) => { o.poz = 'd'+i; });
  t.pradziadkowie.forEach((o,i) => { o.poz = 'p'+i; });
  [...t.rodzice, ...t.dziadkowie, ...t.pradziadkowie].forEach(o => {
    o.klucz = norm(o.imie); o.t = ti;
    (OS[o.klucz] = OS[o.klucz] || []).push(o);
  });
});
const wGdzie = o => [...new Set(OS[o.klucz].map(x=>x.t))].filter(x=>x!==o.t);
const STOPIEN = {r:'rodzic', d:'dziadek / babka', p:'pradziadek / prababka'};
function rola(o) {
  const k = o.poz[0], i = +o.poz.slice(1), kob = /a$/.test(bez(o.imie).split(' ')[0]) && !/^(Kuba)$/.test(bez(o.imie).split(' ')[0]);
  if (k==='r') return kob ? 'matka' : 'ojciec';
  if (k==='d') return kob ? 'babka' : 'dziadek';
  return kob ? 'prababka' : 'pradziadek';
}
// karta osoby w wykresie
function kartaOsoby(o, opcje={}) {
  const her = o.herby.length ? `<span class="wy-herby">${o.herby.map(h=>`<img src="${HERB(h.src)}" alt="" loading="lazy">`).join('')}</span>` : '';
  const nazwy = o.herby.map(h=>h.alt).filter(a=>a && a!=='Własny').join(' / ');
  const inne = wGdzie(o).length, d = ileDok(o.daty)+ileDok(o.tytul);
  return `<button class="wy-os wy-os-${o.strona}" data-t="${o.t}" data-poz="${o.poz}" type="button">
    ${opcje.herb!==false?her:''}
    <span class="wy-os-tresc">
      ${nazwy && opcje.herb!==false?`<span class="wy-os-herb">${esc(nazwy)}</span>`:''}
      <b class="wy-os-im">${tekst(o.imie)}</b>
      <span class="wy-os-lata">${esc(lata(o))}</span>
      ${o.tytul && opcje.tytul!==false?`<span class="wy-os-tyt">${esc(bez(o.tytul.split('\n')[0]))}</span>`:''}
    </span>
    <span class="wy-os-zn">${d?`<span title="Dokumenty w archiwum">${IKD}${d}</span>`:''}${inne?`<span class="wy-wsp" title="Ta osoba występuje także w ${inne+1>4?'innych':'innej'} tablicy">×${inne+1}</span>`:''}</span>
  </button>`;
}
// panel szczegółów
const K = document.getElementById('wyKarta');
function pokazOsobe(o) {
  const t = T[o.t], inne = wGdzie(o);
  const her = o.herby.length ? `<div class="wy-k-herby">${o.herby.map(h=>`<figure><img src="${HERB(h.src)}" alt="Herb ${esc(h.alt)}"><figcaption>${esc(h.alt)}</figcaption></figure>`).join('')}</div>` : '';
  // małżonek i ślub
  const i = +o.poz.slice(1), k = o.poz[0];
  const lista = k==='r'?t.rodzice:k==='d'?t.dziadkowie:t.pradziadkowie;
  const mal = lista[i%2?i-1:i+1];
  const slub = k==='r'?t.slub_rodz[0]:k==='d'?t.sluby_dziadk[i>>1]:t.sluby_pradz[i>>1];
  K.innerHTML = `<button class="wy-k-x" type="button" aria-label="Zamknij">×</button>
    <span class="wy-k-ln">${esc(rola(o))} · tablica ${RZYM[o.t]} · ${esc(t.etykieta.replace(' | ',' i '))}</span>
    <h2>${tekst(o.imie)}</h2>${her}
    ${o.tytul?`<p class="wy-k-tyt">${tekst(o.tytul,true)}</p>`:''}
    ${o.daty?`<p class="wy-k-daty">${tekst(o.daty,true)}</p>`:''}
    ${mal?`<div class="wy-k-mal"><span>${esc(slub?bez(slub):'∞')}${ileDok(slub)?tekst(' '+slub.match(/\[d:\w+\]/g).join(' '),true):''}</span><a data-poz="${mal.poz}">${tekst(mal.imie)}</a></div>`:''}
    ${inne.length?`<h3>Występuje także w tablicach</h3><div class="wy-k-inne">${inne.map(x=>`<a data-tab="${x}">${RZYM[x]} · ${esc(T[x].etykieta.replace(' | ',' i '))}</a>`).join('')}</div>`:''}`;
  K.hidden = false; K.scrollTop = 0;
  K.querySelector('.wy-k-x').onclick = () => { K.hidden = true; zaznacz(null); };
  K.querySelectorAll('a[data-poz]').forEach(a => a.onclick = () => pokazOsobe(znajdz(o.t, a.dataset.poz)));
  K.querySelectorAll('a[data-tab]').forEach(a => a.onclick = () => przejdzDoOsoby(+a.dataset.tab, o.klucz));
  zaznacz(o);
}
const znajdz = (t, poz) => [...T[t].rodzice, ...T[t].dziadkowie, ...T[t].pradziadkowie].find(x=>x.poz===poz);
function zaznacz(o) {
  document.querySelectorAll('.wy-os.wy-on, .wy-os.wy-lin').forEach(e => e.classList.remove('wy-on','wy-lin'));
  document.body.classList.toggle('wy-zazn', !!o);
  if (!o) return;
  // osoba + jej potomkowie w tej tablicy (linia do probanda)
  const sciezka = [o.poz];
  let k = o.poz[0], i = +o.poz.slice(1);
  if (k==='p') { sciezka.push('d'+(i>>1), 'r'+(i>>2)); }
  if (k==='d') { sciezka.push('r'+(i>>1)); }
  sciezka.forEach((p,n) => document.querySelectorAll(`.wy-os[data-t="${o.t}"][data-poz="${p}"]`).forEach(e => e.classList.add(n?'wy-lin':'wy-on')));
  if (window.rysujLinie) rysujLinie();
}
document.addEventListener('click', e => {
  const b = e.target.closest('.wy-os[data-poz]');
  if (b) pokazOsobe(znajdz(+b.dataset.t, b.dataset.poz));
});
document.addEventListener('keydown', e => { if (e.key==='Escape' && !K.hidden) { K.hidden = true; zaznacz(null); } });

// ---------- PROJEKT A ----------
const ZAK = document.getElementById('wyZak'), PIR = document.getElementById('wyPir'), NAG = document.getElementById('wyNag'), WYK = document.getElementById('wyWykres'), SVG = document.getElementById('wyLinie');
let biez = 0;
T.forEach((t,i) => {
  const b = document.createElement('button');
  b.className = 'wy-zak'; b.type = 'button'; b.setAttribute('role','tab');
  b.innerHTML = `<img src="${HERB(t.potomkowie.herb)}" alt=""><span><small>${RZYM[i]}</small> ${esc(t.etykieta.replace(/\s*\|\s*/,' · '))}</span>`;
  b.onclick = () => pokazTablice(i);
  ZAK.appendChild(b);
});
function pokazTablice(i, bezAnim) {
  biez = i; const t = T[i];
  ZAK.querySelectorAll('.wy-zak').forEach((b,j) => b.setAttribute('aria-selected', j===i));
  { const b = ZAK.children[i]; ZAK.scrollTo({left: b.offsetLeft - (ZAK.clientWidth - b.offsetWidth)/2, behavior: bezAnim?'auto':'smooth'}); }
  const [a,b] = t.etykieta.split('|').map(x=>x.trim());
  NAG.innerHTML = `<span class="wy-zn">Tablica genealogiczna ${RZYM[i]}</span><h2>${esc(a)} <em>i</em> ${esc(b)}</h2>`;
  const P = t.pradziadkowie, D = t.dziadkowie, R = t.rodzice;
  const para = (lista, sl, kl, opc) => { let h=''; for (let i=0;i<lista.length;i+=2) h += `<div class="wy-para ${kl}">${kartaOsoby(lista[i],opc)}${kartaOsoby(lista[i+1],opc)}<div class="wy-sl"><span class="wy-slub">${tekst(sl[i>>1]||'∞',true)}</span></div></div>`; return h; };
  let h = `<div class="wy-pok-et">Pradziadkowie</div>` + para(P, t.sluby_pradz, 'P')
        + `<div class="wy-pok-et">Dziadkowie</div>` + para(D, t.sluby_dziadk, 'D', {herb:false})
        + `<div class="wy-pok-et">Rodzice</div>` + para(R, t.slub_rodz, 'R', {herb:false});
  h += `<a class="wy-potomek" href="${esc(t.potomkowie.link)}" title="Miejsca tej gałęzi w słowniku geograficznym"><img src="${HERB(t.potomkowie.herb)}" alt=""><p><small>Potomkowie</small>${tekst(t.potomkowie.tekst)}</p></a>`;
  PIR.innerHTML = h;
  // na tabletach śluby pradziadków pod każdą parą — kolejność w siatce
  K.hidden = true; zaznacz(null);
  if (!bezAnim) { WYK.classList.remove('wy-zmiana'); void WYK.offsetWidth; WYK.classList.add('wy-zmiana'); }
  if (location.hash !== '#'+t.id) try { history.replaceState(null,'','#'+t.id); } catch(e) {}
  { const sk = document.getElementById('wySkany'); if (sk) { let n = 0; sk.querySelectorAll('figure[data-tablica]').forEach(f => { const ok = f.dataset.tablica === t.id; f.hidden = !ok; if (ok) n++; }); sk.hidden = !n; } }
  requestAnimationFrame(rysujLinie);
}
// linie łączące parę z dzieckiem
function rysujLinie() {
  if (innerWidth <= 700) { SVG.innerHTML = ''; return; }
  const r0 = WYK.getBoundingClientRect(), t = T[biez];
  const el = p => PIR.querySelector(`.wy-os[data-poz="${p}"]`).getBoundingClientRect();
  const on = new Set([...PIR.querySelectorAll('.wy-os.wy-on,.wy-os.wy-lin')].map(e=>e.dataset.poz));
  let d = '';
  const paras = [...PIR.querySelectorAll('.wy-para')];
  const cele = ['d0','d1','d2','d3','r0','r1'];
  paras.forEach((p,i) => {
    const sl = p.querySelector('.wy-slub').getBoundingClientRect();
    const x = sl.left + sl.width/2 - r0.left, y = sl.bottom - r0.top;
    let C, kl = '';
    if (i < 6) { C = el(cele[i]); kl = on.has(cele[i]) ? ' class="wy-lin"' : ''; }
    else { C = PIR.querySelector('.wy-potomek').getBoundingClientRect(); kl = on.size ? ' class="wy-lin"' : ''; }
    const xc = C.left + C.width/2 - r0.left, yc = C.top - r0.top, ym = (y + yc)/2;
    d += Math.abs(xc-x) < 1 ? `<path${kl} d="M${x} ${y}V${yc}"/>` : `<path${kl} d="M${x} ${y}V${ym-8}Q${x} ${ym} ${x+(xc>x?8:-8)} ${ym}H${xc+(xc>x?-8:8)}Q${xc} ${ym} ${xc} ${ym+8}V${yc}"/>`;
  });
  SVG.innerHTML = d;
}
window.rysujLinie = rysujLinie;
addEventListener('resize', () => rysujLinie());
// przesuwanie paska zakładek: przeciąganie myszą, kółko, strzałki, palec
const ZR = document.getElementById('wyZakR');
function brzegi() { ZR.classList.toggle('wy-ml', ZAK.scrollLeft > 4); ZR.classList.toggle('wy-mp', ZAK.scrollLeft + ZAK.clientWidth < ZAK.scrollWidth - 4); }
ZAK.addEventListener('scroll', brzegi, {passive:true}); addEventListener('resize', brzegi);
document.getElementById('wyZakL').onclick = () => ZAK.scrollBy({left: -ZAK.clientWidth*0.7});
document.getElementById('wyZakP').onclick = () => ZAK.scrollBy({left: ZAK.clientWidth*0.7});
ZAK.addEventListener('wheel', e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && ZAK.scrollWidth > ZAK.clientWidth) { e.preventDefault(); ZAK.scrollLeft += e.deltaY; } }, {passive:false});
let zc = null, zRusz = false;
ZAK.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button !== 0) return; zc = {x:e.clientX, s:ZAK.scrollLeft, v:0, t:performance.now()}; zRusz = false; });
ZAK.addEventListener('pointermove', e => {
  if (!zc) return; const dx = e.clientX - zc.x;
  if (!zRusz && Math.abs(dx) < 5) return;
  if (!zRusz) { zRusz = true; ZAK.classList.add('wy-ciag'); ZAK.setPointerCapture(e.pointerId); }
  const t = performance.now(); zc.v = (ZAK.scrollLeft - (zc.s - dx)) / Math.max(1, t - zc.t); zc.t = t;
  ZAK.scrollLeft = zc.s - dx;
});
const zKoniec = () => {
  if (!zc) return; ZAK.classList.remove('wy-ciag');
  if (zRusz) { let v = zc.v*16; const leci = () => { v *= 0.92; ZAK.scrollLeft += v; if (Math.abs(v) > 0.5) requestAnimationFrame(leci); }; requestAnimationFrame(leci); }
  zc = null; setTimeout(() => zRusz = false, 0);
};
ZAK.addEventListener('pointerup', zKoniec); ZAK.addEventListener('pointercancel', zKoniec);
ZAK.addEventListener('click', e => { if (zRusz) { e.stopPropagation(); e.preventDefault(); } }, true);
document.getElementById('wyPoprz').onclick = () => pokazTablice((biez+T.length-1)%T.length);
document.getElementById('wyNast').onclick = () => pokazTablice((biez+1)%T.length);
function przejdzDoOsoby(ti, klucz) {
  pokazTablice(ti);
  const o = [...T[ti].rodzice, ...T[ti].dziadkowie, ...T[ti].pradziadkowie].find(x=>x.klucz===klucz);
  setTimeout(() => { pokazOsobe(o); document.querySelector(`.wy-os[data-poz="${o.poz}"]`).scrollIntoView({block:'center',behavior:'smooth'}); }, 80);
}
addEventListener('hashchange', () => { const n = T.findIndex(t => '#'+t.id === location.hash); if (n >= 0 && n !== biez) { pokazTablice(n); WYK.scrollIntoView({behavior:'smooth', block:'start'}); } });
const start = Math.max(0, T.findIndex(t => '#'+t.id === location.hash));
pokazTablice(start, true);
brzegi();
document.fonts && document.fonts.ready.then(rysujLinie);
}).catch(function () { R.insertAdjacentHTML('afterbegin', '<p style="padding:24px;color:#7a6548">Nie udało się wczytać wywodów.</p>'); });
})();
