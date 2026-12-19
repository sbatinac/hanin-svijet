/**
 * HANIN SVIJET: lajkovi i poruke
 * Poruka se na stranici vidi tek kad je roditelj odobri (link stiže na mail).
 *
 * 1. Zalijepi ovaj kod u novi projekt na script.google.com i spremi.
 * 2. Odaberi funkciju "postavi" i klikni Pokreni (Run). Odobri pristup.
 * 3. Implementiraj (Deploy) > Nova implementacija > Web-aplikacija
 *    Izvrši kao: Ja. Pristup ima: Svi.
 * 4. Kopiraj URL koji završava na /exec.
 */
const MAIL = ''; // <-- ovdje između navodnika upiši mail roditelja na koji stižu poruke (prazno = račun na kojem je skripta)
const NASLOV = 'Hanin svijet: lajkovi i poruke';
const MAX_PORUKA_NA_SAT = 30;

function postavi() {
  const t = tablica_();
  MailApp.sendEmail(mail_(), 'Hanin svijet je spojen', 'Lajkovi i poruke spremaju se ovdje:\n' + t.getUrl() + '\n\nZa svaku novu poruku stići će ti mail s linkom za odobravanje.');
  Logger.log('Gotovo. Tablica: ' + t.getUrl());
}

/* ---------- ČITANJE ---------- */
function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.id && p.t) return stranicaZaOdobrenje_(String(p.id), String(p.t));
  const c = CacheService.getScriptCache(), staro = c.get('sve');
  if (staro) return json_(staro);
  const t = tablica_(), lajkovi = {};
  redovi_(t.getSheetByName('Lajkovi')).forEach(function (r) { lajkovi[r[0]] = Number(r[1]) || 0; });
  const poruke = redovi_(t.getSheetByName('Poruke'))
    .filter(function (r) { return r[4] === 'objavljeno'; })
    .map(function (r) { return { ime: String(r[2]), tekst: String(r[3]) }; })
    .reverse().slice(0, 60);
  const s = JSON.stringify({ ok: true, lajkovi: lajkovi, poruke: poruke });
  if (s.length < 95000) c.put('sve', s, 60);
  return json_(s);
}

/* ---------- PISANJE ---------- */
function doPost(e) {
  let d;
  try { d = JSON.parse(e.postData.contents); } catch (x) { return json_({ ok: false }); }
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) return json_({ ok: false });
  try {
    if (d.a === 'lajk' || d.a === 'odlajk') return json_(lajk_(d));
    if (d.a === 'poruka') return json_(poruka_(d));
    return json_({ ok: false });
  } finally { lock.releaseLock(); }
}

function lajk_(d) {
  const id = String(d.id || '');
  if (!/^[\w-]{10,80}$/.test(id)) return { ok: false };
  const l = tablica_().getSheetByName('Lajkovi'), r = redovi_(l), i = r.findIndex(function (x) { return x[0] === id; });
  const n = Math.max(0, (i < 0 ? 0 : Number(r[i][1]) || 0) + (d.a === 'lajk' ? 1 : -1));
  if (i >= 0) l.getRange(i + 2, 2).setValue(n);
  else { if (r.length >= 1000) return { ok: false }; l.appendRow([id, n, tekst_(d.naziv, 80)]); }
  CacheService.getScriptCache().remove('sve');
  return { ok: true, n: n };
}

function poruka_(d) {
  if (d.web) return { ok: true }; // zamka za robote
  const ime = tekst_(d.ime, 30), tekst = tekst_(d.tekst, 240);
  if (!ime || tekst.length < 2) return { ok: false };
  const c = CacheService.getScriptCache(), n = Number(c.get('sat') || 0);
  if (n >= MAX_PORUKA_NA_SAT) return { ok: false, puno: true };
  c.put('sat', String(n + 1), 3600);
  const id = Utilities.getUuid(), kljuc = Utilities.getUuid();
  tablica_().getSheetByName('Poruke').appendRow([id, new Date(), ime, tekst, 'čeka', kljuc]);
  const link = ScriptApp.getService().getUrl() + '?id=' + id + '&t=' + kljuc;
  MailApp.sendEmail(mail_(), 'Nova poruka za Hanu', 'Ime: ' + ime + '\nPoruka: ' + tekst + '\n\nObjavi ili obriši:\n' + link);
  return { ok: true };
}

/* ---------- ODOBRAVANJE ---------- */
function nadji_(id, kljuc) {
  const l = tablica_().getSheetByName('Poruke'), r = redovi_(l);
  const i = r.findIndex(function (x) { return x[0] === id && x[5] === kljuc; });
  return i < 0 ? null : { list: l, red: i + 2, r: r[i] };
}
function odluci(id, kljuc, objavi) {
  const p = nadji_(String(id), String(kljuc));
  if (!p) return 'Poruka nije pronađena.';
  p.list.getRange(p.red, 5).setValue(objavi ? 'objavljeno' : 'odbijeno');
  CacheService.getScriptCache().remove('sve');
  return objavi ? 'Objavljeno! Poruka se vidi na stranici.' : 'Poruka neće biti objavljena.';
}
function stranicaZaOdobrenje_(id, kljuc) {
  const p = nadji_(id, kljuc);
  const t = HtmlService.createTemplate(
    '<body style="font:18px system-ui;background:#FFF0AE;color:#4A1712;padding:24px;max-width:520px;margin:auto">' +
    '<h2>Poruka za Hanu</h2><? if (p) { ?><p><b><?= p.ime ?></b> (<?= p.status ?>)</p><p style="background:#fff;padding:16px;border-radius:12px"><?= p.tekst ?></p>' +
    '<button onclick="o(true)" style="font:inherit;padding:14px 22px;background:#FFD257;border:0;border-radius:12px">Objavi</button> ' +
    '<button onclick="o(false)" style="font:inherit;padding:14px 22px;border:0;border-radius:12px">Ne objavi</button><p id="s" data-id="<?= id ?>" data-k="<?= k ?>"></p>' +
    '<script>var s=document.getElementById("s");function o(d){s.textContent="Trenutak...";google.script.run.withSuccessHandler(function(x){s.textContent=x}).withFailureHandler(function(){s.textContent="Nije uspjelo, probaj opet."}).odluci(s.dataset.id,s.dataset.k,d)}</script>' +
    '<? } else { ?><p>Poruka nije pronađena.</p><? } ?></body>');
  t.p = p ? { ime: String(p.r[2]), tekst: String(p.r[3]), status: String(p.r[4]) } : null; t.id = id; t.k = kljuc;
  return t.evaluate().setTitle('Hanin svijet').addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/* ---------- POMOĆNO ---------- */
function tablica_() {
  const s = PropertiesService.getScriptProperties(), id = s.getProperty('TABLICA');
  if (id) return SpreadsheetApp.openById(id);
  const t = SpreadsheetApp.create(NASLOV), a = t.getSheets()[0];
  a.setName('Poruke').appendRow(['id', 'vrijeme', 'ime', 'poruka', 'status', 'ključ']);
  t.insertSheet('Lajkovi').appendRow(['id', 'lajkova', 'naziv']);
  a.setFrozenRows(1); a.setColumnWidth(4, 420); a.hideColumns(1); a.hideColumns(6);
  s.setProperty('TABLICA', t.getId());
  return t;
}
function redovi_(l) { const n = l.getLastRow(); return n < 2 ? [] : l.getRange(2, 1, n - 1, l.getLastColumn()).getValues(); }
// bez upravljačkih znakova i formula
function tekst_(x, max) { return String(x == null ? '' : x).replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().replace(/^[=+\-@']+/, '').slice(0, max).trim(); }
function mail_() { return MAIL || Session.getEffectiveUser().getEmail(); }
function json_(x) { return ContentService.createTextOutput(typeof x === 'string' ? x : JSON.stringify(x)).setMimeType(ContentService.MimeType.JSON); }
