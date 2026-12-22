// Zapis wspólny dla strony „Podpisywanie osób na zdjęciach zjazdów”.
// Wklej cały ten plik do Rozszerzenia → Apps Script w arkuszu Google i wdróż jako aplikację internetową
// (Wykonaj jako: Ja, Kto ma dostęp: Każdy). Każde zapisanie podpisu dopisuje jeden wiersz w karcie „Podpisy”.

const KARTA = 'Podpisy';
const KOLUMNY = ['czas', 'zjazd', 'id', 'akcja', 'nazwa', 'x', 'y', 'r', 'autor', 'uwagi',
  'galaz', 'drzewo', 'kto', 'drzewoNazwa', 'zm'];
// galaz: gałąź rodu; drzewo: numer osoby na drzewie klanowym; kto: osoba / malzonek / rodzina (ktoś z rodziny tej osoby,
// kogo nie ma na drzewie); drzewoNazwa: imię z drzewa; zm: numer zmiany (chroni przed podwójnym zapisem)

function karta_() {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(KARTA);
  if (!sh) { sh = ss.insertSheet(KARTA); sh.appendRow(KOLUMNY); sh.setFrozenRows(1); }
  return sh;
}

// tekst do komórki: przycięty i bez formuł (komórka nie może zaczynać się od = + - @)
function tekst_(v, max) {
  let s = String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max || 120);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// odczyt: ?zjazd=17 zwraca wszystkie zmiany dla danego zjazdu
function doGet(e) {
  const z = String((e && e.parameter && e.parameter.zjazd) || '');
  const w = karta_().getDataRange().getValues();
  w.shift();
  return json_(w.filter(r => !z || String(r[1]) === z).map(r => ({
    czas: r[0] instanceof Date ? r[0].toISOString() : String(r[0]), zjazd: String(r[1]), id: String(r[2]),
    akcja: String(r[3]), nazwa: String(r[4]), x: Number(r[5]), y: Number(r[6]), r: Number(r[7]),
    autor: String(r[8]), uwagi: String(r[9]), galaz: String(r[10]), drzewo: String(r[11]),
    kto: String(r[12]), drzewoNazwa: String(r[13]), zm: String(r[14])
  })));
}

// zapis: strona wysyła jedną zmianę naraz
function doPost(e) {
  const blokada = LockService.getScriptLock();
  blokada.waitLock(10000);
  try {
    const d = JSON.parse(e.postData.contents);
    if (!/^\d{1,2}$/.test(String(d.zjazd))) throw new Error('zły numer zjazdu');
    if (!/^[a-z0-9]{1,24}$/i.test(String(d.id))) throw new Error('zły identyfikator');
    const akcja = ['dodaj', 'zmien', 'usun'].indexOf(d.akcja) > -1 ? d.akcja : 'zmien';
    const liczba = v => Math.max(0, Math.min(10000, Math.round(Number(v) || 0)));
    const zm = /^[a-z0-9]{1,24}$/i.test(String(d.zm || '')) ? String(d.zm) : '';
    const sh = karta_(), ile = sh.getLastRow() - 1;
    // strona ponawia wysyłkę, gdy nie dostanie odpowiedzi — ta sama zmiana zapisuje się tylko raz
    if (zm && ile > 0 && sh.getRange(2, KOLUMNY.indexOf('zm') + 1, ile, 1).getValues().some(r => String(r[0]) === zm)) return json_({ok: true});
    sh.appendRow([new Date(), String(d.zjazd), String(d.id), akcja, tekst_(d.nazwa, 120),
      liczba(d.x), liczba(d.y), liczba(d.r), tekst_(d.autor, 60), tekst_(d.uwagi, 200),
      tekst_(d.galaz, 60), /^\d{1,5}$/.test(String(d.drzewo)) ? String(d.drzewo) : '',
      ['osoba', 'malzonek', 'rodzina'].indexOf(d.kto) > -1 ? d.kto : '', tekst_(d.drzewoNazwa, 120), zm]);
    return json_({ok: true});
  } catch (err) {
    return json_({ok: false, blad: String(err && err.message || err)});
  } finally {
    blokada.releaseLock();
  }
}
