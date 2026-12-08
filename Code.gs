/**
 * CME Dalam Talian: Gastroenteritis Akut Kanak-Kanak
 * Google Apps Script backend. Paste into Extensions > Apps Script of a Google Sheet,
 * add an HTML file named "index" with the contents of index.html, then Deploy > Web app.
 */
var ANSWER_KEY = [1, 2, 2, 3, 3, 1, 1, 2, 0, 1]; // jawapan betul (indeks 0 = pilihan pertama)
var TOPIK = ['A Basuh tangan', 'B Susu ibu/perahan', 'C Susu formula', 'D Makanan bayi', 'E Gastroenteritis akut'];

function doGet() {
  return HtmlService.createHtmlOutputFromFile('index')
    .setTitle('CME Gastroenteritis Akut Kanak-Kanak')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function doPost(e) {
  var out;
  try {
    var body = JSON.parse(e.postData.contents);
    if (body.action === 'register') { register(body.data); out = { ok: true }; }
    else if (body.action === 'submit') { out = submitResult(body.data); }
    else out = { ok: false, error: 'unknown action' };
  } catch (err) { out = { ok: false, error: String(err) }; }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function sheet_(name, headers) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(name) || ss.insertSheet(name);
  if (sh.getLastRow() === 0) {
    sh.appendRow(headers);
    sh.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#0b5d5e').setFontColor('#ffffff');
    sh.setFrozenRows(1);
  }
  return sh;
}

function clean_(v, n) { return String(v == null ? '' : v).replace(/^[=+\-@]/, "'$&").slice(0, n || 200); }

function register(d) {
  d = d || {};
  var sh = sheet_('Pendaftaran', ['Masa daftar', 'ID', 'Nama', 'Klinik Kesihatan']);
  sh.appendRow([new Date(), clean_(d.id, 40), clean_(d.nama, 120), clean_(d.klinik, 120)]);
  return true;
}

function submitResult(d) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var heads = ['Masa hantar', 'ID', 'Nama', 'Klinik Kesihatan', 'Markah (/10)', 'Jumlah masa tonton (minit)'];
    TOPIK.forEach(function (t) { heads.push('Video ' + t + ' selesai'); });
    for (var i = 1; i <= 10; i++) heads.push('S' + i);
    var sh = sheet_('Keputusan', heads);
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
    sh.appendRow(row);
    return { ok: true, markah: score };
  } finally {
    lock.releaseLock();
  }
}
