/**
 * CME Dalam Talian: Gastroenteritis Akut Kanak-Kanak
 * Google Apps Script backend: Extensions > Apps Script of the record Sheet, then Deploy > Web app
 * (Execute as: Me, Who has access: Anyone). Put the /exec URL into SCRIPT_URL in index.html.
 */
var ANSWER_KEY = [1, 2, 2, 3, 3, 1, 1, 2, 0, 1]; // jawapan betul (indeks 0 = pilihan pertama)
var TOPIK = ['A Basuh tangan', 'B Susu ibu/perahan', 'C Susu formula', 'D Makanan bayi', 'E Gastroenteritis akut'];

function doGet() {
  return ContentService.createTextOutput('CME backend aktif. Portal: https://syezriadzmin.github.io/cme-gastroenteritis-kanak/');
}

function doPost(e) {
  var out;
  try {
    var body = JSON.parse(e.postData.contents);
    if (body.action === 'register') { out = register(body.data); }
    else if (body.action === 'submit') { out = submitResult(body.data); }
    else out = { ok: false, error: 'unknown action' };
  } catch (err) { out = { ok: false, error: String(err) }; }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function resHeads_() {
  var heads = ['Masa hantar', 'ID', 'Nama', 'Klinik Kesihatan', 'Markah (/10)', 'Jumlah masa tonton (minit)'];
  TOPIK.forEach(function (t) { heads.push('Video ' + t + ' selesai'); });
  for (var i = 1; i <= 10; i++) heads.push('S' + i);
  heads.push('Bil. cubaan hantar');
  return heads;
}

function sheet_(name, headers) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(name) || ss.insertSheet(name);
  if (sh.getLastRow() > 0 && sh.getLastColumn() < headers.length) {
    sh.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold').setBackground('#0b5d5e').setFontColor('#ffffff');
  }
  if (sh.getLastRow() === 0) {
    sh.appendRow(headers);
    sh.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#0b5d5e').setFontColor('#ffffff');
    sh.setFrozenRows(1);
  }
  return sh;
}

function clean_(v, n) { return String(v == null ? '' : v).replace(/^[=+\-@]/, "'$&").slice(0, n || 200); }

function key_(nama, klinik) {
  var n = function (x) { return String(x || '').toLowerCase().replace(/\b(binti|bin|bt|b|a\/l|a\/p)\b\.?/g, ' ').replace(/[^a-z0-9]/g, ''); };
  return n(nama) + '|' + n(klinik);
}

function findRow_(sh, nameCol, clinicCol, k) {
  var last = sh.getLastRow();
  if (last < 2) return 0;
  var vals = sh.getRange(2, 1, last - 1, Math.max(nameCol, clinicCol)).getValues();
  for (var i = 0; i < vals.length; i++) if (key_(vals[i][nameCol - 1], vals[i][clinicCol - 1]) === k) return i + 2;
  return 0;
}

function register(d) {
  d = d || {};
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sh = sheet_('Pendaftaran', ['Masa daftar', 'ID', 'Nama', 'Klinik Kesihatan', 'Bil. daftar']);
    var r = findRow_(sh, 3, 4, key_(d.nama, d.klinik));
    if (r) { var c = sh.getRange(r, 5); c.setValue((Number(c.getValue()) || 1) + 1); }
    else sh.appendRow([new Date(), clean_(d.id, 40), clean_(d.nama, 120), clean_(d.klinik, 120), 1]);
    var ks = sheet_('Keputusan', resHeads_());
    var kr = findRow_(ks, 3, 4, key_(d.nama, d.klinik));
    return kr ? { ok: true, sudah: true, markah: ks.getRange(kr, 5).getValue(), masa: String(ks.getRange(kr, 1).getValue()) } : { ok: true, sudah: false };
  } finally {
    lock.releaseLock();
  }
}

function submitResult(d) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sh = sheet_('Keputusan', resHeads_());
    var k = key_(d.nama, d.klinik);
    var r = findRow_(sh, 3, 4, k);
    if (r) {
      var c = sh.getRange(r, 22); c.setValue((Number(c.getValue()) || 1) + 1);
      return { ok: true, sudah: true, markah: sh.getRange(r, 5).getValue() };
    }
    var ans = (d.jawapan || []).slice(0, 10);
    var score = 0;
    ans.forEach(function (a, i) { if (Number(a) === ANSWER_KEY[i]) score++; });
    var vids = d.videos || [];
    var secs = vids.reduce(function (s, v) { return s + (Number(v && v.saat) || 0); }, 0);
    var row = [new Date(), clean_(d.id, 40), clean_(d.nama, 120), clean_(d.klinik, 120), score, Math.round(secs / 6) / 10];
    for (var j = 0; j < 5; j++) row.push(vids[j] && vids[j].selesai ? new Date(vids[j].selesai) : 'TIDAK');
    for (var k = 0; k < 10; k++) {
      var a = ans[k];
      row.push(a == null || a < 0 ? '' : String.fromCharCode(65 + Number(a)) + (Number(a) === ANSWER_KEY[k] ? ' ✓' : ' ✗'));
    }
    row.push(1);
    sh.appendRow(row);
    return { ok: true, markah: score };
  } finally {
    lock.releaseLock();
  }
}
