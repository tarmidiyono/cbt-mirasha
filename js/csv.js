/* csv.js — baca/tulis CSV & ekspor Excel (HTML .xls) tanpa pustaka luar */
(function () {
  'use strict';
  function parse(teks) {
    teks = String(teks || '').replace(/^\uFEFF/, ''); var baris = teks.split(/\r?\n/, 1)[0] || '', d = (baris.split(';').length > baris.split(',').length) ? ';' : (baris.split('\t').length > baris.split(',').length ? '\t' : ',');
    var rows = [], row = [], f = '', q = false;
    for (var i = 0; i < teks.length; i++) {
      var c = teks[i];
      if (q) { if (c === '"') { if (teks[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
      else if (c === '"') q = true; else if (c === d) { row.push(f); f = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && teks[i + 1] === '\n') i++; row.push(f); f = ''; if (row.join('') !== '') rows.push(row); row = []; }
      else f += c;
    }
    row.push(f); if (row.join('') !== '') rows.push(row);
    if (!rows.length) return [];
    var h = rows[0].map(function (x) { return x.trim(); });
    return rows.slice(1).map(function (r) { var o = {}; h.forEach(function (k, i) { if (k) o[k] = (r[i] || '').trim(); }); return o; });
  }
  function sel(v) { v = v == null ? '' : String(v); return /[",;\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function buat(rows, kolom) { return '\uFEFF' + [kolom.map(function (k) { return sel(k.l); }).join(',')].concat(rows.map(function (r) { return kolom.map(function (k) { return sel(k.v ? k.v(r) : r[k.k]); }).join(','); })).join('\r\n'); }
  function xls(judul, rows, kolom) {
    var e = U.esc, h = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"></head><body><table border="1"><tr>' + kolom.map(function (k) { return '<th style="background:#1E3B2F;color:#fff">' + e(k.l) + '</th>'; }).join('') + '</tr>' +
      rows.map(function (r) { return '<tr>' + kolom.map(function (k) { var v = k.v ? k.v(r) : r[k.k]; return '<td style="mso-number-format:\'\\@\'">' + e(v == null ? '' : v) + '</td>'; }).join('') + '</tr>'; }).join('') + '</table></body></html>';
    U.unduh(judul + '.xls', h, 'application/vnd.ms-excel');
  }
  window.CSV = { parse: parse, buat: buat, xls: xls };
})();
