/**
 * CME Dalam Talian PKDBP: Gastroenteritis Akut Kanak-Kanak (backend v3)
 * Google Apps Script bound to the record Sheet. Deploy > Manage deployments > Edit > New version
 * (Execute as: Me, Who has access: Anyone) so the /exec URL in index.html stays the same.
 *
 * Tabs:
 *   Peserta   - one row per participant (key: phone number). Progress, quiz attempts, result, certificate number.
 *   Ringkasan - live counts (formulas): registered, finished videos, passed on attempt 1 / 2, failed.
 * Old tabs (Pendaftaran, Keputusan) from v2 are left untouched.
 */
var ANSWER_KEY = {"A1": 2, "A2": 0, "A3": 2, "A4": 3, "A5": 1, "B1": 2, "B2": 0, "B3": 2, "B4": 3, "B5": 1, "C1": 3, "C2": 1, "C3": 0, "C4": 2, "C5": 3, "D1": 1, "D2": 1, "D3": 1, "D4": 0, "D5": 2, "E1": 3, "E2": 1, "E3": 0, "E4": 2, "E5": 3}; // dijana oleh tools/build_bank.py
var TOPIK = ['A', 'B', 'C', 'D', 'E'];
var TOPIK_NAMA = ['A Basuh tangan', 'B Susu ibu/perahan', 'C Susu formula', 'D Makanan bayi', 'E Gastroenteritis akut'];
var LULUS = 8, MAKS_CUBAAN = 2, SOALAN_SETIAP_TOPIK = 2;
var HEADS = ['Masa daftar', 'No. telefon', 'Nama (seperti IC)', 'Jawatan', 'Klinik Kesihatan']
  .concat(TOPIK_NAMA.map(function (t) { return 'Video ' + t; }))
  .concat(['Video selesai (/5)', 'Cubaan 1: markah', 'Cubaan 1: masa', 'Cubaan 2: markah', 'Cubaan 2: masa',
    'Keputusan', 'No. rujukan sijil', 'Kemas kini terakhir', 'Bil. log masuk', 'Data (jangan ubah)']);
var C = { daftar: 1, tel: 2, nama: 3, jaw: 4, klinik: 5, vid: 6, vidN: 11, c1: 12, c1t: 13, c2: 14, c2t: 15, kep: 16, ref: 17, kemas: 18, login: 19, data: 20 };

function doGet() {
  return ContentService.createTextOutput('CME backend v3 aktif. Portal: https://syezriadzmin.github.io/cme-gastroenteritis-kanak/');
}

function doPost(e) {
  var out;
  try {
    var body = JSON.parse(e.postData.contents);
    var d = body.data || {};
    if (body.action === 'admin') { out = admin_(d); return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON); }
    var fn = { daftar: daftar, kemajuan: kemajuan, kuiz: kuiz, hantar: hantar }[body.action];
    out = fn ? withLock_(function () { return fn(d); }) : { ok: false, error: 'unknown action' };
  } catch (err) { out = { ok: false, error: String(err && err.message || err) }; }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function withLock_(f) {
  var lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try { return f(); } finally { lock.releaseLock(); }
}

/* ---------- helpers ---------- */
function ss_() { return SpreadsheetApp.getActiveSpreadsheet(); }

function peserta_() {
  var sh = ss_().getSheetByName('Peserta');
  if (!sh) {
    sh = ss_().insertSheet('Peserta', 0);
    sh.appendRow(HEADS);
    sh.getRange(1, 1, 1, HEADS.length).setFontWeight('bold').setBackground('#0b5d5e').setFontColor('#ffffff').setWrap(true);
    sh.setFrozenRows(1);
    sh.getRange('B:B').setNumberFormat('@');
    sh.setColumnWidth(C.nama, 240);
    sh.setColumnWidth(C.data, 80);
    ringkasan_();
  }
  return sh;
}

function ringkasan_() {
  var sh = ss_().getSheetByName('Ringkasan') || ss_().insertSheet('Ringkasan', 1);
  sh.clear();
  var P = 'Peserta!';
  var rows = [
    ['Ringkasan CME Gastroenteritis Akut Kanak-Kanak', ''],
    ['Perkara', 'Bilangan'],
    ['Jumlah peserta berdaftar', '=COUNTA(' + P + 'B2:B)'],
    ['Selesai menonton kelima-lima video', '=COUNTIF(' + P + 'K2:K,5)'],
    ['Lulus pada cubaan pertama', '=COUNTIF(' + P + 'P2:P,"LULUS (cubaan 1)")'],
    ['Lulus pada cubaan kedua', '=COUNTIF(' + P + 'P2:P,"LULUS (cubaan 2)")'],
    ['Jumlah lulus (layak sijil)', '=B5+B6'],
    ['Gagal cubaan 1, belum cuba semula', '=COUNTIF(' + P + 'P2:P,"Gagal cubaan 1")'],
    ['Tidak lulus selepas 2 cubaan', '=COUNTIF(' + P + 'P2:P,"TIDAK LULUS (2 cubaan)")'],
    ['Belum menjawab kuiz', '=B3-B5-B6-B8-B9'],
    ['', ''],
    ['Mengikut klinik', '']
  ];
  sh.getRange(1, 1, rows.length, 2).setValues(rows);
  var kl = ['Pejabat Kesihatan Daerah Batang Padang', 'Klinik Kesihatan Tapah', 'Klinik Kesihatan Bidor', 'Klinik Kesihatan Batu 17', 'Klinik Kesihatan Tapah Road',
    'Klinik Kesihatan Temoh', 'Klinik Kesihatan Felda Besout', 'Klinik Kesihatan Sungkai', 'Klinik Kesihatan Trolak Selatan'];
  var head = [['Klinik', 'Berdaftar', 'Lulus cubaan 1', 'Lulus cubaan 2', 'Tidak lulus', 'Belum selesai']];
  var t = kl.map(function (k, i) {
    var r = 14 + i, a = '$A' + r;
    return [k, '=COUNTIF(' + P + 'E2:E,' + a + ')',
      '=COUNTIFS(' + P + 'E2:E,' + a + ',' + P + 'P2:P,"LULUS (cubaan 1)")',
      '=COUNTIFS(' + P + 'E2:E,' + a + ',' + P + 'P2:P,"LULUS (cubaan 2)")',
      '=COUNTIFS(' + P + 'E2:E,' + a + ',' + P + 'P2:P,"TIDAK LULUS (2 cubaan)")',
      '=B' + r + '-C' + r + '-D' + r + '-E' + r];
  });
  sh.getRange(13, 1, 1, 6).setValues(head);
  sh.getRange(14, 1, t.length, 6).setValues(t);
  sh.getRange('A1').setFontWeight('bold').setFontSize(13);
  [2, 13].forEach(function (r) { sh.getRange(r, 1, 1, r === 2 ? 2 : 6).setFontWeight('bold').setBackground('#0b5d5e').setFontColor('#ffffff'); });
  sh.getRange('A12').setFontWeight('bold');
  sh.setColumnWidth(1, 300);
}

function clean_(v, n) { return String(v == null ? '' : v).replace(/^[=+\-@]/, "'$&").replace(/\s+/g, ' ').trim().slice(0, n || 200); }

function tel_(t) {
  var d = String(t || '').replace(/\D/g, '');
  if (d.indexOf('60') === 0) d = '0' + d.slice(2);
  if (!/^0\d{8,10}$/.test(d)) throw new Error('TEL');
  return d;
}

/* Log masuk admin: cincang SHA-256 bagi "nama|kata laluan" disimpan dalam Script Properties (ADMIN_HASH), bukan dalam kod. */
function hex_(b) { return b.map(function (x) { var h = ((x + 256) % 256).toString(16); return h.length < 2 ? '0' + h : h; }).join(''); }
function admin_(d) {
  var want = PropertiesService.getScriptProperties().getProperty('ADMIN_HASH');
  var got = hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(d.u || '').trim() + '|' + String(d.p || ''), Utilities.Charset.UTF_8));
  if (!want || got !== want) { Utilities.sleep(1500); return { ok: false, kod: 'SALAH' }; }
  return { ok: true, admin: hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, secret_() + '|admin')).slice(0, 24), key: ANSWER_KEY };
}

function nameKey_(n) { return String(n || '').toLowerCase().replace(/\b(binti|bin|bt|b|a\/l|a\/p|al|ap)\b\.?/g, ' ').replace(/[^a-z0-9]/g, ''); }

function secret_() {
  var p = PropertiesService.getScriptProperties();
  var s = p.getProperty('SECRET');
  if (!s) { s = Utilities.getUuid() + Utilities.getUuid(); p.setProperty('SECRET', s); }
  return s;
}

function token_(tel) {
  var b = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, secret_() + '|' + tel);
  return b.slice(0, 12).map(function (x) { return ((x + 256) % 256).toString(16); }).join('');
}

function find_(sh, tel) {
  var last = sh.getLastRow();
  if (last < 2) return 0;
  var vals = sh.getRange(2, C.tel, last - 1, 1).getDisplayValues();
  for (var i = 0; i < vals.length; i++) if (String(vals[i][0]).replace(/\D/g, '') === tel) return i + 2;
  return 0;
}

function load_(sh, r) {
  var row = sh.getRange(r, 1, 1, HEADS.length).getValues()[0];
  var data = {};
  try { data = JSON.parse(row[C.data - 1] || '{}'); } catch (e) { data = {}; }
  data.v = data.v || {}; data.q = data.q || [];
  return { row: row, data: data };
}

function fmtTime_(s) { s = Math.round(Number(s) || 0); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }

function write_(sh, r, rec) {
  var d = rec.data, row = rec.row;
  var tz = Session.getScriptTimeZone();
  var n = 0;
  TOPIK.forEach(function (k, i) {
    var v = d.v[k] || {};
    if (v.selesai) n++;
    row[C.vid - 1 + i] = v.selesai ? 'Selesai ' + Utilities.formatDate(new Date(v.selesai), tz, 'd/M HH:mm') : v.pos ? 'Separuh (' + fmtTime_(v.pos) + ')' : 'Belum';
  });
  row[C.vidN - 1] = n;
  [0, 1].forEach(function (i) {
    var q = d.q[i];
    row[(i ? C.c2 : C.c1) - 1] = q && q.markah != null ? q.markah : '';
    row[(i ? C.c2t : C.c1t) - 1] = q && q.masa ? new Date(q.masa) : '';
  });
  row[C.kep - 1] = keputusan_(d);
  row[C.ref - 1] = d.ref || '';
  row[C.kemas - 1] = new Date();
  row[C.data - 1] = JSON.stringify(d);
  sh.getRange(r, 1, 1, HEADS.length).setValues([row]);
}

function keputusan_(d) {
  var done = d.q.filter(function (q) { return q.markah != null; });
  if (d.lulus) return 'LULUS (cubaan ' + d.lulus + ')';
  if (done.length >= MAKS_CUBAAN) return 'TIDAK LULUS (2 cubaan)';
  if (done.length === 1) return 'Gagal cubaan 1';
  return 'Belum menjawab';
}

function state_(rec, tel) {
  var row = rec.row, d = rec.data;
  return {
    ok: true,
    peserta: { nama: String(row[C.nama - 1]), telefon: tel, jawatan: String(row[C.jaw - 1]), klinik: String(row[C.klinik - 1]), token: token_(tel) },
    v: d.v,
    kz: {
      cubaan: d.q.filter(function (q) { return q.markah != null; }).map(function (q) {
        return { ids: q.ids, ans: q.ans, markah: q.markah, masa: q.masa, betul: q.ids.map(function (id) { return ANSWER_KEY[id]; }) };
      }),
      lulus: d.lulus || 0, ref: d.ref || '', tarikh: d.tarikh || ''
    }
  };
}

function auth_(d) {
  var tel = tel_(d.telefon);
  if (String(d.token || '') !== token_(tel)) throw new Error('AUTH');
  var sh = peserta_(), r = find_(sh, tel);
  if (!r) throw new Error('TIADA');
  return { sh: sh, r: r, tel: tel, rec: load_(sh, r) };
}

/* ---------- actions ---------- */
function daftar(d) {
  var tel;
  try { tel = tel_(d.telefon); } catch (e) { return { ok: false, kod: 'TEL' }; }
  var nama = clean_(d.nama, 120);
  if (nameKey_(nama).length < 3) return { ok: false, kod: 'NAMA' };
  var sh = peserta_(), r = find_(sh, tel);
  if (r) {
    var rec = load_(sh, r);
    if (nameKey_(rec.row[C.nama - 1]) !== nameKey_(nama)) return { ok: false, kod: 'TIDAK_SEPADAN' };
    rec.row[C.login - 1] = (Number(rec.row[C.login - 1]) || 0) + 1;
    write_(sh, r, rec);
    var st = state_(rec, tel); st.sambung = true; return st;
  }
  if (d.mode === 'sambung') return { ok: false, kod: 'TIADA' };
  var jaw = clean_(d.jawatan, 80), kl = clean_(d.klinik, 120);
  if (!jaw || !kl) return { ok: false, kod: 'LENGKAP' };
  var row = HEADS.map(function () { return ''; });
  row[C.daftar - 1] = new Date(); row[C.tel - 1] = tel; row[C.nama - 1] = nama.toUpperCase(); row[C.jaw - 1] = jaw; row[C.klinik - 1] = kl; row[C.login - 1] = 1;
  sh.appendRow(row);
  r = sh.getLastRow();
  sh.getRange(r, C.tel).setNumberFormat('@').setValue(tel);
  var nrec = { row: row, data: { v: {}, q: [] } };
  write_(sh, r, nrec);
  return state_(nrec, tel);
}

function kemajuan(d) {
  var a = auth_(d), v = a.rec.data.v, k = String(d.k || '');
  if (TOPIK.indexOf(k) < 0) return { ok: false, kod: 'TOPIK' };
  var o = v[k] || {};
  o.pos = Math.max(Number(o.pos) || 0, Math.min(1200, Number(d.pos) || 0));
  o.saat = Math.max(Number(o.saat) || 0, Math.min(7200, Number(d.saat) || 0));
  if (d.selesai && !o.selesai) o.selesai = new Date().toISOString();
  v[k] = o;
  write_(a.sh, a.r, a.rec);
  return { ok: true, v: v };
}

function kuiz(d) {
  var a = auth_(d), data = a.rec.data;
  if (data.lulus) return { ok: false, kod: 'LULUS' };
  var done = data.q.filter(function (q) { return q.markah != null; });
  if (done.length >= MAKS_CUBAAN) return { ok: false, kod: 'HABIS' };
  var semua = TOPIK.every(function (k) { return data.v[k] && data.v[k].selesai; });
  if (!semua) return { ok: false, kod: 'VIDEO' };
  var aktif = data.q.filter(function (q) { return q.markah == null; })[0];
  if (!aktif) {
    var used = {};
    done.forEach(function (q) { q.ids.forEach(function (id) { used[id] = 1; }); });
    var ids = [];
    TOPIK.forEach(function (k) {
      var pool = Object.keys(ANSWER_KEY).filter(function (id) { return id.charAt(0) === k; });
      var fresh = shuffle_(pool.filter(function (id) { return !used[id]; }));
      var old = shuffle_(pool.filter(function (id) { return used[id]; }));
      ids = ids.concat(fresh.concat(old).slice(0, SOALAN_SETIAP_TOPIK));
    });
    aktif = { ids: shuffle_(ids), mula: new Date().toISOString() };
    data.q.push(aktif);
    write_(a.sh, a.r, a.rec);
  }
  return { ok: true, cubaan: done.length + 1, ids: aktif.ids };
}

function shuffle_(a) {
  a = a.slice();
  for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
  return a;
}

function hantar(d) {
  var a = auth_(d), data = a.rec.data;
  var aktif = data.q.filter(function (q) { return q.markah == null; })[0];
  if (!aktif) {
    var st = state_(a.rec, a.tel); st.kod = 'SUDAH'; return st;
  }
  var ans = (d.jawapan || []).slice(0, aktif.ids.length).map(function (x) { return Number(x); });
  var markah = 0;
  aktif.ids.forEach(function (id, i) { if (ans[i] === ANSWER_KEY[id]) markah++; });
  aktif.ans = ans; aktif.markah = markah; aktif.masa = new Date().toISOString();
  var cubaan = data.q.filter(function (q) { return q.markah != null; }).length;
  if (markah >= LULUS) {
    data.lulus = cubaan;
    data.tarikh = aktif.masa;
    data.ref = noRujukan_();
  }
  write_(a.sh, a.r, a.rec);
  return state_(a.rec, a.tel);
}

function noRujukan_() {
  var p = PropertiesService.getScriptProperties();
  var n = (Number(p.getProperty('SIJIL_SEQ')) || 0) + 1;
  p.setProperty('SIJIL_SEQ', String(n));
  var tz = Session.getScriptTimeZone();
  return 'PKDBP/CME/GEA/' + Utilities.formatDate(new Date(), tz, 'yyyy') + '/' + ('000' + n).slice(-4);
}

/* Jalankan sekali dari editor jika mahu bina semula tab Ringkasan */
function binaRingkasan() { peserta_(); ringkasan_(); }
