/* app.js — titik masuk: konfigurasi, login, verifikasi publik, pasang PWA */
(function () {
  'use strict';
  var $ = U.$, esc = U.esc, CFG = window.CONFIG || {};
  var App = {};
  window.App = App;

  function brandCache() { try { return JSON.parse(localStorage.getItem('cbt_brand') || '{}'); } catch (e) { return {}; } }
  function logoSrc(b) { return esc((b && b.logo) || 'assets/logo.svg'); }

  // ---------- Konfigurasi belum diisi ----------
  function layarKonfigurasi() {
    $('#app').innerHTML = '<div class="pusat"><div class="kartu" style="text-align:left"><img class="logo" style="margin:0 auto" src="assets/logo.svg" alt=""><h2 class="c">Aplikasi belum dikonfigurasi</h2><p>Buka berkas <b>js/config.js</b>, lalu ganti nilai <code>GAS_API_URL</code> dengan URL Web App Google Apps Script Anda (berakhiran <code>/exec</code>).</p><div class="info-box">' + I('info') + '<span>Langkah lengkapnya ada di <b>PANDUAN-INSTALASI.md</b>. Setelah diubah, unggah ulang berkas ke GitHub dan muat ulang halaman ini.</span></div></div></div>';
  }

  // ---------- Login ----------
  var modeStaf = false;
  App.login = function (pesan) {
    Exam.reset(); var b = brandCache();
    $('#app').innerHTML = '<div class="login"><div class="kartu"><img class="logo" src="' + logoSrc(b) + '" alt="Logo" data-fb="logo"><span class="tag">CBT Ujian Madrasah • <span id="lgNama">' + esc(b.madrasah || 'MI. Raudlatus Shalihin') + '</span></span><div><h1 id="lgJudul"></h1><p class="sub" id="lgSub"></p></div><form id="lgForm" novalidate></form><div class="ganti"><button type="button" id="lgGanti"></button></div><div class="foot-k">Dikembangkan oleh Tim IT ' + esc(b.madrasah || 'MI. Raudlatus Shalihin') + ' • Versi ' + esc(CFG.VERSI || '1.0') + '</div></div></div>';
    gambarForm(); if (pesan) UI.Toast.warn(pesan);
    API.panggil('auth.config', {}, { diam: true, tanpaEfek: true }).then(function (c) { var n = { madrasah: c.madrasah, logo: c.logo, tahun: c.tahun }; localStorage.setItem('cbt_brand', JSON.stringify(n)); var e = $('#lgNama'); if (e) e.textContent = c.madrasah; }, function () { });
    API.hangatkan('login'); pasangBanner();
  };
  function gambarForm() {
    var f = $('#lgForm'); if (!f) return;
    $('#lgJudul').textContent = modeStaf ? 'Masuk Staf' : 'Login Ujian'; $('#lgSub').innerHTML = modeStaf ? 'Untuk proktor, pengawas ruang, dan guru.' : 'Silakan masuk dengan NISN dan token<br>dari pengawas.';
    $('#lgGanti').textContent = modeStaf ? '← Kembali ke login peserta' : 'Masuk sebagai Proktor / Pengawas / Guru'; $('#lgGanti').onclick = function () { modeStaf = !modeStaf; gambarForm(); };
    f.className = 'col'; f.style.gap = '14px';
    f.innerHTML = modeStaf ?
      '<label class="f"><span>Nama pengguna</span><div class="field-icon"><input class="in" name="u" autocomplete="username" autocapitalize="none" spellcheck="false" required>' + I('user') + '</div></label><label class="f"><span>Kata sandi</span><div class="field-icon"><input class="in" name="p" type="password" autocomplete="current-password" required>' + I('lock') + '</div></label><div class="errtxt hide" id="lgErr"></div><button class="btn pri blok" id="lgBtn" type="submit">Masuk' + I('arrowr') + '</button>' :
      '<label class="f"><div class="row between"><span>NISN</span><span class="hint">10 Digit</span></div><div class="field-icon"><input class="in" name="n" inputmode="numeric" autocomplete="off" maxlength="12" placeholder="Contoh: 0123456789" required>' + I('idcard') + '</div></label><label class="f"><div class="row between"><span>Kode Token</span><span class="hint">6 Karakter</span></div><div class="field-icon"><input class="in" name="t" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="10" placeholder="Masukkan kode token" style="text-transform:uppercase" required>' + I('key') + '</div></label><div class="errtxt hide" id="lgErr"></div><button class="btn pri blok" id="lgBtn" type="submit">Masuk' + I('arrowr') + '</button><div class="info-box">' + I('info') + '<span>Minta kode token kepada pengawas ruang.</span></div>';
    f.onsubmit = function (e) { e.preventDefault(); modeStaf ? loginStaf(f) : loginPeserta(f); };
    var i = f.querySelector('input'); if (i && window.innerWidth > 700) i.focus();
  }
  function galatLogin(m) { var e = $('#lgErr'); if (e) { e.textContent = m; e.classList.remove('hide'); } }
  function tombol(b, on) { b.classList.toggle('load', on); b.disabled = on; }
  function loginPeserta(f) {
    var n = f.n.value.replace(/\D/g, ''), t = f.t.value.trim(), b = $('#lgBtn'); $('#lgErr').classList.add('hide');
    if (!n || !t) return galatLogin('NISN dan token wajib diisi.'); tombol(b, true);
    API.panggil('auth.loginPeserta', { nisn: n, token: t }, { tanpaEfek: true }).then(function (d) {
      var br = brandCache(); Sesi.simpan(d.token, { id: d.peserta.nisn, nama: d.peserta.nama, role: 'peserta' }, { peserta: d.peserta, sesi: d.sesi, status: d.status, logo: br.logo || '' });
      Exam.konfirmasi({ peserta: d.peserta, sesi: d.sesi, status: d.status });
    }, function (e) { tombol(b, false); galatLogin(e.message); });
  }
  function loginStaf(f) {
    var u = f.u.value.trim(), p = f.p.value, b = $('#lgBtn'); $('#lgErr').classList.add('hide'); if (!u || !p) return galatLogin('Nama pengguna dan kata sandi wajib diisi.'); tombol(b, true);
    var minta = [['auth.boot', {}], ['dash.data', {}]];
    API.panggil('auth.loginStaf', { username: u, password: p }, { sesudah: minta, lengkap: true, batasMs: 60000 }).then(function (res) {
      var d = res.data, boot = res.sesudah && res.sesudah[0] && res.sesudah[0].ok ? res.sesudah[0].data : null; Sesi.simpan(d.token, d.me);
      if (res.sesudah && res.sesudah[1] && res.sesudah[1].ok) Data.setelahTulis(minta, res.sesudah);
      if (d.darurat) UI.Toast.warn('Anda masuk dengan akses darurat. Buat akun admin biasa untuk pemakaian harian.');
      masukStaf(boot);
    }, function (e) { tombol(b, false); galatLogin(e.message); });
  }

  function masukStaf(boot) {
    var pasang = function (b) { Shell.pasang(b); Data.pulihkanSesi(); Sesi.simpanBoot(b); if (!location.hash || location.hash === '#' || location.hash === '#/') history.replaceState(null, '', '#/dashboard'); Router.tampilkan(); Shell.prefetchMenu(); API.hangatkan('app'); };
    if (boot) return pasang(boot);
    var tersimpan = Sesi.bootTersimpan();
    if (tersimpan) { pasang(tersimpan); API.panggil('auth.boot', {}, { diam: true, tanpaEfek: true }).then(function (b) { Shell.terapkanBoot(b); Shell.gambarMenu(); }, function () { }); return; }
    $('#app').innerHTML = '<div class="pusat"><div class="kartu"><img class="logo" style="margin:0 auto" src="assets/logo.svg" alt=""><div class="sk" style="height:14px;width:60%;margin:0 auto"></div></div></div>';
    API.panggil('auth.boot', {}, { tanpaEfek: true }).then(pasang, function (e) { if (e.code !== 'AUTH_REQUIRED') { $('#app').innerHTML = '<div class="pusat"><div class="kartu"><h2>Tidak dapat terhubung</h2><p class="muted">' + esc(e.message) + '</p><button class="btn dark" id="bUlang">Coba lagi</button></div></div>'; $('#bUlang').onclick = function () { masukStaf(); }; } });
  }

  // ---------- Verifikasi publik ----------
  function layarVerifikasi(kode) {
    var b = brandCache();
    $('#app').innerHTML = '<div class="pusat"><div class="kartu" id="vk"><img class="logo" style="margin:0 auto" src="' + logoSrc(b) + '" alt="" data-fb="logo"><h2>Verifikasi keaslian</h2><div class="sk" style="height:90px"></div></div></div>';
    API.panggil('verif.cek', { kode: kode }, { tanpaEfek: true }).then(function (r) {
      var rows = r.sah ? [['Jenis', r.jenis], ['Madrasah', r.madrasah]].concat(r.nama ? [['Nama', r.nama], ['Kelas', r.kelas], ['Ruang', r.ruang || '—'], ['No. Peserta', r.nomor || '—']] : [['Nomor', r.nomor], ['Diterbitkan', U.waktu(r.terbit)], ['Penandatangan', (r.penandatangan || []).join('; ')], ['Sidik PDF', (r.hash || '') + '…']]) : [];
      $('#vk').innerHTML = '<img class="logo" style="margin:0 auto" src="' + logoSrc(b) + '" alt="" data-fb="logo">' + (r.sah ? '<div class="info-box ok" style="justify-content:center;font-size:16px;font-weight:700">' + I('checkc', 'l') + 'DOKUMEN ASLI</div><dl class="dl">' + rows.map(function (x) { return '<dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd>'; }).join('') + '</dl>' : '<div class="info-box err" style="justify-content:center;font-size:16px;font-weight:700">' + I('alert', 'l') + 'TIDAK DITEMUKAN / TIDAK SAH</div><p class="muted">Kode verifikasi tidak cocok dengan data yang tercatat. Dokumen ini mungkin palsu atau kodenya keliru.</p>') + '<a class="btn out" href="#/">Ke halaman utama</a>';
    }, function (e) { $('#vk').innerHTML = '<h2>Gagal memeriksa</h2><p class="muted">' + esc(e.message) + '</p>'; });
  }

  // ---------- PWA ----------
  var tundaPasang = null;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); tundaPasang = e; pasangBanner(); });
  function pasangBanner() {
    if (localStorage.getItem('cbt_pwa_tutup') || window.matchMedia('(display-mode: standalone)').matches || navigator.standalone) return;
    var ios = /iphone|ipad|ipod/i.test(navigator.userAgent), ada = document.getElementById('pwaBanner'); if (ada || !(tundaPasang || ios)) return; if (!document.querySelector('.login')) return;
    var d = document.createElement('div'); d.className = 'pasang'; d.id = 'pwaBanner';
    d.innerHTML = '<img class="logo" style="width:40px;height:40px" src="assets/logo.svg" alt=""><div class="grow"><b>Pasang aplikasi di HP</b><div class="sm muted">' + (tundaPasang ? 'Buka lebih cepat dari layar utama, layar penuh.' : 'Ketuk Bagikan <b>⎋</b> lalu "Tambahkan ke Layar Utama".') + '</div></div>' + (tundaPasang ? '<button class="btn dark sm" id="pwaYa">Pasang</button>' : '') + '<button class="btn ghost sm ic" id="pwaX" aria-label="Tutup">' + I('x', 's') + '</button>';
    document.body.appendChild(d); $('#pwaX').onclick = function () { localStorage.setItem('cbt_pwa_tutup', '1'); d.remove(); };
    var y = $('#pwaYa'); if (y) y.onclick = function () { tundaPasang.prompt(); tundaPasang.userChoice.then(function () { tundaPasang = null; d.remove(); }); };
  }
  window.addEventListener('appinstalled', function () { var d = document.getElementById('pwaBanner'); if (d) d.remove(); UI.Toast.ok('Aplikasi terpasang.'); });

  // Gambar gagal dimuat (CSP melarang onerror inline): logo → bawaan, QR → disembunyikan
  document.addEventListener('error', function (e) { var t = e.target; if (!t || t.tagName !== 'IMG' || t.getAttribute('data-gagal')) return; var m = t.getAttribute('data-fb'); if (!m) return; t.setAttribute('data-gagal', '1'); if (m === 'logo') t.src = 'assets/logo.svg'; else t.style.visibility = 'hidden'; }, true);

  // ---------- Mulai ----------
  App.mulai = function () {
    if (!CFG.GAS_API_URL || /GANTI_DENGAN/.test(CFG.GAS_API_URL)) return layarKonfigurasi();
    if (/^#\/verifikasi\//.test(location.hash)) return layarVerifikasi(decodeURIComponent(location.hash.replace('#/verifikasi/', '')));
    var s = Sesi.muat();
    if (!s) return App.login();
    if (s.me.role === 'peserta') return Exam.lanjut();
    masukStaf();
  };
  window.addEventListener('hashchange', function () { if (/^#\/verifikasi\//.test(location.hash)) layarVerifikasi(decodeURIComponent(location.hash.replace('#/verifikasi/', ''))); });
  window.addEventListener('online', function () { UI.Toast.ok('Koneksi kembali tersambung.'); });
  window.addEventListener('offline', function () { UI.Toast.warn('Anda sedang offline.'); });
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () { }); });
  document.addEventListener('DOMContentLoaded', App.mulai);
})();
