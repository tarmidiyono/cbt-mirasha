/* core.js — mesin frontend (gas-scale-turbo2): API · Data (SWR, dedupe, batch, prefetch) · Sesi · Router · Shell · UI
 * Aturan: halaman TIDAK memanggil fetch langsung — hanya Q() (baca, otomatis digabung jadi 1 batch) dan T() (tulis). */
(function () {
  'use strict';
  var CFG = window.CONFIG || {};

  // ---------- Util ----------
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ESC[c]; }); }
  function debounce(fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); }; }
  function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  var BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  function tgl(s) { var m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? (+m[3]) + ' ' + BLN[+m[2] - 1] + ' ' + m[1] : (s || '—'); }
  function waktu(s) { var m = String(s || '').match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})/); return m ? tgl(m[1]) + ', ' + m[2] : tgl(s); }
  function dur(sec) { sec = Math.max(0, Math.floor(sec)); var h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60, p = function (n) { return (n < 10 ? '0' : '') + n; }; return (h ? p(h) + ':' : '') + p(m) + ':' + p(s); }
  function ini(n) { return String(n || '?').trim().split(/\s+/).slice(0, 2).map(function (x) { return x[0]; }).join('').toUpperCase(); }
  function hashData(d) { var s = JSON.stringify(d), h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; }
  function unduh(nama, isi, mime) { var b = isi instanceof Blob ? isi : new Blob([isi], { type: mime || 'text/plain' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = nama; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
  function salin(t) { return (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { Toast.ok('Tersalin.'); }, function () { var x = document.createElement('textarea'); x.value = t; document.body.appendChild(x); x.select(); try { document.execCommand('copy'); Toast.ok('Tersalin.'); } catch (e) { } x.remove(); }); }
  function pilihan(arr, sel, kosong) { return (kosong != null ? '<option value="">' + esc(kosong) + '</option>' : '') + arr.map(function (o) { var v = typeof o === 'object' ? o.v : o, t = typeof o === 'object' ? o.t : o; return '<option value="' + esc(v) + '"' + (String(v) === String(sel) ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join(''); }
  function pil(st) { var m = { 'Mengerjakan': 'mint dot live', 'Selesai': 'ok', 'Terputus': 'err', 'Belum Login': '', 'Aktif': 'ok', 'Draf': '', 'Antri': 'warn', 'Terkirim': 'ok', 'Gagal': 'err', 'Berjalan': 'info', 'Dibatalkan': '', 'Dihentikan': '', 'TERBIT': 'ok', 'DRAF': '', 'MENUNGGU_TTD': 'warn', 'SIAP_TERBIT': 'info', 'MENERBITKAN': 'warn', 'Terdaftar': 'ok', 'Tidak Terdaftar': 'err', 'Belum Dicek': '', 'YA': 'ok', 'TIDAK': '', 'Nonaktif': 'err', 'Disetujui': 'ok', 'Menunggu': 'warn' }; return '<span class="pill ' + (m[st] != null ? m[st] : '') + '">' + esc(st) + '</span>'; }
  function skeleton(jenis) {
    if (jenis === 'kpi') { var k = ''; for (var i = 0; i < 8; i++) k += '<div class="sk sk-k"></div>'; return '<div class="sk" style="height:96px;border-radius:16px;margin:6px 0 16px"></div><div class="kpi">' + k + '</div><div class="sk" style="height:200px;border-radius:16px;margin-top:16px"></div>'; }
    var r = ''; for (var j = 0; j < 8; j++) r += '<div class="sk sk-r"></div>'; return '<div class="sk" style="height:36px;width:240px;margin:8px 0 16px"></div><div class="card">' + r + '</div>';
  }
  window.U = { $: $, $$: $$, esc: esc, debounce: debounce, jeda: jeda, tgl: tgl, waktu: waktu, dur: dur, ini: ini, hashData: hashData, unduh: unduh, salin: salin, pilihan: pilihan, pil: pil, skeleton: skeleton };

  // ---------- Muat (bilah progres) ----------
  var Muat = { n: 0, mulai: function () { var e = $('#muat'); if (!e) return; if (++this.n === 1) { e.classList.add('on'); e.style.width = '35%'; this.t = setTimeout(function () { e.style.width = '75%'; }, 250); } },
    selesai: function () { var e = $('#muat'); if (!e) return; if (--this.n <= 0) { this.n = 0; clearTimeout(this.t); e.style.width = '100%'; setTimeout(function () { if (!Muat.n) { e.classList.remove('on'); e.style.width = '0'; } }, 260); } } };

  // ---------- Toast & Dialog ----------
  var Toast = {
    tampil: function (pesan, jenis, ms) {
      var w = $('#toasts'); if (!w) return; var t = document.createElement('div'); t.className = 'toast ' + (jenis || ''); t.setAttribute('role', 'status');
      t.innerHTML = I(jenis === 'err' ? 'alert' : jenis === 'ok' ? 'checkc' : 'info') + '<div>' + esc(pesan) + '</div>'; w.appendChild(t);
      setTimeout(function () { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; setTimeout(function () { t.remove(); }, 300); }, ms || 3800);
    },
    ok: function (m) { this.tampil(m, 'ok'); }, err: function (m) { this.tampil(m, 'err', 6000); }, info: function (m) { this.tampil(m, 'info'); }, warn: function (m) { this.tampil(m, 'warn', 5000); }
  };
  var Dlg = {
    modal: function (o) {
      var w = document.createElement('div'); w.className = 'modal-w'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true');
      w.innerHTML = '<div class="modal ' + (o.lebar || '') + '"><header><h2>' + esc(o.judul || '') + '</h2>' + (o.kunci ? '' : '<button class="btn ghost ic sm" data-x aria-label="Tutup">' + I('x') + '</button>') + '</header><div class="badan"></div>' + (o.aksi && o.aksi.length ? '<footer></footer>' : '') + '</div>';
      document.body.appendChild(w); var badan = $('.badan', w), foot = $('footer', w), api = { el: badan, w: w };
      var onKey = function (e) { if (e.key === 'Escape' && !o.kunci) api.tutup(); };
      api.tutup = function () { document.removeEventListener('keydown', onKey); w.remove(); if (o.tutup) o.tutup(); };
      if (typeof o.badan === 'function') o.badan(badan, api); else badan.innerHTML = o.badan || '';
      (o.aksi || []).forEach(function (a) {
        var b = document.createElement('button'); b.className = 'btn ' + (a.kelas || ''); b.innerHTML = (a.ikon ? I(a.ikon) : '') + esc(a.label); b.type = 'button';
        b.onclick = function () { if (a.fn) a.fn(api, b); else api.tutup(); }; foot.appendChild(b); api[a.id || ('b' + foot.children.length)] = b;
      });
      w.addEventListener('mousedown', function (e) { if (e.target === w && !o.kunci) api.tutup(); }); var x = $('[data-x]', w); if (x) x.onclick = api.tutup;
      document.addEventListener('keydown', onKey); var f = $('input,select,textarea', badan); if (f && !o.noFokus) setTimeout(function () { try { f.focus(); } catch (e) { } }, 60);
      return api;
    },
    konfirmasi: function (pesan, o) {
      o = o || {}; return new Promise(function (ok) { var sudah = false; Dlg.modal({ judul: o.judul || 'Konfirmasi', lebar: 'sempit', badan: '<p style="line-height:22px">' + (o.html ? pesan : esc(pesan)) + '</p>', tutup: function () { if (!sudah) { sudah = true; ok(false); } },
        aksi: [{ label: o.batal || 'Batal', kelas: 'out', fn: function (m) { m.tutup(); } }, { label: o.ya || 'Ya, lanjutkan', kelas: o.bahaya ? 'danger' : 'dark', fn: function (m) { sudah = true; m.w.remove(); ok(true); } }] }); });
    },
    info: function (judul, html, lebar) { return Dlg.modal({ judul: judul, lebar: lebar || '', badan: html, aksi: [{ label: 'Tutup', kelas: 'dark' }] }); }
  };

  /* Form dinamis: fields [{k,label,tipe,opts,req,hint,ph,span,rows,maks}] */
  var Form = {
    buka: function (o) {
      var v = o.nilai || {};
      var html = '<form novalidate class="grid2" style="gap:14px">' + o.fields.map(function (f) {
        var val = v[f.k] != null ? v[f.k] : (f.def != null ? f.def : ''), id = 'f_' + f.k, ph = f.ph ? ' placeholder="' + esc(f.ph) + '"' : '', inp;
        if (f.tipe === 'select') inp = '<select class="in" id="' + id + '" name="' + f.k + '">' + pilihan(f.opts || [], val, f.kosong) + '</select>';
        else if (f.tipe === 'textarea') inp = '<textarea class="in" id="' + id + '" name="' + f.k + '" rows="' + (f.rows || 4) + '"' + ph + '>' + esc(val) + '</textarea>';
        else if (f.tipe === 'cek') inp = '<label class="chk"><input type="checkbox" id="' + id + '" name="' + f.k + '"' + (val === true || val === 'YA' ? ' checked' : '') + '> ' + esc(f.teks || '') + '</label>';
        else inp = '<input class="in" id="' + id + '" name="' + f.k + '" type="' + (f.tipe || 'text') + '" value="' + esc(val) + '"' + ph + (f.maks ? ' maxlength="' + f.maks + '"' : '') + (f.tipe === 'number' ? ' step="any" inputmode="decimal"' : '') + (f.tipe === 'password' ? ' autocomplete="new-password"' : '') + (f.ro ? ' readonly' : '') + '>';
        return '<label class="f" style="' + (f.span === 2 || f.tipe === 'textarea' ? 'grid-column:1/-1' : '') + '">' + (f.label ? '<span>' + esc(f.label) + (f.req ? ' <span style="color:var(--err)">*</span>' : '') + '</span>' : '') + inp + '<span class="errtxt hide" data-err="' + f.k + '"></span>' + (f.hint ? '<span class="hint">' + esc(f.hint) + '</span>' : '') + '</label>';
      }).join('') + '</form>';
      var api = Dlg.modal({ judul: o.judul, lebar: o.lebar, badan: (o.atas || '') + html, aksi: [{ label: 'Batal', kelas: 'out', fn: function (m) { m.tutup(); } }, { id: 'simpan', label: o.simpanLabel || 'Simpan', kelas: 'dark', ikon: 'save', fn: kirim }] });
      var form = $('form', api.el); form.addEventListener('submit', function (e) { e.preventDefault(); kirim(api, api.simpan); });
      function ambil() { var d = {}; o.fields.forEach(function (f) { var e = form.elements[f.k]; if (!e) return; d[f.k] = f.tipe === 'cek' ? (e.checked ? 'YA' : 'TIDAK') : (f.tipe === 'number' ? (e.value === '' ? '' : Number(e.value)) : e.value.trim()); }); return d; }
      function salah(f, m) { var e = $('[data-err="' + f + '"]', form); if (e) { e.textContent = m; e.classList.remove('hide'); } var i = form.elements[f]; if (i) i.classList.add('err'); }
      function kirim(m, b) {
        $$('[data-err]', form).forEach(function (e) { e.classList.add('hide'); }); $$('.in.err', form).forEach(function (e) { e.classList.remove('err'); });
        var d = ambil(), ada = false; o.fields.forEach(function (f) { if (f.req && (d[f.k] === '' || d[f.k] == null)) { salah(f.k, (f.label || f.k) + ' wajib diisi.'); ada = true; } }); if (ada) return;
        b.classList.add('load'); b.disabled = true;
        Promise.resolve(o.simpan(d, m)).then(function (r) { if (r !== false) m.tutup(); }, function (er) { if (er && er.fields && er.fields.length) er.fields.forEach(function (f) { salah(f, er.message); }); else Toast.err(er.message || 'Gagal menyimpan.'); }).then(function () { b.classList.remove('load'); b.disabled = false; });
      }
      if (o.siap) o.siap(api, form); return api;
    }
  };

  /* Tabel: pencarian + halaman di sisi klien (data sudah di cache SWR). Gaya Stitch: kolom centang opsional, paginasi bernomor. */
  var Tabel = {
    html: function (ctx, sp) {
      var key = ctx.id + '.' + sp.id, st = HST[key] = HST[key] || { q: '', p: 1 }; ctx.tabel = ctx.tabel || {}; ctx.tabel[sp.id] = sp; sp.st = st;
      if (!ctx._tbIkat) { ctx._tbIkat = true;
        ctx.on('input', '[data-tb-cari]', function (e, t) { var s = ctx.tabel[t.getAttribute('data-tb-cari')]; s.st.q = t.value; s.st.p = 1; Tabel.gambar(ctx, s); });
        ctx.on('change', '[data-tb-filter]', function (e, t) { var s = ctx.tabel[t.getAttribute('data-tb-filter')]; s.st[t.name] = t.value; s.st.p = 1; Tabel.gambar(ctx, s); });
        ctx.on('click', '[data-tb-hal]', function (e, t) { var p = t.getAttribute('data-tb-hal').split(':'), s = ctx.tabel[p[0]]; s.st.p = +p[1]; Tabel.gambar(ctx, s); });
        ctx.on('click', '[data-tb-reset]', function (e, t) { var s = ctx.tabel[t.getAttribute('data-tb-reset')]; s.st.q = ''; s.st.p = 1; (s.filterKey || []).forEach(function (k) { s.st[k] = ''; }); $$('[data-tb-cari]', ctx.el).forEach(function (i) { i.value = ''; }); $$('[data-tb-filter]', ctx.el).forEach(function (i) { i.value = ''; }); Tabel.gambar(ctx, s); });
        ctx.on('change', '[data-tb-semua]', function (e, t) { $$('[data-tb-cek]', ctx.el).forEach(function (c) { c.checked = t.checked; }); });
      }
      var cari = sp.cari === false ? '' : '<div class="cari field-icon kiri"><input class="in fill sm" data-tb-cari="' + sp.id + '" placeholder="' + esc(sp.ph || 'Cari…') + '" value="' + esc(st.q) + '" aria-label="Cari">' + I('search', 's') + '</div>';
      var reset = sp.reset ? '<button class="btn" data-tb-reset="' + sp.id + '">' + I('restart', 's') + 'Reset</button>' : '';
      return '<div class="tbl-card" data-tb="' + sp.id + '">' + (sp.atas || '') + '<div class="alat no-print">' + cari + (sp.alat || '') + reset + '</div><div class="tabel-w" data-tb-isi>' + Tabel.isi(sp) + '</div><div class="halaman" data-tb-nav>' + Tabel.nav(sp) + '</div></div>';
    },
    saring: function (sp) {
      var q = sp.st.q.toLowerCase(), keys = sp.cariKeys || sp.kolom.map(function (k) { return k.k; }).filter(Boolean), rows = sp.data;
      if (sp.filter) rows = rows.filter(function (r) { return sp.filter(r, sp.st); });
      if (q) rows = rows.filter(function (r) { return keys.some(function (k) { return String(r[k] == null ? '' : r[k]).toLowerCase().indexOf(q) >= 0; }); });
      return rows;
    },
    isi: function (sp) {
      var rows = Tabel.saring(sp), per = sp.perHal || 25, tot = rows.length, hal = Math.min(sp.st.p, Math.max(1, Math.ceil(tot / per))); sp.st.p = hal; sp.tampil = rows;
      if (!tot) return '<div class="kosong">' + I('search') + '<b>' + esc((sp.kosong && sp.kosong.judul) || 'Belum ada data') + '</b>' + esc((sp.kosong && sp.kosong.teks) || (sp.st.q ? 'Tidak ada yang cocok dengan pencarian.' : '')) + '</div>';
      var head = (sp.cb ? '<th style="width:40px"><input type="checkbox" data-tb-semua aria-label="Pilih semua"></th>' : '') + sp.kolom.map(function (k) { return '<th' + (k.w ? ' style="width:' + k.w + '"' : '') + '>' + esc(k.l) + '</th>'; }).join('') + (sp.aksi ? '<th></th>' : '');
      var body = rows.slice((hal - 1) * per, hal * per).map(function (r) {
        return '<tr' + (sp.klik ? ' class="klik" data-id="' + esc(r.id || r.nisn) + '"' : '') + '>' + (sp.cb ? '<td class="cb"><input type="checkbox" data-tb-cek aria-label="Pilih baris"></td>' : '') + sp.kolom.map(function (k) { return '<td data-l="' + esc(k.l) + '"' + (k.cls ? ' class="' + k.cls + '"' : '') + '>' + (k.fn ? k.fn(r) : esc(r[k.k])) + '</td>'; }).join('') + (sp.aksi ? '<td class="aksi">' + sp.aksi(r) + '</td>' : '') + '</tr>';
      }).join('');
      return '<table class="t kartu-m"><thead><tr>' + head + '</tr></thead><tbody>' + body + '</tbody></table>';
    },
    nav: function (sp) {
      var per = sp.perHal || 25, tot = sp.tampil ? sp.tampil.length : 0, hal = sp.st.p, n = Math.max(1, Math.ceil(tot / per)), nm = sp.satuan || 'data', tampil = Math.min(per, Math.max(0, tot - (hal - 1) * per));
      if (!tot) return '';
      var info = '<span>Menampilkan <b>' + tampil + '</b> dari ' + tot + ' ' + esc(nm) + '</span>';
      if (n <= 1) return info;
      var hs = [], mulai = Math.max(1, Math.min(hal - 2, n - 4)), akhir = Math.min(n, mulai + 4); for (var i = mulai; i <= akhir; i++) hs.push(i);
      return info + '<div class="pg"><button data-tb-hal="' + sp.id + ':' + (hal - 1) + '"' + (hal <= 1 ? ' disabled' : '') + ' aria-label="Sebelumnya">' + I('chevl', 's') + '</button>' + hs.map(function (i) { return '<button data-tb-hal="' + sp.id + ':' + i + '" class="' + (i === hal ? 'on' : '') + '">' + i + '</button>'; }).join('') + '<button data-tb-hal="' + sp.id + ':' + (hal + 1) + '"' + (hal >= n ? ' disabled' : '') + ' aria-label="Berikutnya">' + I('chevr', 's') + '</button></div>';
    },
    gambar: function (ctx, sp) { var c = $('[data-tb="' + sp.id + '"]', ctx.el); if (!c) return; $('[data-tb-isi]', c).innerHTML = Tabel.isi(sp); $('[data-tb-nav]', c).innerHTML = Tabel.nav(sp); }
  };
  var HST = {};
  window.UI = { Toast: Toast, Dlg: Dlg, Form: Form, Tabel: Tabel, Muat: Muat, HST: HST };

  // ---------- API ----------
  var BACA = {};
  function aksiBaca(d) { d.split(/\s+/).forEach(function (a) { if (a) BACA[a] = 1; }); }
  aksiBaca('soal.acak.get pelanggaran.list auth.boot auth.config peserta.list ruang.list sesi.list token.list stimulus.list soal.list akun.list pengaturan.get dash.data monitor.live monitor.log hasil.list hasil.detail hasil.analisis crm.list crm.interaksi.list blast.list notif.status notif.matriks.get notif.antrean.list rahasia.status de.template.list de.template.pindai de.pejabat.list de.dokumen.list de.dokumen.persetujuan kartu.data sistem.info audit.list verif.cek impor.pindai migrasi.pindai');
  function ApiError(code, message, fields) { this.code = code || 'SERVER'; this.message = message || 'Terjadi kesalahan.'; this.fields = fields || null; }
  ApiError.prototype = Object.create(Error.prototype);
  var API = {
    token: '', putus: false, lastMs: 0, versiServer: '',
    panggil: function (action, payload, o) {
      o = o || {}; var self = this, req = { action: action, token: this.token, payload: payload || {} };
      if (o.sesudah) req.payload._sesudah = o.sesudah;
      if (!o.diam) Muat.mulai();
      var snap = o.optimis ? Data.terapkan(o.optimis, null, 'awal') : null;       // UI berubah SEKETIKA, sebelum server menjawab
      return this._kirim(req, o, 0).then(function (res) {
        if (!o.diam) Muat.selesai();
        if (res.tokenBaru) { self.token = res.tokenBaru; Sesi.simpanToken(res.tokenBaru); }
        if (res.ms != null) self.lastMs = res.ms; if (res.v) self.versiServer = res.v;
        if (res.nq > 0) kurasNotif();
        if (!res.ok && snap) Data.gulung(snap);
        if (!res.ok) { var er = res.error || {}; if (er.code === 'AUTH_REQUIRED' && action !== 'auth.loginStaf' && action !== 'auth.loginPeserta') Sesi.berakhir(er.message); throw new ApiError(er.code, er.message, er.fields); }
        if (!BACA[action] && action !== 'batch' && !o.tanpaEfek) { Data.setelahTulis(o.sesudah, res.sesudah); if (o.optimis) Data.terapkan(o.optimis, res.data, 'akhir'); Router.segarkanDiam(); }   // tulis → halaman aktif langsung menampilkan data terbaru (tanpa menunggu muat ulang)
        if (res.pesan) Toast.info(res.pesan);
        return o.lengkap ? res : res.data;
      }, function (err) { if (!o.diam) Muat.selesai(); if (snap) Data.gulung(snap); throw err instanceof ApiError ? err : new ApiError('JARINGAN', (err && err.message) || 'Koneksi gagal.'); });
    },
    _kirim: function (req, o, coba) {
      var self = this, ctrl = window.AbortController ? new AbortController() : null, batas = setTimeout(function () { if (ctrl) ctrl.abort(); }, o.batasMs || 45000);
      var bolehUlang = BACA[req.action] || req.action === 'batch' || o.ulang;
      return fetch(CFG.GAS_API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(req), redirect: 'follow', signal: ctrl ? ctrl.signal : undefined })
        .then(function (r) { clearTimeout(batas); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
        .then(function (t) { try { return JSON.parse(t); } catch (e) { throw new Error('Respons bukan JSON. Periksa URL /exec dan akses "Siapa saja".'); } })
        .then(function (res) { self.putus = false; if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 3) return jeda(600 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); }); return res; },
          function (err) { clearTimeout(batas); if (bolehUlang && coba < 2) return jeda(600 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); }); self.putus = true; throw new ApiError('JARINGAN', err && err.name === 'AbortError' ? 'Server tidak merespons (batas waktu). Coba lagi.' : 'Tidak dapat terhubung ke server.'); });
    },
    hangatkan: function (l) { try { var k = 'warm_' + l, t = +sessionStorage.getItem(k) || 0; if (Date.now() - t < 240000) return; sessionStorage.setItem(k, Date.now()); fetch(CFG.GAS_API_URL + '?w=' + l, { mode: 'no-cors' }).catch(function () { }); } catch (e) { } }
  };
  var kurasNotif = debounce(function () { if (Sesi.me && /admin|superadmin/.test(Sesi.me.role)) API.panggil('notif.kuras', {}, { diam: true, tanpaEfek: true }).catch(function () { }); }, 600);

  // ---------- Data: SWR + dedupe + epoch + batcher + prefetch ----------
  var Data = {
    c: {}, inflight: {}, epoch: 0, dipakai: {}, antre: null, SEGAR: 30000,
    kunci: function (a, p) { return a + '|' + JSON.stringify(p || {}); },
    ambil: function (a, p, o) {
      o = o || {}; var k = this.kunci(a, p), e = this.c[k], segar = o.ttl == null ? this.SEGAR : o.ttl; this.dipakai[k] = 1;
      if (e && !o.paksa && !e.tulis) { if (e.basi || Date.now() - e.t > segar) this._jaringan(a, p, k, true); return Promise.resolve(e.d); }
      return this._jaringan(a, p, k, false, o.fresh);
    },
    _jaringan: function (a, p, k, latar, fresh) {
      var self = this, ep = this.epoch; if (this.inflight[k]) return this.inflight[k];
      var pr = this._antre(a, p, latar, fresh).then(function (d) {
        delete self.inflight[k]; if (ep !== self.epoch && latar) return d;
        var lama = self.c[k], h = hashData(d); self.c[k] = { d: d, t: Date.now(), h: h }; self.simpanSesi();
        if (latar && lama && lama.h !== h && self.dipakai[k]) Router.segarkanDiam(); return d;
      }, function (er) { delete self.inflight[k]; if (latar) return null; throw er; });
      this.inflight[k] = pr; return pr;
    },
    _antre: function (a, p, diam, fresh) {
      var self = this; return new Promise(function (ok, gagal) { if (!self.antre) { self.antre = []; setTimeout(function () { self._kirimAntre(); }, 0); } self.antre.push({ a: a, p: p, ok: ok, gagal: gagal, diam: diam, fresh: fresh }); });
    },
    _kirimAntre: function () {
      var q = this.antre; this.antre = null;
      while (q && q.length) {
        var paket = q.splice(0, 10);
        if (paket.length === 1) { var j = paket[0]; API.panggil(j.a, j.fresh ? Object.assign({ _fresh: true }, j.p) : j.p, { diam: j.diam }).then(j.ok, j.gagal); continue; }
        (function (paket) {
          API.panggil('batch', { calls: paket.map(function (j) { return { action: j.a, payload: j.fresh ? Object.assign({ _fresh: true }, j.p) : (j.p || {}) }; }) }, { diam: paket.every(function (j) { return j.diam; }) }).then(function (hasil) {
            paket.forEach(function (j, i) { var r = hasil[i] || {}; if (r.tokenBaru) { API.token = r.tokenBaru; Sesi.simpanToken(r.tokenBaru); }
              if (r.ok) j.ok(r.data); else { if (r.error && r.error.code === 'AUTH_REQUIRED') Sesi.berakhir(r.error.message); j.gagal(new ApiError((r.error || {}).code, (r.error || {}).message)); } });
          }, function (er) { paket.forEach(function (j) { j.gagal(er); }); });
        })(paket);
      }
    },
    setelahTulis: function (minta, hasil) {
      this.epoch++; var c = this.c, self = this; Object.keys(c).forEach(function (k) { c[k].basi = true; c[k].tulis = true; });
      (hasil || []).forEach(function (r, i) { var q = minta && minta[i]; if (r && r.ok && q) self.c[self.kunci(q[0], q[1])] = { d: r.data, t: Date.now(), h: hashData(r.data) }; });
    },
    /* Pembaruan optimistis: daftar [{a, p, fn(rows, hasil), saat}] — saat 'awal' (sebelum respons) dan/atau 'akhir' (memakai hasil server, mis. id baru). */
    terapkan: function (daftar, hasil, tahap) {
      var snap = [], self = this;
      daftar.forEach(function (d) {
        var saat = d.saat || 'awal', k = self.kunci(d.a, d.p || {}), e = self.c[k]; if (!e) return;
        if (tahap === 'akhir' && saat === 'awal') { e.tulis = false; e.basi = true; return; }      // sudah diterapkan di awal: cukup tandai "tampil dulu, segarkan di latar"
        if (tahap === 'awal' && saat !== 'awal') return;
        var lama = e.d, baru; try { baru = d.fn(JSON.parse(JSON.stringify(lama)), hasil); } catch (x) { return; }
        if (tahap === 'awal') snap.push({ k: k, lama: lama });
        e.d = baru; e.h = hashData(baru); e.t = Date.now(); e.tulis = false; e.basi = true; self.dipakai[k] = 1;
      });
      if (tahap === 'awal' && snap.length) Router.segarkanSegera(); return snap;
    },
    gulung: function (snap) { var self = this; (snap || []).forEach(function (x) { var e = self.c[x.k]; if (e) { e.d = x.lama; e.h = hashData(x.lama); } }); Router.segarkanSegera(); },
    hapusSemua: function () { this.c = {}; this.inflight = {}; this.epoch++; try { sessionStorage.removeItem('swr_' + Sesi.uid); } catch (e) { } },
    segarkan: function (daftar) { var self = this; (daftar || []).forEach(function (x) { var k = self.kunci(x[0], x[1]); self.dipakai[k] = 1; self._jaringan(x[0], x[1] || {}, k, true, true); }); },
    prefetch: function (daftar, segera) {
      var self = this, f = function () { daftar.forEach(function (x) { var k = self.kunci(x[0], x[1]); if (!self.c[k] && !self.inflight[k]) self._jaringan(x[0], x[1] || {}, k, true); }); };
      if (segera) f(); else if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 2500 }); else setTimeout(f, 900);
    },
    simpanSesi: debounce(function () { try { var o = {}; Object.keys(Data.c).sort(function (a, b) { return Data.c[b].t - Data.c[a].t; }).slice(0, 30).forEach(function (k) { o[k] = Data.c[k]; }); sessionStorage.setItem('swr_' + Sesi.uid, JSON.stringify(o)); } catch (e) { } }, 1200),
    pulihkanSesi: function () { try { var o = JSON.parse(sessionStorage.getItem('swr_' + Sesi.uid) || '{}'); Object.keys(o).forEach(function (k) { o[k].basi = true; Data.c[k] = o[k]; }); } catch (e) { } }
  };
  function Q(a, p, o) { return Data.ambil(a, p, o); }
  function T(a, p, o) { return API.panggil(a, p, o); }
  window.API = API; window.Data = Data; window.Q = Q; window.T = T; window.ApiError = ApiError;

  // ---------- Sesi ----------
  var KEY = 'cbt_sesi';
  var Sesi = {
    token: '', me: null, uid: '', boot: null, ekstra: null,
    muat: function () { try { var s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && s.t && s.me) { this.token = s.t; this.me = s.me; this.uid = s.me.id; this.ekstra = s.ekstra || null; API.token = s.t; return s; } } catch (e) { } return null; },
    simpan: function (token, me, ekstra) { this.token = token; this.me = me; this.uid = me.id; this.ekstra = ekstra || null; API.token = token; try { localStorage.setItem(KEY, JSON.stringify({ t: token, me: me, ekstra: ekstra || null })); } catch (e) { } },
    simpanToken: function (t) { this.token = t; try { var s = JSON.parse(localStorage.getItem(KEY) || '{}'); s.t = t; localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { } },
    simpanEkstra: function (e) { this.ekstra = e; try { var s = JSON.parse(localStorage.getItem(KEY) || '{}'); s.ekstra = e; localStorage.setItem(KEY, JSON.stringify(s)); } catch (x) { } },
    hapus: function () { var u = this.uid; Data.hapusSemua(); try { localStorage.removeItem(KEY); sessionStorage.removeItem('boot_' + u); } catch (e) { } this.token = ''; this.me = null; this.uid = ''; this.boot = null; this.ekstra = null; API.token = ''; },
    berakhir: function (pesan) { if (!this.me) return; var peserta = this.me.role === 'peserta'; if (peserta && window.Exam && Exam.aktif) { Exam.sesiHabis(pesan); return; } this.hapus(); if (window.App) App.login(pesan || 'Sesi berakhir. Silakan masuk lagi.'); },
    keluar: function () { var peserta = this.me && this.me.role === 'peserta'; this.hapus(); if (window.Exam) Exam.reset(); location.hash = ''; App.login(); },
    simpanBoot: function (b) { this.boot = b; try { sessionStorage.setItem('boot_' + this.uid, JSON.stringify(b)); } catch (e) { } },
    bootTersimpan: function () { try { return JSON.parse(sessionStorage.getItem('boot_' + this.uid) || 'null'); } catch (e) { return null; } }
  };
  window.Sesi = Sesi;

  // ---------- Router ----------
  var Halaman = {};
  var niatTerakhir = {};
  var Router = {
    seq: 0, ctx: null,
    daftar: function (id, def) { Halaman[id] = def; },
    parse: function () { var h = location.hash.replace(/^#\/?/, ''), p = h.split('?'), q = {}; (p[1] || '').split('&').forEach(function (kv) { if (!kv) return; var a = kv.split('='); q[decodeURIComponent(a[0])] = decodeURIComponent(a[1] || ''); }); return { id: p[0], q: q }; },
    pergi: function (id, q) { var qs = q && Object.keys(q).length ? '?' + Object.keys(q).map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(q[k]); }).join('&') : ''; var h = '#/' + id + qs; if (location.hash === h) Router.render(false); else location.hash = h; },
    tampilkan: function () { Router.render(false); },
    render: function (diam) {
      var r = this.parse(), id = r.id || Shell.awal(), def = Halaman[id];
      if (!def || !Shell.boleh(id)) { id = Shell.awal(); def = Halaman[id]; }
      var my = ++this.seq, el = document.createElement('div'); el.className = 'isi-hal'; var host = $('#isi'); if (!host || !def) return;
      var ctx = { id: id, q: r.q, el: el, selesai: false, timers: [], basi: function () { return my !== Router.seq; }, nanti: function (fn) { (ctx.setelah = ctx.setelah || []).push(fn); },
        on: function (ev, sel, fn) { el.addEventListener(ev, function (e) { var t = e.target.closest ? e.target.closest(sel) : null; if (t && el.contains(t)) fn(e, t); }); },
        aksi: function (peta) { el.addEventListener('click', function (e) { var t = e.target.closest('[data-aksi]'); if (!t || !el.contains(t)) return; var f = peta[t.getAttribute('data-aksi')]; if (f) { e.preventDefault(); f(t, e); } }); },
        poll: function (ms, daftar) { var iv = setInterval(function () { if (document.hidden || ctx.basi()) return; Data.segarkan(daftar()); }, ms); ctx.timers.push(iv); } };
      if (this.ctx) this.ctx.timers.forEach(clearInterval); this.ctx = ctx; Shell.tandaiMenu(id); document.title = (def.judul ? def.judul + ' · ' : '') + (Shell.brand().madrasah || CFG.NAMA_APP);
      var skT = diam ? null : setTimeout(function () { if (!ctx.basi() && !ctx.selesai) host.innerHTML = U.skeleton(def.kerangka); }, 160), y = window.scrollY;
      Promise.resolve(def.render(ctx)).then(function () {
        clearTimeout(skT); if (ctx.basi()) return; ctx.selesai = true; host.innerHTML = ''; host.appendChild(el); host.classList.remove('memuat-ulang');
        (ctx.setelah || []).forEach(function (f) { try { f(); } catch (e) { console.error(e); } }); if (diam) window.scrollTo(0, y); else window.scrollTo(0, 0); Shell.tutupMobile();
      }).catch(function (er) {
        clearTimeout(skT); if (ctx.basi()) return; ctx.selesai = true;
        host.innerHTML = '<div class="card kosong">' + I('alert') + '<b>' + esc(er && er.code === 'JARINGAN' ? 'Tidak dapat terhubung' : 'Gagal memuat halaman') + '</b>' + esc((er && er.message) || '') + '<div style="margin-top:14px"><button class="btn dark" data-ulang>' + I('refresh') + 'Coba lagi</button></div></div>';
        var b = $('[data-ulang]', host); if (b) b.onclick = function () { Router.render(false); }; host.classList.remove('memuat-ulang');
      });
    },
    segarkanDiam: debounce(function () { if (Router.ctx && !Router.ctx.basi() && Router.ctx.selesai) Router.render(true); }, 120),
    segarkanSegera: function () { if (Router.ctx && !Router.ctx.basi() && Router.ctx.selesai) Router.render(true); },   // tanpa jeda: dipakai setelah pembaruan optimistis
    muatUlang: function () { var h = $('#isi'); if (h) h.classList.add('memuat-ulang'); Router.render(true); }
  };
  window.Router = Router; window.Halaman = Halaman;
  window.addEventListener('hashchange', function () { if (Sesi.me && Sesi.me.role !== 'peserta' && Shell.terpasang) Router.tampilkan(); });

  // ---------- Shell (admin) — persis desain Stitch: sidebar 220px, header 64px, bilah bawah ----------
  var Shell = {
    terpasang: false, boot: null,
    brand: function () { return (this.boot && this.boot.brand) || {}; },
    logo: function () { return this.brand().logo || CFG.LOGO_BAWAAN || 'assets/logo.svg'; },
    awal: function () { return 'dashboard'; },
    boleh: function (id) { return !!this.boot && this.boot.menu.some(function (m) { return m.id === id; }); },
    pasang: function (boot) {
      this.boot = boot; var b = boot.brand || {}, me = boot.me, logo = this.logo(), jml = (boot.badge && boot.badge.antrian) || 0;
      $('#app').innerHTML = '<div class="shell" id="shell"><aside class="side" id="side" aria-label="Menu utama"><div class="atas"><div class="brand"><img src="' + esc(logo) + '" alt="" data-fb="logo"><div><b>CBT Ujian</b><span>' + esc(b.madrasah || '') + '</span></div></div><nav id="menu"></nav></div><div class="bawah"><button class="mn" id="btnCollapse">' + I('collapse', 's') + 'Collapse</button><button class="mn" id="btnKeluar">' + I('logout', 's') + 'Logout</button></div></aside><div class="scrim" id="scrim"></div>' +
        '<div class="main"><header class="top"><div class="kiri"><button class="ib mn" id="btnMenu" aria-label="Menu">' + I('menu') + '</button><img class="logo-h" src="' + esc(logo) + '" alt="" data-fb="logo"><span class="judul-app">CBT Ujian ' + esc(b.madrasah || '') + '</span><div class="cari">' + I('search', 's') + '<input id="cariGlobal" placeholder="Cari peserta, soal, atau ruang" aria-label="Cari"></div></div>' +
        '<div class="kanan"><button class="ib" id="btnSegar" title="Segarkan data" aria-label="Segarkan">' + I('refresh') + '</button>' + (boot.terpusat ? '<button class="ib" id="btnBell" title="Notifikasi" aria-label="Notifikasi">' + I('bell') + '<span id="bdBell" class="' + (jml ? '' : 'hide') + '" style="position:absolute;top:5px;right:5px;width:8px;height:8px;border-radius:50%;background:var(--err)"></span></button>' : '') +
        '<div class="user"><div class="nm"><b>' + esc(me.nama) + '</b><span>' + esc(({ superadmin: 'Super Admin', admin: 'Admin / Proktor', pengawas: 'Pengawas Ruang', guru: 'Guru' })[me.role] || me.role) + '</span></div><div class="av">' + I('user', 's') + '</div></div></div></header>' +
        '<main class="isi" id="isi" tabindex="-1"></main><footer class="foot"><span class="grow" id="footTeks">Filter berdasarkan Tahun Ajaran, Ruang, dan Tanggal.</span><span class="sm" id="footMs"></span><div class="fi"><button id="fFilter" title="Ke filter" aria-label="Filter">' + I('filter') + '</button><button id="fUnduh" title="Unduh tabel (CSV)" aria-label="Unduh">' + I('download') + '</button><button id="fBantu" title="Bantuan" aria-label="Bantuan">' + I('help') + '</button></div></footer></div></div>';
      this.terpasang = true; this.gambarMenu();
      var sh = $('#shell'), self = this;
      $('#btnMenu').onclick = function () { if (window.innerWidth <= 900) { sh.classList.toggle('buka'); $('#scrim').classList.toggle('on', sh.classList.contains('buka')); } else sh.classList.toggle('collapsed'); };
      $('#btnCollapse').onclick = function () { if (window.innerWidth <= 900) self.tutupMobile(); else sh.classList.toggle('collapsed'); }; $('#scrim').onclick = function () { self.tutupMobile(); };
      $('#btnKeluar').onclick = function () { Dlg.konfirmasi('Keluar dari aplikasi?', { ya: 'Keluar' }).then(function (y) { if (y) Sesi.keluar(); }); };
      $('#btnSegar').onclick = function () { self.segarkan(); };
      var bell = $('#btnBell'); if (bell) bell.onclick = function () { Router.pergi('notifikasi'); };
      $('#fFilter').onclick = function () { var f = $('.filter, .filter-card, .alat', $('#isi')); if (f) { f.scrollIntoView({ behavior: 'smooth', block: 'center' }); var i = $('select,input', f); if (i) i.focus(); } else Toast.info('Halaman ini tidak memiliki filter.'); };
      $('#fUnduh').onclick = function () { var b = $('[data-aksi="csv"]', $('#isi')); if (b) b.click(); else Toast.info('Tidak ada tabel yang bisa diunduh di halaman ini.'); };
      $('#fBantu').onclick = function () { Dlg.info('Bantuan singkat', '<ul style="margin:0;padding-left:18px;line-height:26px"><li><b>Dashboard</b>: ringkasan ujian yang sedang berjalan.</li><li><b>Live Monitoring</b>: pantau siswa secara langsung; <b>Log Pelanggaran</b>: riwayat keluar halaman ujian.</li><li><b>Jadwal &amp; Sesi</b>: buat sesi, aktifkan, tutup.</li><li>Tombol <b>segarkan</b> di bilah atas memuat ulang data halaman ini.</li></ul>'); };
      $('#cariGlobal').addEventListener('keydown', function (e) { if (e.key !== 'Enter') return; var v = this.value.trim(); if (!v) return; var t = self.boleh('peserta') ? 'peserta' : (self.boleh('soal') ? 'soal' : 'dashboard'); HST[t + '.tabel'] = { q: v, p: 1 }; Router.pergi(t); });
      setInterval(function () { var f = $('#footMs'); if (f && API.lastMs) f.textContent = 'Server ' + API.lastMs + ' ms · v' + (API.versiServer || ''); }, 4000);
    },
    gambarMenu: function () {
      var g = {}, urut = []; this.boot.menu.forEach(function (m) { if (!g[m.grup]) { g[m.grup] = []; urut.push(m.grup); } g[m.grup].push(m); });
      $('#menu').innerHTML = urut.map(function (k) { return '<div class="grup"><div class="gl">' + esc(k) + '</div>' + g[k].map(function (m) { return '<a class="mn" href="#/' + m.id + '" data-m="' + m.id + '">' + I(m.ikon, 's') + '<span>' + esc(m.judul) + '</span>' + (m.id === 'notifikasi' && Shell.boot.badge && Shell.boot.badge.antrian ? '<span class="bd">' + Shell.boot.badge.antrian + '</span>' : '') + '</a>'; }).join('') + '</div>'; }).join('');
      var b = $('#bdBell'); if (b) b.classList.toggle('hide', !(this.boot.badge && this.boot.badge.antrian));
      if (Router.ctx) this.tandaiMenu(Router.ctx.id);
    },
    tandaiMenu: function (id) { $$('#menu a.mn').forEach(function (a) { a.classList.toggle('on', a.getAttribute('data-m') === id); }); },
    tutupMobile: function () { var sh = $('#shell'); if (sh) { sh.classList.remove('buka'); var s = $('#scrim'); if (s) s.classList.remove('on'); } },
    segarkan: function () { var c = Router.ctx, def = c && Halaman[c.id]; if (def && def.muat) { Data.segarkan(def.muat(c.q)); Toast.info('Menyegarkan data…'); } else Router.muatUlang(); },
    terapkanBoot: function (b) { this.boot = b; Sesi.simpanBoot(b); },
    /* Ambil lebih dulu SEMUA menu utama dalam satu batch begitu halaman pertama tampil; menu lain saat kursor/jari mendekat. */
    prefetchMenu: function () {
      var d = []; this.boot.menu.forEach(function (m) { var h = Halaman[m.id]; if (h && h.muat && m.id !== 'dashboard' && m.id !== 'monitoring' && m.id !== 'pelanggaran') d = d.concat(h.muat({})); }); Data.prefetch(d.slice(0, 10), true);
      ['mouseover', 'touchstart', 'focusin'].forEach(function (ev) { document.addEventListener(ev, function (e) { var a = e.target.closest && e.target.closest('a.mn[data-m]'); if (!a) return; var id = a.getAttribute('data-m'), h = Halaman[id]; if (!h || !h.muat || Date.now() - (niatTerakhir[id] || 0) < 30000) return; niatTerakhir[id] = Date.now(); Data.prefetch(h.muat({}), true); }, { passive: true }); });
    }
  };
  window.Shell = Shell;
})();
