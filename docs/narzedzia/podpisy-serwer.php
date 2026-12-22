<?php
// Zapis wspólny podpisów na własnym serwerze (AWS, serwer domowy, hosting z PHP). Bez bazy danych i bez ustawień:
// strona podpisy.html sama wykrywa ten plik. Każda zmiana to jeden wiersz w podpisy-zapis/zmiany.php.
//   ?test=1                 czy zapis działa
//   ?zjazd=19               zmiany dla zjazdu (bez zjazd: wszystkie)
//   ?pobierz=1              wszystkie zmiany jako plik dla nanies_podpisy.py
//   ?format=csv[&zjazd=19]  lista osób z położeniem pinezek (piksele i procenty zdjęcia) do Excela
const KATALOG = __DIR__ . '/podpisy-zapis';
const PLIK = KATALOG . '/zmiany.php';
const POCZATEK = "<?php exit; ?>\n"; // plik otwarty wprost w przeglądarce niczego nie pokaże
const LIMIT = 30000000;

header('Access-Control-Allow-Origin: *');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function odpowiedz($d, $kod = 200) {
  http_response_code($kod);
  header('Content-Type: application/json; charset=utf-8');
  echo json_encode($d, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
  exit;
}
function tekst($v, $max) {
  $s = is_scalar($v) ? (string)$v : '';
  $s = trim((string)preg_replace('/[\x00-\x1f]/', ' ', $s));
  return preg_match('/^.{0,' . $max . '}/us', $s, $m) ? $m[0] : '';
}
function wiersze($f) {
  rewind($f);
  $w = [];
  while (($l = fgets($f)) !== false) { $d = json_decode($l, true); if (is_array($d)) $w[] = $d; }
  return $w;
}
function wczytaj() {
  if (!is_file(PLIK)) return [];
  $f = fopen(PLIK, 'r');
  if (!$f) odpowiedz(['ok' => false, 'blad' => 'nie można odczytać danych'], 500);
  flock($f, LOCK_SH); $w = wiersze($f); fclose($f);
  return $w;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  $d = json_decode((string)file_get_contents('php://input', false, null, 0, 8000), true);
  if (!is_array($d) || !preg_match('/^\d{1,2}$/D', tekst($d['zjazd'] ?? '', 9))) odpowiedz(['ok' => false, 'blad' => 'zły numer zjazdu']);
  if (!preg_match('/^[a-z0-9]{1,24}$/iD', tekst($d['id'] ?? '', 40))) odpowiedz(['ok' => false, 'blad' => 'zły identyfikator']);
  $liczba = function ($v) { return is_numeric($v) ? (int)max(0, min(20000, round((float)$v))) : 0; };
  $zm = tekst($d['zm'] ?? '', 40);
  $z = [
    'czas' => (new DateTime('now', new DateTimeZone('UTC')))->format('Y-m-d\TH:i:s.v\Z'),
    'zjazd' => tekst($d['zjazd'], 2), 'id' => tekst($d['id'], 24),
    'akcja' => in_array($d['akcja'] ?? '', ['dodaj', 'zmien', 'usun'], true) ? $d['akcja'] : 'zmien',
    'nazwa' => tekst($d['nazwa'] ?? '', 120), 'x' => $liczba($d['x'] ?? 0), 'y' => $liczba($d['y'] ?? 0), 'r' => $liczba($d['r'] ?? 0),
    'autor' => tekst($d['autor'] ?? '', 60), 'uwagi' => tekst($d['uwagi'] ?? '', 200), 'galaz' => tekst($d['galaz'] ?? '', 60),
    'drzewo' => preg_match('/^\d{1,5}$/D', tekst($d['drzewo'] ?? '', 9)) ? tekst($d['drzewo'], 5) : '',
    'kto' => in_array($d['kto'] ?? '', ['osoba', 'malzonek', 'rodzina'], true) ? $d['kto'] : '',
    'drzewoNazwa' => tekst($d['drzewoNazwa'] ?? '', 120), 'zm' => preg_match('/^[a-z0-9]{1,24}$/iD', $zm) ? $zm : ''
  ];
  if (!is_dir(KATALOG)) @mkdir(KATALOG, 0775, true);
  $f = @fopen(PLIK, 'c+');
  if (!$f || !flock($f, LOCK_EX)) odpowiedz(['ok' => false, 'blad' => 'serwer nie może zapisać pliku'], 500);
  // strona ponawia wysyłkę, gdy nie dostanie odpowiedzi — ta sama zmiana zapisuje się tylko raz
  if ($z['zm'] !== '') foreach (wiersze($f) as $w) if (($w['zm'] ?? '') === $z['zm']) odpowiedz(['ok' => true]);
  fseek($f, 0, SEEK_END);
  $dl = ftell($f);
  if ($dl > LIMIT) odpowiedz(['ok' => false, 'blad' => 'plik z podpisami jest pełny'], 507);
  $t = ($dl ? '' : POCZATEK) . json_encode($z, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) . "\n";
  if (fwrite($f, $t) !== strlen($t) || !fflush($f)) { ftruncate($f, $dl); odpowiedz(['ok' => false, 'blad' => 'zapis się nie udał'], 500); }
  odpowiedz(['ok' => true]);
}

if (isset($_GET['test'])) {
  if (!is_dir(KATALOG)) @mkdir(KATALOG, 0775, true);
  odpowiedz(['ok' => true, 'zapis' => is_dir(KATALOG) && is_writable(KATALOG) && (!is_file(PLIK) || is_writable(PLIK))]);
}

$nr = tekst($_GET['zjazd'] ?? '', 9);
$w = array_values(array_filter(wczytaj(), function ($z) use ($nr) { return $nr === '' || $z['zjazd'] === $nr; }));

if (($_GET['format'] ?? '') === 'csv') {
  $zj = [];
  foreach (json_decode((string)@file_get_contents(__DIR__ . '/podpisy-dane.json'), true)['zjazdy'] ?? [] as $z) $zj[(string)$z['nr']] = $z;
  $stan = [];
  foreach ($w as $z) {
    $k = $z['zjazd'] . '/' . $z['id'];
    if ($z['akcja'] === 'usun') { unset($stan[$k]); continue; }
    if ($z['galaz'] === '' && isset($stan[$k])) foreach (['galaz', 'drzewo', 'kto', 'drzewoNazwa'] as $p) $z[$p] = $stan[$k][$p];
    $stan[$k] = $z;
  }
  header('Content-Type: text/csv; charset=utf-8');
  header('Content-Disposition: attachment; filename="podpisy' . (preg_match('/^\d+$/D', $nr) ? '-zjazd-' . $nr : '') . '.csv"');
  $o = fopen('php://output', 'w');
  fwrite($o, "\xEF\xBB\xBF");
  $wypisz = function ($r) use ($o) {
    fputcsv($o, array_map(function ($v) { return is_string($v) && preg_match('/^[=+\-@]/', $v) ? "'" . $v : $v; }, $r), ';', '"', '');
  };
  $wypisz(['zjazd', 'osoba', 'gałąź', 'na drzewie', 'kto', 'x', 'y', 'x %', 'y %', 'uwagi', 'podpisał(a)', 'czas']);
  foreach ($stan as $z) {
    $r = $zj[$z['zjazd']] ?? null;
    $pr = function ($v, $c) { return $c ? str_replace('.', ',', (string)round(100 * $v / $c, 2)) : ''; };
    $wypisz([$r['n'] ?? $z['zjazd'], $z['nazwa'], $z['galaz'], $z['drzewoNazwa'], $z['kto'], $z['x'], $z['y'], $pr($z['x'], $r['w'] ?? 0), $pr($z['y'], $r['h'] ?? 0), $z['uwagi'], $z['autor'], $z['czas']]);
  }
  exit;
}
if (isset($_GET['pobierz'])) header('Content-Disposition: attachment; filename="podpisy-wszystkie.json"');
odpowiedz($w);
