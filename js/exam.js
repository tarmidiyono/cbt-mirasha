/* exam.js — Alur peserta: konfirmasi → ujian → hasil.
 * Tahan jaringan buruk: jawaban disimpan lokal dulu, dikirim bertahap (debounce + detak 20 dtk), antre saat offline, kirim ulang otomatis.
 * Waktu mengikuti SERVER (selisih jam dihitung ulang tiap respons). Kunci jawaban tidak pernah ada di peramban. */
(function () {
  'use strict';
  var $ = U.$, esc = U.esc, S = null;
  var HURUF = 'ABCDEFGHIJ';
  var Exam = { aktif: false };
  window.Exam = Exam;

  function dev() { var d = localStorage.getItem('cbt_dev'); if (!d) { d = Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); localStorage.setItem('cbt_dev', d); } return d; }
  function kunciLokal(k) { return 'cbt_' + k + '_' + ((Sesi.ekstra && Sesi.ekstra.sesi && Sesi.ekstra.sesi.id) || '') + '_' + Sesi.uid; }
  function pernah() { return !!localStorage.getItem(kunciLokal('mulai')); }
  function logo() { var b = Sesi.ekstra && Sesi.ekstra.logo; return '<img class="logo" src="' + esc(b || 'assets/logo.svg') + '" alt="" data-fb="logo">'; }
  function layar(html) { $('#app').innerHTML = html; window.scrollTo(0, 0); }

  Exam.reset = function () { Exam.aktif = false; Exam.henti(); S = null; };
  Exam.henti = function () {
    if (!S) return; clearInterval(S.tTimer); clearInterval(S.tHb); clearTimeout(S.tDebounce); window.removeEventListener('beforeunload', cegahTutup);
    document.removeEventListener('visibilitychange', onVis); window.removeEventListener('blur', onBlur); document.removeEventListener('keydown', onKey, true); document.removeEventListener('fullscreenchange', onFs);
    document.removeEventListener('copy', blok, true); document.removeEventListener('cut', blok, true); document.removeEventListener('contextmenu', blok, true); window.removeEventListener('online', onOnline); window.removeEventListener('offline', onOffline);
  };

  // ---------- 1. Konfirmasi data ----------
  Exam.konfirmasi = function (d) {
    Exam.aktif = false; var p = d.peserta, s = d.sesi;
    if (d.status === 'selesai') { return Exam.hasilDariServer(); }
    layar('<div class="pusat"><div class="kartu">' + logo() + '<div><span class="tag-bacaan" style="margin-bottom:10px">' + I('shield', 's') + 'Konfirmasi data</span><h1 style="margin-top:8px">Halo, ' + esc(p.nama.split(' ')[0]) + '</h1><p class="muted" style="margin-top:4px">Pastikan data berikut sudah benar sebelum memulai.</p></div>' +
      '<dl class="dl"><dt>Nama</dt><dd>' + esc(p.nama) + '</dd><dt>NISN</dt><dd>' + esc(p.nisn) + '</dd><dt>Kelas</dt><dd>' + esc(p.kelas) + '</dd><dt>Ruang</dt><dd>' + esc(p.ruang || '—') + '</dd><dt>Mata pelajaran</dt><dd>' + esc(s.mapel) + '</dd><dt>Durasi</dt><dd>' + s.durasi + ' menit</dd></dl>' +
      (d.status === 'lanjut' ? '<div class="info-box ok">' + I('info') + '<span>Ujian Anda sudah berjalan. Waktu tetap berjalan sejak pertama kali dimulai. Lanjutkan dari jawaban terakhir.</span></div>' : '<div class="info-box warn">' + I('clock') + '<span>Setelah menekan <b>Mulai</b>, waktu berjalan dan tidak bisa dihentikan.</span></div>') +
      '<label class="chk" style="justify-content:center"><input type="checkbox" id="cekData"> Saya sudah memastikan data saya benar.</label>' +
      '<div class="row"><button class="btn out grow lg" id="bKembali">' + I('arrowl') + 'Kembali</button><button class="btn pri grow lg off" id="bMulai">' + (d.status === 'lanjut' ? 'Lanjutkan' : 'Mulai Ujian') + I('arrowr') + '</button></div></div></div>');
    $('#cekData').onchange = function () { $('#bMulai').classList.toggle('off', !this.checked); };
    $('#bKembali').onclick = function () { Sesi.keluar(); };
    $('#bMulai').onclick = function () { var b = this; if (b.classList.contains('off')) return; try { var el = document.documentElement; if (el.requestFullscreen) el.requestFullscreen({ navigationUI: 'hide' }).then(function () { S && (S.fsMasuk = true); }, function () { }); } catch (e) { } Exam.mulai(b); };
  };

  Exam.lanjut = function () {
    var e = Sesi.ekstra; if (!e || !e.sesi) { Sesi.hapus(); return App.login(); }
    Exam.konfirmasi({ peserta: e.peserta, sesi: e.sesi, status: pernah() ? 'lanjut' : (e.status || 'siap') });
  };

  // ---------- 2. Mulai ----------
  Exam.mulai = function (btn) {
    if (btn) { btn.classList.add('load'); btn.disabled = true; }
    API.panggil('ujian.mulai', { dev: dev(), pernah: pernah() }, { batasMs: 30000 }).then(function (r) {
      if (r.selesai) return Exam.hasil(r);
      localStorage.setItem(kunciLokal('mulai'), '1');
      var loc = {}; try { loc = JSON.parse(localStorage.getItem(kunciLokal('p')) || '{}'); } catch (e) { }
      var a = Object.assign({}, r.a), rg = Object.assign({}, r.r), dA = loc.dA || {}, dR = loc.dR || {};
      Object.keys(dA).forEach(function (k) { if (dA[k] === null) delete a[k]; else a[k] = dA[k]; }); Object.keys(dR).forEach(function (k) { if (!dR[k]) delete rg[k]; else rg[k] = 1; });
      Object.keys(loc.a || {}).forEach(function (k) { if (!(k in a)) { a[k] = loc.a[k]; dA[k] = loc.a[k]; } }); Object.keys(loc.r || {}).forEach(function (k) { if (loc.r[k] && !(k in rg)) { rg[k] = 1; dR[k] = 1; } });   // jawaban lokal yang belum ada di server dikirim ulang
      S = { sesi: r.sesi, soal: r.soal, stim: r.stimulus, a: a, r: rg, dA: dA, dR: dR, ev: [], idx: 0, off: r.sekarang - Date.now(), deadline: r.deadline, kirim: false, selesai: false, lastEv: {}, status: 'ok', fsMasuk: !!document.fullscreenElement };
      var terakhir = +localStorage.getItem(kunciLokal('idx')) || 0; S.idx = Math.min(terakhir, S.soal.length - 1);
      Exam.aktif = true; gambar(); pasangPengaman();
      if (Object.keys(dA).length || Object.keys(dR).length) kirim();
    }, function (er) {
      if (btn) { btn.classList.remove('load'); btn.disabled = false; }
      if (er.code === 'AUTH_REQUIRED') return;
      Toast(er.message, er.code === 'JARINGAN' ? 'warn' : 'err');
    });
  };
  function Toast(m, j) { UI.Toast.tampil(m, j, 6000); }

  // ---------- 3. Tampilan ujian ----------
  function waktuSisa() { return Math.max(0, Math.round((S.deadline - (Date.now() + S.off)) / 1000)); }
  function jawab(i) { var s = S.soal[i], a = S.a[s.id]; if (a === undefined || a === null) return false; if (Array.isArray(a)) return s.tipe === 'BS' ? a.some(function (x) { return x !== null; }) : a.length > 0; return true; }
  function gambar() {
    var b = S.soal[S.idx], st = b.sid ? S.stim[b.sid] : null, total = S.soal.length;
    $('#app').innerHTML = '<div class="uj" id="uj"><div id="barOff" class="offline-bar hide">' + I('wifioff', 's') + ' Koneksi terputus — jawaban disimpan di perangkat dan dikirim otomatis saat tersambung.</div>' +
      '<header class="uj-top"><div class="mapel"><small>Ujian berbasis komputer</small><b>' + esc(S.sesi.mapel) + '</b></div><div class="timer" id="timer">' + I('timer') + '<span id="timerT">--:--</span></div><div class="nomor">Soal <b id="nomorT"></b></div></header>' +
      '<div class="uj-body ' + (st ? '' : 'tanpa-stimulus') + '" id="ujBody"></div>' +
      '<footer class="uj-bawah"><button class="btn out" id="bPrev">' + I('arrowl') + '<span class="tx-btn">Sebelumnya</span></button><button class="btn ragu" id="bRagu">' + I('flag') + '<span class="tx-btn">Ragu-ragu</span></button><button class="btn pri" id="bNext"><span class="tx-btn">Berikutnya</span>' + I('arrowr') + '</button></footer></div>';
    $('#bPrev').onclick = function () { pindah(S.idx - 1); }; $('#bNext').onclick = function () { if (S.idx >= S.soal.length - 1) tanyaSelesai(); else pindah(S.idx + 1); }; $('#bRagu').onclick = function () { var id = S.soal[S.idx].id; if (S.r[id]) { delete S.r[id]; S.dR[id] = 0; } else { S.r[id] = 1; S.dR[id] = 1; } ubah(); gambarSoal(); };
    gambarSoal(); jalankanTimer();
  }
  function gambarSoal() {
    var i = S.idx, s = S.soal[i], st = s.sid ? S.stim[s.sid] : null, total = S.soal.length, a = S.a[s.id];
    $('#nomorT').textContent = (i + 1) + ' / ' + total;
    var stimHtml = '', isi = '';
    if (st) stimHtml = '<div class="stim"><div class="row between"><span class="tag-bacaan">' + I('book', 's') + (st.jenis === 'gambar' ? 'Gambar' : 'Bacaan') + '</span><span class="muted sm">' + esc(st.judul || '') + '</span></div>' + (st.isi ? '<div class="isi-teks">' + esc(st.isi) + '</div>' : '') + (st.img ? '<img src="' + esc(st.img) + '" alt="Gambar stimulus" loading="lazy" referrerpolicy="no-referrer">' : '') + '</div>';
    if (s.tipe === 'BS') {
      isi = s.o.map(function (o, k) { var v = Array.isArray(a) ? a[k] : null; return '<div class="bs-baris"><div class="tx">' + esc(o.t) + '</div><div class="seg"><button data-bs="' + k + ':1" class="' + (v === true ? 'on t' : '') + '">Benar</button><button data-bs="' + k + ':0" class="' + (v === false ? 'on f' : '') + '">Salah</button></div></div>'; }).join('');
    } else {
      isi = s.o.map(function (o, k) { var on = s.tipe === 'PG' ? a === o.i : (Array.isArray(a) && a.indexOf(o.i) >= 0); return '<button class="opsi ' + (on ? 'on ' : '') + (s.tipe === 'PGK' ? 'kotak' : '') + '" data-op="' + o.i + '" aria-pressed="' + on + '"><span class="h">' + HURUF[k] + '</span><span>' + esc(o.t) + '</span><span class="cek">' + I('checkc', 'l') + '</span></button>'; }).join('');
    }
    var petunjuk = s.tipe === 'PGK' ? 'Pilih lebih dari satu jawaban yang benar.' : (s.tipe === 'BS' ? 'Tentukan Benar atau Salah untuk setiap pernyataan.' : '');
    var soalHtml = '<div class="soal"><div class="kep"><span class="no">Soal No. ' + (i + 1) + '</span><span class="muted sm">' + ({ PG: 'Pilihan Ganda', PGK: 'Pilihan Ganda Kompleks', BS: 'Benar / Salah' })[s.tipe] + '</span><span class="save" id="stSave">' + I('cloud', 's') + 'Tersimpan</span></div><div class="q">' + esc(s.q) + '</div>' + (petunjuk ? '<p class="muted sm" style="margin:-6px 0 12px">' + petunjuk + '</p>' : '') + isi + '</div>';
    var nav = '<div class="navs"><div class="judul-n"><h3>Navigasi Nomor Soal</h3><div class="legenda"><span><i style="background:var(--primary-c)"></i>Dijawab</span><span><i style="background:#ecbbb6"></i>Ragu-ragu</span><span><i style="background:var(--s-high)"></i>Belum</span></div></div><div class="grid-no">' +
      S.soal.map(function (x, k) { return '<button data-go="' + k + '" class="' + (k === i ? 'cur' : (S.r[x.id] ? 'rg' : (jawab(k) ? 'dj' : ''))) + '" aria-label="Soal ' + (k + 1) + '">' + (k + 1) + '</button>'; }).join('') + '</div></div>';
    $('#ujBody').className = 'uj-body ' + (st ? '' : 'tanpa-stimulus');
    $('#ujBody').innerHTML = st ? '<div class="uj-kiri">' + stimHtml + '</div><div class="uj-kanan">' + soalHtml + nav + '</div>' : '<div class="uj-kiri">' + soalHtml + '</div><div class="uj-kanan">' + nav + '</div>';
    $('#bPrev').classList.toggle('off', i === 0); $('#bRagu').classList.toggle('on', !!S.r[s.id]);
    $('#bNext').innerHTML = i >= total - 1 ? '<span class="tx-btn">Selesai</span>' + I('check') : '<span class="tx-btn">Berikutnya</span>' + I('arrowr');
    var body = $('#ujBody');
    body.onclick = function (e) {
      var t = e.target.closest('[data-op],[data-bs],[data-go]'); if (!t) return;
      if (t.hasAttribute('data-go')) return pindah(+t.getAttribute('data-go'));
      var id = s.id;
      if (t.hasAttribute('data-op')) { var v = +t.getAttribute('data-op');
        if (s.tipe === 'PG') S.a[id] = v; else { var arr = Array.isArray(S.a[id]) ? S.a[id].slice() : [], p = arr.indexOf(v); if (p >= 0) arr.splice(p, 1); else arr.push(v); arr.sort(function (x, y) { return x - y; }); if (arr.length) S.a[id] = arr; else delete S.a[id]; }
      } else { var q = t.getAttribute('data-bs').split(':'), k = +q[0], bv = q[1] === '1', ar = Array.isArray(S.a[id]) ? S.a[id].slice() : s.o.map(function () { return null; }); ar[k] = ar[k] === bv ? null : bv; S.a[id] = ar; }
      S.dA[id] = S.a[id] === undefined ? null : S.a[id]; ubah(); gambarSoal();
    };
    localStorage.setItem(kunciLokal('idx'), S.idx);
  }
  function pindah(n) { if (n < 0 || n >= S.soal.length) return; S.idx = n; gambarSoal(); window.scrollTo(0, 0); }
  function setStatus(s) {
    S.status = s; var e = $('#stSave'); if (e) { e.className = 'save' + (s === 'antri' ? ' antri' : s === 'putus' ? ' putus' : ''); e.innerHTML = I(s === 'putus' ? 'wifioff' : 'cloud', 's') + (s === 'ok' ? 'Tersimpan' : s === 'antri' ? 'Menyimpan…' : 'Belum terkirim'); }
    var b = $('#barOff'); if (b) b.classList.toggle('hide', s !== 'putus');
  }
  function persistLokal() { try { localStorage.setItem(kunciLokal('p'), JSON.stringify({ dA: S.dA, dR: S.dR, a: S.a, r: S.r })); } catch (e) { } }   // salinan penuh: pulih bila server kehilangan status
  function ubah() { persistLokal(); setStatus('antri'); clearTimeout(S.tDebounce); S.tDebounce = setTimeout(kirim, 2500); }

  // ---------- 4. Kirim berkala ----------
  function kirim() {
    if (!S || S.kirim || S.selesai) return; S.kirim = true; var A = S.dA, R = S.dR, ev = S.ev.splice(0, 5); S.dA = {}; S.dR = {};
    var adaData = Object.keys(A).length || Object.keys(R).length || ev.length; if (adaData) setStatus('antri');
    API.panggil('ujian.simpan', { dev: dev(), a: A, r: R, ev: ev }, { diam: true, tanpaEfek: true, batasMs: 15000 }).then(function (r) {
      S.kirim = false; if (!S) return; if (r.selesai || r.habis) { return akhirOtomatis(r); }
      S.off = r.sekarang - Date.now();
      if (!Object.keys(S.dA).length && !Object.keys(S.dR).length && typeof r.n === 'number' && r.n < Object.keys(S.a).length) { Object.assign(S.dA, S.a); Object.keys(S.r).forEach(function (k) { S.dR[k] = 1; }); }   // server kehilangan sebagian jawaban → kirim ulang semuanya
      setStatus(Object.keys(S.dA).length ? 'antri' : 'ok'); persistLokal(); if (Object.keys(S.dA).length || Object.keys(S.dR).length) { clearTimeout(S.tDebounce); S.tDebounce = setTimeout(kirim, 1500); }
    }, function (er) {
      if (!S) return; S.kirim = false;
      Object.keys(A).forEach(function (k) { if (!(k in S.dA)) S.dA[k] = A[k]; }); Object.keys(R).forEach(function (k) { if (!(k in S.dR)) S.dR[k] = R[k]; }); S.ev = ev.concat(S.ev);
      persistLokal(); if (er.code === 'PERANGKAT_LAIN') { blokPerangkat(er.message); return; } if (er.code === 'AUTH_REQUIRED') return;
      setStatus('putus'); clearTimeout(S.tDebounce); S.tDebounce = setTimeout(kirim, 6000);
    });
  }
  function blokPerangkat(m) { Exam.henti(); layar('<div class="pusat"><div class="kartu">' + logo() + '<h2>Ujian dibuka di perangkat lain</h2><p class="muted">' + esc(m) + '</p><button class="btn dark lg" id="bK">Kembali</button></div></div>'); $('#bK').onclick = function () { Sesi.keluar(); }; }

  function jalankanTimer() {
    clearInterval(S.tTimer); clearInterval(S.tHb);
    var tik = function () {
      var sisa = waktuSisa(), t = $('#timerT'), w = $('#timer'); if (!t) return;
      t.textContent = U.dur(sisa).replace(/^(\d\d:\d\d)$/, '$1'); w.className = 'timer' + (sisa <= 60 ? ' bahaya' : sisa <= 300 ? ' warn' : '');
      if (sisa <= 0 && !S.selesai) { S.selesai = true; clearInterval(S.tTimer); akhiri(true); }
    };
    tik(); S.tTimer = setInterval(tik, 500); S.tHb = setInterval(function () { if (!document.hidden || true) kirim(); }, 20000);
  }

  // ---------- 5. Selesai ----------
  function tanyaSelesai() {
    var kosong = S.soal.filter(function (s, i) { return !jawab(i); }).length, ragu = Object.keys(S.r).length;
    UI.Dlg.modal({ judul: 'Selesaikan ujian?', lebar: 'sempit', badan: '<p style="line-height:22px">Anda menjawab <b>' + (S.soal.length - kosong) + '</b> dari <b>' + S.soal.length + '</b> soal.' + (kosong ? ' <span style="color:var(--err)"><b>' + kosong + ' soal belum dijawab.</b></span>' : '') + (ragu ? ' ' + ragu + ' soal masih ditandai ragu-ragu.' : '') + '</p><p class="muted sm">Setelah diselesaikan, jawaban tidak dapat diubah.</p>',
      aksi: [{ label: 'Periksa lagi', kelas: 'out', fn: function (m) { m.tutup(); } }, { label: 'Ya, selesai', kelas: 'dark', fn: function (m, b) { m.tutup(); akhiri(false); } }] });
  }
  function akhiri(waktuHabis) {
    if (!S) return; S.selesai = true; clearTimeout(S.tDebounce);
    var coba = function () {
      var A = S.dA, R = S.dR; var kotak = UI.Dlg.modal({ judul: waktuHabis ? 'Waktu habis' : 'Mengirim jawaban…', lebar: 'sempit', kunci: true, badan: '<p class="c">' + (waktuHabis ? 'Waktu ujian telah habis. ' : '') + 'Jawaban Anda sedang dikirim, mohon tunggu…</p>' });
      API.panggil('ujian.selesai', { dev: dev(), a: A, r: R }, { diam: true, tanpaEfek: true, batasMs: 30000, ulang: true }).then(function (r) { kotak.tutup(); Exam.hasil(r); }, function (er) {
        kotak.tutup(); if (er.code === 'AUTH_REQUIRED') return;
        UI.Dlg.modal({ judul: 'Belum terkirim', lebar: 'sempit', kunci: true, badan: '<div class="info-box err">' + I('wifioff') + '<span>' + esc(er.message) + ' Jawaban Anda aman di perangkat ini. Periksa koneksi lalu coba lagi.</span></div>', aksi: [{ label: 'Kirim ulang', kelas: 'dark', fn: function (m) { m.tutup(); coba(); } }] });
      });
    }; coba();
  }
  function akhirOtomatis(r) { S.selesai = true; Exam.hasil(r); }

  // ---------- 6. Hasil ----------
  Exam.hasilDariServer = function () { API.panggil('ujian.hasil', {}, { tanpaEfek: true }).then(function (r) { Exam.hasil(r); }, function (er) { UI.Toast.err(er.message); Sesi.keluar(); }); };
  Exam.hasil = function (r) {
    Exam.aktif = false; Exam.henti(); try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) { }
    ['mulai', 'p', 'idx'].forEach(function (k) { localStorage.removeItem(kunciLokal(k)); });
    var tampil = r.tampil && r.skor != null, skor = tampil ? Number(r.skor) : 0, c = 2 * Math.PI * 70;
    layar('<div class="pusat"><div class="kartu">' + logo() + '<div><span class="pill ok">' + I('checkc', 's') + 'Ujian selesai</span><h1 style="margin-top:12px">Terima kasih!</h1></div>' +
      (tampil ? '<div class="cincin"><svg width="160" height="160" viewBox="0 0 160 160"><circle cx="80" cy="80" r="70" fill="none" stroke="#e6e9e7" stroke-width="14"/><circle cx="80" cy="80" r="70" fill="none" stroke="var(--accent-dim)" stroke-width="14" stroke-linecap="round" stroke-dasharray="' + (c * skor / 100) + ' ' + c + '"/></svg><b>' + (Math.round(skor * 10) / 10) + '</b></div>' + (r.benar != null ? '<p class="muted">Jawaban benar penuh: ' + r.benar + ' dari ' + r.total + ' soal</p>' : '') :
        '<div class="info-box">' + I('info') + '<span>Jawaban Anda sudah tersimpan. Nilai akan diumumkan oleh sekolah.</span></div>') +
      '<button class="btn dark lg" id="bSelesai">Keluar</button></div></div>');
    $('#bSelesai').onclick = function () { Sesi.keluar(); };
  };

  Exam.sesiHabis = function (pesan) {
    if (!S) { Sesi.hapus(); return App.login(pesan); }
    Exam.henti(); layar('<div class="pusat"><div class="kartu">' + logo() + '<h2>Sesi berakhir</h2><p class="muted">' + esc(pesan || 'Silakan masuk lagi dengan NISN dan token. Jawaban Anda tidak hilang.') + '</p><button class="btn dark lg" id="bK">Masuk lagi</button></div></div>');
    $('#bK').onclick = function () { Exam.aktif = false; S = null; Sesi.hapus(); App.login(); };
  };

  // ---------- 7. Pengaman dasar (mengurangi, bukan menghilangkan, kecurangan) ----------
  function catat(t) { if (!S || S.selesai) return; var n = Date.now(); if (S.lastEv[t] && n - S.lastEv[t] < 4000) return; S.lastEv[t] = n; S.ev.push({ t: t }); ubah(); toastPeringatan(); setTimeout(kirim, 300); }
  var tPer = 0;
  function toastPeringatan() { if (Date.now() - tPer < 8000) return; tPer = Date.now(); UI.Toast.warn('Aktivitas keluar halaman ujian tercatat dan dilaporkan kepada pengawas.'); }
  function onVis() { if (document.hidden) catat('hidden'); }
  function onBlur() { if (!document.hidden) catat('blur'); }
  function onFs() { if (!S || S.selesai) return; if (document.fullscreenElement) { S.fsMasuk = true; var b = $('#barFs'); if (b) b.remove(); } else if (S.fsMasuk) { catat('fs'); var u = $('#uj'); if (u && !$('#barFs')) { u.insertAdjacentHTML('afterbegin', '<div id="barFs" class="offline-bar" style="background:var(--err)">Anda keluar dari layar penuh. <button class="btn sm" style="margin-left:8px;min-height:26px" id="bFs">Kembali layar penuh</button></div>'); $('#bFs').onclick = function () { try { document.documentElement.requestFullscreen(); } catch (e) { } }; } } }
  function blok(e) { e.preventDefault(); catat('salin'); }
  function onKey(e) {
    if (!S || S.selesai) return; var k = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && ['c', 'p', 'u', 's', 'a', 'x'].indexOf(k) >= 0) { e.preventDefault(); if (k === 'c' || k === 'p') catat('salin'); return; }
    if (e.key === 'F12' || e.key === 'PrintScreen') { e.preventDefault(); catat('salin'); return; }
    if (e.target && /input|textarea|select/i.test(e.target.tagName)) return;
    if (e.key === 'ArrowRight') pindah(S.idx + 1); else if (e.key === 'ArrowLeft') pindah(S.idx - 1);
    else if (/^[a-e1-5]$/.test(k)) { var s = S.soal[S.idx]; if (s.tipe === 'PG') { var idx = isNaN(+k) ? k.charCodeAt(0) - 97 : +k - 1, o = s.o[idx]; if (o) { S.a[s.id] = o.i; S.dA[s.id] = o.i; ubah(); gambarSoal(); } } }
  }
  function onOnline() { setStatus('antri'); kirim(); } function onOffline() { setStatus('putus'); }
  function cegahTutup(e) { if (S && !S.selesai) { e.preventDefault(); e.returnValue = ''; return ''; } }
  function pasangPengaman() {
    window.addEventListener('beforeunload', cegahTutup); document.addEventListener('visibilitychange', onVis); window.addEventListener('blur', onBlur); document.addEventListener('keydown', onKey, true); document.addEventListener('fullscreenchange', onFs);
    document.addEventListener('copy', blok, true); document.addEventListener('cut', blok, true); document.addEventListener('contextmenu', blok, true); window.addEventListener('online', onOnline); window.addEventListener('offline', onOffline);
    if (!navigator.onLine) setStatus('putus');
  }
})();
