/* admin1.js — Dashboard, Live Monitoring, Sesi, Token, Peserta, Ruang, Stimulus, Soal, Akun */
(function () {
  'use strict';
  var $ = U.$, $$ = U.$$, esc = U.esc, Toast = UI.Toast, Dlg = UI.Dlg, Form = UI.Form, Tabel = UI.Tabel, HST = UI.HST;
  function boot() { return Shell.boot; }
  function peran() { return Shell.boot.me.role; }
  function ph(judul, sub, aksi, eyebrow) { return '<div class="ph"><div>' + (eyebrow ? '<div class="eyebrow">' + esc(eyebrow) + '</div>' : '') + '<h1>' + esc(judul) + '</h1>' + (sub ? '<p class="sub-j">' + esc(sub) + '</p>' : '') + '</div><div class="aksi no-print">' + (aksi || '') + '</div></div>'; }
  var TAB_DATA = [['peserta', 'Peserta'], ['ruang', 'Ruang'], ['stimulus', 'Stimulus'], ['soal', 'Soal']], TAB_UJIAN = [['sesi', 'Jadwal & Sesi'], ['token', 'Token'], ['monitoring', 'Live Monitoring'], ['pelanggaran', 'Log Pelanggaran']];
  function subtabs(aktif, daftar) { var l = daftar.filter(function (d) { return Shell.boleh(d[0]); }); return l.length > 1 ? '<nav class="subtabs no-print">' + l.map(function (d) { return '<a href="#/' + d[0] + '" class="' + (d[0] === aktif ? 'on' : '') + '">' + esc(d[1]) + '</a>'; }).join('') + '</nav>' : ''; }
  function tahun() { return boot().brand.tahun || ''; }
  /* Pembaruan optimistis daftar (lihat Data.terapkan) */
  function optHapus(a, id) { return [{ a: a, fn: function (rows) { return rows.filter(function (r) { return String(r.id) !== String(id); }); } }]; }
  function bersih(o) { var x = Object.assign({}, o); delete x.sandi; delete x.pin; return x; }
  function optUbah(a, id, patch) { patch = bersih(patch); return [{ a: a, fn: function (rows) { return rows.map(function (r) { return String(r.id) === String(id) ? Object.assign({}, r, patch) : r; }); } }]; }
  function optTambah(a, row) { return [{ a: a, saat: 'akhir', fn: function (rows, h) { var o = bersih(row); if (h && h.id) o.id = h.id; rows.unshift(o); return rows; } }]; }
  function bt(aksi, label, ikon, kelas, extra) { return '<button class="btn ' + (kelas || '') + '" data-aksi="' + aksi + '" ' + (extra || '') + '>' + (ikon ? I(ikon) : '') + (label ? '<span>' + esc(label) + '</span>' : '') + '</button>'; }
  function ib(aksi, ikon, judul, id, kelas) { return '<button class="btn sm ic ' + (kelas || 'ghost') + '" data-aksi="' + aksi + '" data-id="' + esc(id) + '" title="' + esc(judul) + '" aria-label="' + esc(judul) + '">' + I(ikon, 's') + '</button>'; }
  function semua(def) { return Promise.all(def.map(function (x) { return Q(x[0], x[1]); })); }
  function sandi(n) { var h = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789', s = ''; for (var i = 0; i < n; i++) s += h[Math.floor(Math.random() * h.length)]; return s; }
  function tanya(pesan, o) { return Dlg.konfirmasi(pesan, o); }
  function ekspor(ctx, id, nama, kolom) { var sp = ctx.tabel[id], rows = sp.tampil || sp.data; return { csv: function () { U.unduh(nama + '.csv', CSV.buat(rows, kolom), 'text/csv'); }, xls: function () { CSV.xls(nama, rows, kolom); } }; }
  function eksporBtn() { return '<button class="btn white" data-aksi="csv">' + I('download', 's') + 'CSV</button><button class="btn white" data-aksi="xls">' + I('download', 's') + 'Excel</button>'; }
  window.A1 = { ph: ph, bt: bt, ib: ib, semua: semua, sandi: sandi, tanya: tanya, eksporBtn: eksporBtn, subtabs: subtabs, TAB_DATA: TAB_DATA, TAB_UJIAN: TAB_UJIAN, tahun: tahun, optHapus: optHapus, optUbah: optUbah, optTambah: optTambah };

  // ================= DASHBOARD =================
  var KPI_P = [['totalPeserta', 'Total Peserta', 'users', 'a'], ['mengerjakan', 'Sedang Mengerjakan', 'activity', 'b'], ['selesai', 'Sudah Selesai', 'checkc', 'a'], ['belumLogin', 'Belum Login', 'userx', 'c'],
    ['tokenAktif', 'Token Aktif', 'key', 'a'], ['ruangAktif', 'Ruang Aktif', 'door', 'b'], ['progres', 'Progres Ujian', 'trend', 'a', '%'], ['pelanggaran', 'Pelanggaran Hari Ini', 'alert', 'd'],
    ['soalTerbit', 'Soal Terbit', 'help', 'b'], ['stimulus', 'Stimulus Tersedia', 'book', 'b'], ['hasilTerbit', 'Hasil Terbit', 'chart', 'c'], ['terputus', 'Koneksi Terputus', 'wifioff', 'd']];
  var KPI_W = [['totalPeserta', 'Siswa di Ruang', 'users', 'a'], ['mengerjakan', 'Sedang Mengerjakan', 'activity', 'b'], ['selesai', 'Sudah Selesai', 'checkc', 'a'], ['belumLogin', 'Belum Login', 'userx', 'c'], ['pelanggaran', 'Pelanggaran', 'alert', 'd'], ['terputus', 'Sesi Terputus', 'wifioff', 'd']];
  var KPI_G = [['soalTerbit', 'Soal Terbit', 'help', 'b'], ['stimulus', 'Stimulus Tersedia', 'book', 'b'], ['hasilTerbit', 'Sesi Hasil Terbit', 'chart', 'c']];
  function filterDash() { return HST['dashboard.f'] = HST['dashboard.f'] || { kelas: '', ruang: '', dari: '', sampai: '' }; }
  function barisLive(rows, aksi) {
    if (!rows.length) return '<div class="kosong">' + I('activity') + '<b>Belum ada sesi aktif</b>Aktifkan sesi di menu Jadwal &amp; Sesi agar peserta muncul di sini.</div>';
    return '<div class="tabel-w"><table class="t kartu-m"><thead><tr><th>Nama</th><th>NISN</th><th>Ruang</th><th style="width:26%">Progres</th><th>Status</th><th class="r">Pelanggaran</th></tr></thead><tbody>' + rows.map(function (r) {
      return '<tr><td data-l="Nama"><b>' + esc(r.nama) + '</b></td><td data-l="NISN">' + esc(r.nisn) + '</td><td data-l="Ruang">' + esc(r.ruang) + '</td><td data-l="Progres"><div class="row gap-s"><div class="bar ' + (r.st === 'Selesai' ? 'g' : r.st === 'Terputus' ? 'r' : '') + '"><i style="width:' + r.prog + '%"></i></div><span class="sm muted" style="width:34px">' + r.prog + '%</span></div></td><td data-l="Status">' + U.pil(r.st) + '</td><td data-l="Pelanggaran" class="r" style="' + (r.pl ? 'color:var(--err);font-weight:700' : '') + '">' + r.pl + '</td></tr>'; }).join('') + '</tbody></table></div>';
  }
  Router.daftar('dashboard', {
    judul: 'Dashboard', kerangka: 'kpi',
    muat: function () { return [['dash.data', dashPayload()]]; },
    render: function (ctx) {
      var f = filterDash();
      return Q('dash.data', dashPayload()).then(function (d) {
        var b = boot(), me = b.me, set = peran() === 'pengawas' ? KPI_W : (peran() === 'guru' ? KPI_G : KPI_P), proktor = b.terpusat;
        var ruangOpt = peran() === 'pengawas' ? me.ruang : b.ruangList;
        ctx.el.innerHTML = '<div class="banner"><div><h1>Halo, ' + esc(me.nama) + '</h1><p>Dasbor ujian ' + esc(b.brand.madrasah) + ', tahun ajaran ' + esc(b.brand.tahun) + '</p></div><div class="aksi">' +
          (proktor ? '<button class="btn pri" data-aksi="sesiBaru">' + I('plusc', 's') + 'Buka Sesi Baru</button><button class="btn sec" data-aksi="tokenBaru">' + I('key', 's') + 'Token Baru</button>' : (peran() === 'pengawas' ? '<button class="btn pri" data-aksi="pantau">' + I('activity') + 'Live Monitoring</button>' : '<button class="btn pri" data-aksi="soal">' + I('help') + 'Kelola Soal</button>')) + '</div></div>' +
          (peran() !== 'guru' ? '<div class="filter"><select class="in" disabled><option>Tahun Ajaran: ' + esc(b.brand.tahun) + '</option></select><select class="in" name="kelas" aria-label="Kelas">' + U.pilihan(b.kelas, f.kelas, 'Semua Kelas') + '</select><select class="in" name="ruang" aria-label="Ruang"' + (peran() === 'pengawas' ? ' disabled' : '') + '>' + U.pilihan(ruangOpt, f.ruang, peran() === 'pengawas' ? null : 'Semua Ruang') + '</select><label class="tgl">Dari <input class="in" type="date" name="dari" value="' + esc(f.dari) + '"></label><label class="tgl">Sampai <input class="in" type="date" name="sampai" value="' + esc(f.sampai) + '"></label><button class="btn dark" data-aksi="terapkan">' + I('filter', 's') + 'Terapkan</button></div>' : '') +
          '<div class="sec-judul"><h2>Dashboard</h2><span class="muted sm">Terakhir diperbarui: ' + esc(U.waktu(d.diperbarui)) + (d.sesi.length ? ' · ' + d.sesi.length + ' sesi aktif' : '') + '</span></div>' +
          '<div class="kpi">' + set.map(function (k, i) { var v = d.kpi[k[0]]; return '<div class="k" style="animation-delay:' + i * 25 + 'ms"><div class="t"><span>' + k[1] + '</span><span class="bg ' + k[3] + '">' + I(k[2]) + '</span></div><div class="v">' + v + (k[4] || '') + '</div></div>'; }).join('') + '</div>' +
          (peran() !== 'guru' ? '<div class="card" style="margin-top:24px"><div class="row between" style="margin-bottom:12px"><div class="row"><h2>Live Monitoring</h2><span class="pill mint dot live">LIVE</span></div><span class="muted sm">Menampilkan peserta pada sesi aktif</span></div>' + barisLive(d.baris) + '</div>' : '');
        ctx.aksi({
          terapkan: function () { ['kelas', 'ruang', 'dari', 'sampai'].forEach(function (n) { var e = $('[name="' + n + '"]', ctx.el); if (e && !e.disabled) f[n] = e.value; }); Router.muatUlang(); },
          sesiBaru: function () { HST['sesi.baru'] = 1; Router.pergi('sesi'); }, tokenBaru: function () { HST['token.baru'] = 1; Router.pergi('token'); }, pantau: function () { Router.pergi('monitoring'); }, soal: function () { Router.pergi('soal'); }
        });
        if (peran() !== 'guru') ctx.poll(10000, function () { return [['dash.data', dashPayload()]]; });
      });
    }
  });
  function dashPayload() { var f = filterDash(), p = {}; ['kelas', 'ruang', 'dari', 'sampai'].forEach(function (k) { if (f[k]) p[k] = f[k]; }); return p; }

  // ================= LIVE MONITORING =================
  Router.daftar('monitoring', {
    judul: 'Live Monitoring', kerangka: 'tabel',
    muat: function () { return [['dash.data', {}]]; },
    render: function (ctx) {
      var terpusat = boot().terpusat, h = HST['monitor'] = HST['monitor'] || { st: '', kelas: '', cari: '' };
      return Promise.all([terpusat ? Q('sesi.list', {}) : Q('dash.data', {}), 0]).then(function (x) {
        var daftar = terpusat ? x[0].slice().sort(function (a, b) { return (b.status === 'Aktif') - (a.status === 'Aktif') || String(b.tanggal).localeCompare(a.tanggal); }).map(function (s) { return { id: s.id, nama: s.nama, mapel: s.mapel, status: s.status, tanggal: s.tanggal }; }) : x[0].sesi;
        if (!daftar.length) { ctx.el.innerHTML = ph('Live Monitoring', 'Pantau peserta secara langsung', '', 'UJIAN • ' + tahun()) + subtabs('monitoring', TAB_UJIAN) + '<div class="card kosong">' + I('activity') + '<b>Belum ada sesi</b>Belum ada sesi aktif untuk dipantau.</div>'; return; }
        var id = ctx.q.sesi || h.sesi || daftar[0].id; if (!daftar.some(function (s) { return s.id === id; })) id = daftar[0].id; h.sesi = id;
        var pay = { id_sesi: id }; if (h.kelas) pay.kelas = h.kelas;
        return Q('monitor.live', pay, { ttl: 3000 }).then(function (d) {
          var rows = d.baris.filter(function (r) { return (!h.st || r.st === h.st) && (!h.cari || (r.nama + r.nisn).toLowerCase().indexOf(h.cari.toLowerCase()) >= 0); }), r = d.ringkas;
          ctx.el.innerHTML = ph('Live Monitoring', d.sesi.nama + ' · ' + d.sesi.mapel, '<select class="in" id="pilSesi" style="width:auto;max-width:260px">' + U.pilihan(daftar.map(function (s) { return { v: s.id, t: s.nama + ' (' + s.status + ')' }; }), id) + '</select><span class="pill mint dot live">LIVE</span>', 'UJIAN • ' + tahun()) + subtabs('monitoring', TAB_UJIAN) +
            '<div class="kpi" style="margin-top:0">' + [['Belum Login', r.belum, 'userx', 'c'], ['Mengerjakan', r.mengerjakan, 'activity', 'b'], ['Selesai', r.selesai, 'checkc', 'a'], ['Terputus', r.terputus, 'wifioff', 'd']].map(function (k) { return '<div class="k"><div class="t"><span>' + k[0] + '</span><span class="bg ' + k[3] + '">' + I(k[2]) + '</span></div><div class="v">' + k[1] + '</div></div>'; }).join('') + '</div>' +
            '<div class="card" style="margin-top:16px"><div class="alat"><div class="cari field-icon"><input class="in sm" id="mCari" placeholder="Cari nama / NISN" value="' + esc(h.cari) + '">' + I('search', 's') + '</div><select class="in" id="mSt"><option value="">Semua status</option>' + U.pilihan(['Mengerjakan', 'Selesai', 'Terputus', 'Belum Login'], h.st) + '</select><select class="in" id="mKelas">' + U.pilihan(boot().kelas, h.kelas, 'Semua kelas') + '</select><span class="muted sm" style="margin-left:auto">Diperbarui ' + esc(U.waktu(d.diperbarui)) + ' · otomatis tiap 5 detik</span></div>' +
            (rows.length ? '<div class="tabel-w"><table class="t kartu-m"><thead><tr><th>Nama</th><th>Kelas</th><th>Ruang</th><th style="width:22%">Progres</th><th>Sisa waktu</th><th>Status</th><th class="r">Pel.</th><th></th></tr></thead><tbody>' + rows.map(function (r) {
              return '<tr><td data-l="Nama"><b>' + esc(r.nama) + '</b><div class="muted sm">' + esc(r.nisn) + '</div></td><td data-l="Kelas">' + esc(r.kelas) + '</td><td data-l="Ruang">' + esc(r.ruang) + '</td><td data-l="Progres"><div class="row gap-s"><div class="bar ' + (r.st === 'Selesai' ? 'g' : r.st === 'Terputus' ? 'r' : '') + '"><i style="width:' + r.prog + '%"></i></div><span class="sm muted nowrap">' + r.n + '/' + r.total + '</span></div></td><td data-l="Sisa">' + (r.sisa != null ? U.dur(r.sisa) : '—') + '</td><td data-l="Status">' + U.pil(r.st) + (r.skor != null ? ' <b class="sm">' + r.skor + '</b>' : '') + '</td><td data-l="Pelanggaran" class="r" style="' + (r.pl ? 'color:var(--err);font-weight:700' : '') + '">' + r.pl + '</td><td class="aksi">' +
                (r.st !== 'Belum Login' ? '<button class="btn sm ic ghost" data-aksi="log" data-id="' + esc(r.nisn) + '" title="Riwayat aktivitas">' + I('list', 's') + '</button>' : '') + ((r.st === 'Terputus' || r.st === 'Mengerjakan') ? '<button class="btn sm ghost" data-aksi="buka" data-id="' + esc(r.nisn) + '" title="Buka kembali sesi (perangkat lain)">' + I('refresh', 's') + 'Buka kembali</button>' : '') +
                ((r.st === 'Terputus' || r.st === 'Mengerjakan') ? '<button class="btn sm ic ghost" data-aksi="paksa" data-id="' + esc(r.nisn) + '" title="Paksa selesai">' + I('stop', 's') + '</button>' : '') + (terpusat && r.st !== 'Belum Login' ? '<button class="btn sm ic ghost" data-aksi="reset" data-id="' + esc(r.nisn) + '" title="Reset peserta (ulang dari awal)">' + I('trash', 's') + '</button>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<div class="kosong">' + I('search') + '<b>Tidak ada peserta</b>Ubah filter pencarian.</div>') + '</div>';
          var cari = $('#mCari', ctx.el); cari.oninput = U.debounce(function () { h.cari = cari.value; Router.muatUlang(); }, 350); if (h.cari) { cari.focus(); cari.setSelectionRange(cari.value.length, cari.value.length); }
          $('#mSt', ctx.el).onchange = function () { h.st = this.value; Router.muatUlang(); }; $('#mKelas', ctx.el).onchange = function () { h.kelas = this.value; Router.muatUlang(); }; $('#pilSesi', ctx.el).onchange = function () { h.sesi = this.value; Router.pergi('monitoring', { sesi: this.value }); };
          var nama = function (n) { var r = d.baris.filter(function (x) { return x.nisn === n; })[0]; return r ? r.nama : n; };
          ctx.aksi({
            buka: function (t) { var n = t.getAttribute('data-id'); tanya('Buka kembali sesi ' + nama(n) + '? Siswa dapat masuk lagi dari perangkat baru, waktu tetap berjalan.', { ya: 'Buka kembali' }).then(function (y) { if (y) T('sesi.bukaKembali', { id_sesi: id, nisn: n }).then(function () { Toast.ok('Sesi dibuka kembali.'); Data.segarkan([['monitor.live', pay]]); }, function (e) { Toast.err(e.message); }); }); },
            paksa: function (t) { var n = t.getAttribute('data-id'); tanya('Paksa selesai untuk ' + nama(n) + '? Jawaban yang sudah ada akan dinilai.', { ya: 'Paksa selesai', bahaya: true }).then(function (y) { if (y) T('sesi.paksaSelesai', { id_sesi: id, nisn: n }).then(function () { Toast.ok('Peserta diselesaikan.'); Data.segarkan([['monitor.live', pay]]); }, function (e) { Toast.err(e.message); }); }); },
            reset: function (t) { var n = t.getAttribute('data-id'); tanya('Reset ' + nama(n) + '? Jawaban dan nilai dihapus, siswa mengulang dari awal. Tidak bisa dibatalkan.', { ya: 'Reset', bahaya: true }).then(function (y) { if (y) T('sesi.reset', { id_sesi: id, nisn: n }).then(function () { Toast.ok('Peserta direset.'); Data.segarkan([['monitor.live', pay]]); }, function (e) { Toast.err(e.message); }); }); },
            log: function (t) { var n = t.getAttribute('data-id'); Q('monitor.log', { nisn: n, id_sesi: id }, { paksa: true }).then(function (l) { Dlg.info('Aktivitas · ' + nama(n), l.length ? '<table class="t"><thead><tr><th>Waktu</th><th>Kejadian</th></tr></thead><tbody>' + l.map(function (x) { return '<tr><td>' + esc(U.waktu(x.waktu)) + '</td><td>' + esc(x.kejadian) + (x.detail ? ' · ' + esc(x.detail) : '') + '</td></tr>'; }).join('') + '</tbody></table>' : '<div class="kosong"><b>Tidak ada pelanggaran tercatat</b></div>'); }, function (e) { Toast.err(e.message); }); }
          });
          ctx.poll(5000, function () { return [['monitor.live', pay]]; });
        });
      });
    }
  });

  // ================= SESI =================
  function formSesi(ctx, row, d) {
    var b = boot(), v = row || { durasi: 60, acak_soal: '', acak_opsi: '', tampil_hasil: 'TIDAK', ruang: '*' };
    Form.buka({ judul: row ? 'Ubah Sesi' : 'Sesi Baru', lebar: 'lebar', nilai: v, fields: [
      { k: 'nama', label: 'Nama sesi', req: true, ph: 'Ujian Madrasah Matematika', span: 2 }, { k: 'mapel', label: 'Mata pelajaran', tipe: 'select', opts: b.mapel, kosong: 'Pilih…', req: true }, { k: 'paket', label: 'Paket soal (opsional)', hint: 'Kosong = semua soal mapel ini' },
      { k: 'tanggal', label: 'Tanggal', tipe: 'date', req: true }, { k: 'durasi', label: 'Durasi (menit)', tipe: 'number', req: true }, { k: 'jam_mulai', label: 'Jam mulai', tipe: 'time' }, { k: 'jam_selesai', label: 'Jam selesai (batas masuk)', tipe: 'time' },
      { k: 'kelas', label: 'Kelas peserta', hint: 'Pisahkan koma, mis. 5,6. Kosong = semua kelas' }, { k: 'ruang', label: 'Ruang', hint: 'Nama ruang dipisah koma, atau * = semua. Tersedia: ' + b.ruangList.join(', ') },
      { k: 'acak_soal', label: 'Acak urutan soal', tipe: 'select', opts: [{ v: '', t: 'Ikuti pengaturan Bank Soal' }, { v: 'YA', t: 'Selalu acak' }, { v: 'TIDAK', t: 'Jangan acak' }], hint: 'Atur bawaan per mapel di menu Soal' }, { k: 'acak_opsi', label: 'Acak urutan pilihan', tipe: 'select', opts: [{ v: '', t: 'Ikuti pengaturan Bank Soal' }, { v: 'YA', t: 'Selalu acak' }, { v: 'TIDAK', t: 'Jangan acak' }] }, { k: 'tampil_hasil', label: 'Tampilkan nilai ke siswa', tipe: 'select', opts: [{ v: 'YA', t: 'Ya, langsung' }, { v: 'TIDAK', t: 'Tidak (diumumkan nanti)' }] }],
      simpan: function (data) { if (row) data.id = row.id; return T('sesi.simpan', { data: data }, { optimis: row ? optUbah('sesi.list', row.id, data) : optTambah('sesi.list', Object.assign({ status: 'Draf' }, data)) }).then(function () { Toast.ok('Sesi tersimpan.'); }); } });
  }
  Router.daftar('sesi', {
    judul: 'Jadwal & Sesi', kerangka: 'tabel',
    muat: function () { return [['sesi.list', {}], ['token.list', {}]]; },
    render: function (ctx) {
      return semua(Halaman.sesi.muat()).then(function (x) {
        var sesi = x[0].slice().sort(function (a, b) { return (b.status === 'Aktif') - (a.status === 'Aktif') || String(b.tanggal).localeCompare(a.tanggal); }), tk = {};
        x[1].forEach(function (t) { if (t.aktif === 'YA') tk[t.id_sesi] = t.kode; });
        var sp = { id: 'tabel', data: sesi, cariKeys: ['nama', 'mapel', 'tanggal', 'status'], ph: 'Cari sesi…', kosong: { judul: 'Belum ada sesi', teks: 'Klik "Sesi Baru" untuk membuat jadwal ujian.' },
          kolom: [{ l: 'Sesi', fn: function (r) { return '<b>' + esc(r.nama) + '</b><div class="muted sm">' + esc(r.mapel) + (r.paket ? ' · paket ' + esc(r.paket) : '') + '</div>'; } }, { l: 'Jadwal', fn: function (r) { return esc(U.tgl(r.tanggal)) + '<div class="muted sm">' + esc(r.jam_mulai || '—') + ' – ' + esc(r.jam_selesai || '—') + ' · ' + esc(r.durasi) + ' mnt</div>'; } },
            { l: 'Sasaran', fn: function (r) { return 'Kelas ' + esc(r.kelas || 'semua') + '<div class="muted sm">' + esc(r.ruang === '*' ? 'Semua ruang' : r.ruang) + '</div>'; } }, { l: 'Token', fn: function (r) { return tk[r.id] ? '<b style="letter-spacing:.1em">' + esc(tk[r.id]) + '</b>' : '<span class="muted">—</span>'; } },
            { l: 'Status', fn: function (r) { return U.pil(r.status) + (r.tampil_hasil === 'YA' ? '<div class="sm muted">hasil terbuka</div>' : ''); } }],
          aksi: function (r) { return (r.status === 'Aktif' ? '<button class="btn sm danger" data-aksi="tutup" data-id="' + esc(r.id) + '">' + I('stop', 's') + 'Tutup</button><button class="btn sm ic ghost" data-aksi="pantau" data-id="' + esc(r.id) + '" title="Pantau">' + I('activity', 's') + '</button>' : '<button class="btn sm pri" data-aksi="aktif" data-id="' + esc(r.id) + '">' + I('play', 's') + 'Aktifkan</button>') + ib('hasil', 'chart', 'Lihat hasil', r.id) + ib('lainnya', 'menu', 'Menu lain', r.id) + ib('ubah', 'pencil', 'Ubah', r.id) + ib('hapus', 'trash', 'Hapus', r.id); } };
        ctx.el.innerHTML = ph('Jadwal & Sesi', 'Atur jadwal ujian, buka/tutup sesi', bt('baru', 'Sesi Baru', 'plusc', 'pri'), 'UJIAN • ' + tahun()) + subtabs('sesi', TAB_UJIAN) + Tabel.html(ctx, sp);
        var cari = function (id) { return sesi.filter(function (s) { return s.id === id; })[0]; };
        ctx.aksi({
          baru: function () { formSesi(ctx); }, ubah: function (t) { formSesi(ctx, cari(t.getAttribute('data-id'))); },
          aktif: function (t) { var id = t.getAttribute('data-id'); t.classList.add('load'); T('sesi.status', { id: id, status: 'Aktif' }, { optimis: optUbah('sesi.list', id, { status: 'Aktif' }) }).then(function () { Toast.ok('Sesi diaktifkan. Token siap dibagikan.'); }, function (e) { Toast.err(e.message); t.classList.remove('load'); }); },
          tutup: function (t) { var id = t.getAttribute('data-id'); tanya('Tutup sesi ini? Siswa yang masih mengerjakan akan dinilai dari jawaban terakhir.', { ya: 'Tutup sesi', bahaya: true }).then(function (y) { if (!y) return; var m = Dlg.modal({ judul: 'Menutup sesi…', lebar: 'sempit', kunci: true, badan: '<p class="c">Menilai jawaban yang tersisa, mohon tunggu…</p>' }); T('sesi.status', { id: id, status: 'Selesai' }, { optimis: optUbah('sesi.list', id, { status: 'Selesai' }) }).then(function () { return T('sesi.finalisasi', { id_sesi: id }); }).then(function (r) { m.tutup(); Toast.ok('Sesi ditutup. ' + (r.selesai ? r.selesai + ' peserta dinilai otomatis.' : '')); }, function (e) { m.tutup(); Toast.err(e.message); }); }); },
          hapus: function (t) { var id = t.getAttribute('data-id'); tanya('Hapus sesi "' + cari(id).nama + '" beserta tokennya? Hasil yang sudah ada tetap tersimpan.', { ya: 'Hapus', bahaya: true }).then(function (y) { if (y) T('sesi.hapus', { id: id }, { optimis: optHapus('sesi.list', id) }).then(function () { Toast.ok('Sesi dihapus.'); }, function (e) { Toast.err(e.message); }); }); },
          pantau: function (t) { Router.pergi('monitoring', { sesi: t.getAttribute('data-id') }); }, hasil: function (t) { Router.pergi('hasil', { sesi: t.getAttribute('data-id') }); },
          lainnya: function (t) { var s = cari(t.getAttribute('data-id'));
            var m = Dlg.modal({ judul: s.nama, lebar: 'sempit', badan: '<div class="col gap-s"><button class="btn out blok" data-a="jadwal">' + I('send') + 'Kirim pengumuman jadwal ke wali (WA)</button><button class="btn out blok" data-a="ingat">' + I('bell') + 'Kirim pengingat ujian ke wali (WA)</button><button class="btn out blok" data-a="terbit">' + I('eye') + 'Terbitkan nilai ke siswa &amp; wali</button><button class="btn out blok" data-a="analisis">' + I('chart') + 'Analisis butir soal</button></div>' });
            m.el.onclick = function (e) { var b = e.target.closest('[data-a]'); if (!b) return; var a = b.getAttribute('data-a'); m.tutup();
              if (a === 'jadwal' || a === 'ingat') T('notif.kirimJadwal', { id_sesi: s.id, event: a === 'ingat' ? 'PENGINGAT_UJIAN' : 'JADWAL_UJIAN' }).then(function (r) { Toast.ok(r.diantrekan + ' pesan diantrekan.'); }, function (er) { Toast.err(er.message); });
              else if (a === 'terbit') tanya('Terbitkan nilai sesi ini? Siswa dapat melihat nilainya dan wali menerima notifikasi (bila WA aktif).', { ya: 'Terbitkan' }).then(function (y) { if (y) T('sesi.terbitkanHasil', { id: s.id }).then(function (r) { Toast.ok('Nilai diterbitkan. ' + r.diantrekan + ' notifikasi diantrekan.'); }, function (er) { Toast.err(er.message); }); });
              else Router.pergi('hasil', { sesi: s.id, tab: 'analisis' }); }; }
        });
        if (HST['sesi.baru']) { delete HST['sesi.baru']; ctx.nanti(function () { formSesi(ctx); }); }
        ctx.nanti(function () { Data.prefetch([['soal.list', {}], ['peserta.list', {}]]); });
      });
    }
  });

  // ================= TOKEN =================
  Router.daftar('token', {
    judul: 'Token', kerangka: 'tabel',
    muat: function () { return [['token.list', {}], ['sesi.list', {}]]; },
    render: function (ctx) {
      return semua(Halaman.token.muat()).then(function (x) {
        var tk = x[0], sesi = x[1], aktif = tk.filter(function (t) { return t.aktif === 'YA'; });
        var sp = { id: 'tabel', data: tk.slice().reverse(), cariKeys: ['kode', 'sesi_nama', 'ruang'], kosong: { judul: 'Belum ada token', teks: 'Token dibuat otomatis saat sesi diaktifkan, atau buat manual.' },
          kolom: [{ l: 'Kode', fn: function (r) { return '<b style="font:700 18px var(--font-h);letter-spacing:.12em">' + esc(r.kode) + '</b>'; } }, { l: 'Sesi', k: 'sesi_nama' }, { l: 'Ruang', fn: function (r) { return esc(r.ruang === '*' ? 'Semua ruang' : r.ruang); } }, { l: 'Berlaku sampai', fn: function (r) { return r.berlaku_sampai ? esc(U.waktu(r.berlaku_sampai)) : '<span class="muted">Tanpa batas</span>'; } }, { l: 'Status', fn: function (r) { return U.pil(r.aktif === 'YA' ? 'Aktif' : 'Nonaktif'); } }],
          aksi: function (r) { return ib('salin', 'copy', 'Salin kode', r.kode) + '<button class="btn sm out" data-aksi="toggle" data-id="' + esc(r.id) + '">' + (r.aktif === 'YA' ? 'Nonaktifkan' : 'Aktifkan') + '</button>' + ib('hapus', 'trash', 'Hapus', r.id); } };
        ctx.el.innerHTML = ph('Token', 'Bagikan token kepada siswa di ruang ujian', bt('baru', 'Token Baru', 'plusc', 'pri'), 'UJIAN • ' + tahun()) + subtabs('token', TAB_UJIAN) +
          (aktif.length ? '<div class="row wrap" style="margin-bottom:16px">' + aktif.slice(0, 6).map(function (t) { return '<div class="card" style="min-width:220px;text-align:center"><div class="muted sm">' + esc(t.sesi_nama) + '</div><div class="token-besar" style="margin:8px 0">' + esc(t.kode) + '</div><div class="sm muted">' + esc(t.ruang === '*' ? 'Semua ruang' : t.ruang) + '</div></div>'; }).join('') + '</div>' : '') + Tabel.html(ctx, sp);
        ctx.aksi({
          baru: function () { Form.buka({ judul: 'Token Baru', nilai: { ruang: '*' }, fields: [{ k: 'id_sesi', label: 'Sesi', tipe: 'select', req: true, kosong: 'Pilih sesi…', opts: sesi.map(function (s) { return { v: s.id, t: s.nama + ' · ' + s.mapel + ' (' + s.status + ')' }; }) }, { k: 'ruang', label: 'Ruang', hint: 'Nama ruang, atau * untuk semua' }, { k: 'kode', label: 'Kode (opsional)', hint: 'Kosong = dibuat acak 6 karakter', maks: 10 }, { k: 'berlaku_sampai', label: 'Berlaku sampai (opsional)', tipe: 'datetime-local' }],
            simpan: function (d) { if (d.berlaku_sampai) d.berlaku_sampai = d.berlaku_sampai.replace('T', ' '); return T('token.buat', d).then(function (r) { Toast.ok('Token dibuat: ' + r.kode); }); } }); },
          salin: function (t) { U.salin(t.getAttribute('data-id')); }, toggle: function (t) { T('token.toggle', { id: t.getAttribute('data-id') }, { optimis: [{ a: 'token.list', fn: function (rows) { var id = t.getAttribute('data-id'); return rows.map(function (r) { return r.id === id ? Object.assign({}, r, { aktif: r.aktif === 'YA' ? 'TIDAK' : 'YA' }) : r; }); } }] }).catch(function (e) { Toast.err(e.message); }); },
          hapus: function (t) { tanya('Hapus token ini?', { ya: 'Hapus', bahaya: true }).then(function (y) { if (y) T('token.hapus', { id: t.getAttribute('data-id') }, { optimis: optHapus('token.list', t.getAttribute('data-id')) }).then(function () { Toast.ok('Token dihapus.'); }); }); }
        });
        if (HST['token.baru']) { delete HST['token.baru']; ctx.nanti(function () { $('[data-aksi="baru"]', ctx.el).click(); }); }
      });
    }
  });

  // ================= PESERTA =================
  var KOLOM_PESERTA = [{ l: 'NISN', k: 'id' }, { l: 'Nama', k: 'nama' }, { l: 'Kelas', k: 'kelas' }, { l: 'Ruang', k: 'ruang' }, { l: 'No. Peserta', k: 'nomor_peserta' }, { l: 'JK', k: 'jk' }, { l: 'Nama Wali', k: 'wali_nama' }, { l: 'WA Wali', k: 'wali_wa' }, { l: 'Email', k: 'email' }, { l: 'Status', k: 'status' }];
  function formPeserta(row) {
    var b = boot(); Form.buka({ judul: row ? 'Ubah Peserta' : 'Tambah Peserta', lebar: 'lebar', nilai: row || { status: 'Aktif' }, fields: [
      { k: 'id', label: 'NISN', req: true, ph: '0123456789', ro: !!row, maks: 12 }, { k: 'nama', label: 'Nama lengkap', req: true }, { k: 'kelas', label: 'Kelas', tipe: 'select', opts: b.kelas, kosong: 'Pilih…', req: true }, { k: 'ruang', label: 'Ruang', tipe: 'select', opts: b.ruangList, kosong: 'Belum ditentukan' },
      { k: 'nomor_peserta', label: 'Nomor peserta' }, { k: 'jk', label: 'Jenis kelamin', tipe: 'select', opts: [{ v: 'L', t: 'Laki-laki' }, { v: 'P', t: 'Perempuan' }], kosong: '—' }, { k: 'wali_nama', label: 'Nama wali' }, { k: 'wali_wa', label: 'No. WhatsApp wali', tipe: 'tel', ph: '08xxxxxxxxxx' }, { k: 'email', label: 'Email wali (opsional)', tipe: 'email' }, { k: 'status', label: 'Status', tipe: 'select', opts: ['Aktif', 'Nonaktif'] }],
      simpan: function (d) { return T('peserta.simpan', { data: d }, { optimis: row ? optUbah('peserta.list', row.id, d) : optTambah('peserta.list', Object.assign({ status: 'Aktif' }, d)) }).then(function () { Toast.ok('Peserta tersimpan.'); }); } });
  }
  Router.daftar('peserta', {
    judul: 'Peserta', kerangka: 'tabel', muat: function () { return [['peserta.list', {}]]; },
    render: function (ctx) {
      return Q('peserta.list', {}).then(function (rows) {
        var b = boot(), st = HST['peserta.tabel'] = HST['peserta.tabel'] || { q: '', p: 1 };
        var sp = { id: 'tabel', data: rows, cariKeys: ['id', 'nama', 'kelas', 'ruang', 'nomor_peserta', 'wali_nama'], ph: 'Cari nama, NISN, kelas…', perHal: 25, kosong: { judul: 'Belum ada peserta', teks: 'Tambahkan satu per satu atau impor dari CSV di menu Impor & Migrasi.' },
          filter: function (r, s) { return (!s.kelas || String(r.kelas) === s.kelas) && (!s.ruang || r.ruang === s.ruang); },
          alat: '<select class="in" name="kelas" data-tb-filter="tabel">' + U.pilihan(b.kelas, st.kelas, 'Semua kelas') + '</select><select class="in" name="ruang" data-tb-filter="tabel">' + U.pilihan(b.ruangList, st.ruang, 'Semua ruang') + '</select>',
          kolom: [{ l: 'NISN', k: 'id' }, { l: 'Nama', fn: function (r) { return '<b>' + esc(r.nama) + '</b>' + (r.status === 'Nonaktif' ? ' ' + U.pil('Nonaktif') : ''); } }, { l: 'Kelas', k: 'kelas' }, { l: 'Ruang', k: 'ruang' }, { l: 'No. Peserta', k: 'nomor_peserta' }, { l: 'Wali', fn: function (r) { return esc(r.wali_nama || '—') + '<div class="muted sm">' + esc(r.wali_wa || '') + '</div>'; } }],
          aksi: function (r) { return ib('ubah', 'pencil', 'Ubah', r.id) + ib('hapus', 'trash', 'Hapus', r.id); } };
        ctx.el.innerHTML = ph('Peserta', rows.length + ' peserta terdaftar', eksporBtn() + bt('impor', 'Impor', 'upload', 'white') + bt('baru', 'Tambah Peserta', 'plusc', 'pri'), 'DATA • ' + tahun()) + subtabs('peserta', TAB_DATA) + Tabel.html(ctx, sp);
        var ex = ekspor(ctx, 'tabel', 'peserta', KOLOM_PESERTA);
        ctx.aksi({ baru: function () { formPeserta(); }, impor: function () { Router.pergi('impor', { jenis: 'peserta' }); }, csv: function () { ex.csv(); }, xls: function () { ex.xls(); },
          ubah: function (t) { formPeserta(rows.filter(function (r) { return r.id === t.getAttribute('data-id'); })[0]); },
          hapus: function (t) { var r = rows.filter(function (x) { return x.id === t.getAttribute('data-id'); })[0]; tanya('Hapus peserta ' + r.nama + '? Untuk sekadar menonaktifkan, gunakan Ubah → Status.', { ya: 'Hapus', bahaya: true }).then(function (y) { if (y) T('peserta.hapus', { id: r.id }, { optimis: optHapus('peserta.list', r.id) }).then(function () { Toast.ok('Peserta dihapus.'); }, function (e) { Toast.err(e.message); }); }); } });
      });
    }
  });

  // ================= RUANG =================
  Router.daftar('ruang', {
    judul: 'Ruang', kerangka: 'tabel', muat: function () { return [['ruang.list', {}], ['peserta.list', {}]]; },
    render: function (ctx) {
      return semua(Halaman.ruang.muat()).then(function (x) {
        var jml = {}; x[1].forEach(function (p) { jml[p.ruang] = (jml[p.ruang] || 0) + 1; });
        var sp = { id: 'tabel', data: x[0], cariKeys: ['nama', 'keterangan'], kosong: { judul: 'Belum ada ruang' }, kolom: [{ l: 'Nama ruang', fn: function (r) { return '<b>' + esc(r.nama) + '</b>'; } }, { l: 'Kapasitas', k: 'kapasitas' }, { l: 'Peserta', fn: function (r) { var n = jml[r.nama] || 0; return n + (r.kapasitas && n > r.kapasitas ? ' <span class="pill warn">melebihi kapasitas</span>' : ''); } }, { l: 'Keterangan', k: 'keterangan' }], aksi: function (r) { return ib('ubah', 'pencil', 'Ubah', r.id) + ib('hapus', 'trash', 'Hapus', r.id); } };
        ctx.el.innerHTML = ph('Ruang', 'Ruang ujian dan kapasitasnya', bt('baru', 'Tambah Ruang', 'plusc', 'pri'), 'DATA • ' + tahun()) + subtabs('ruang', TAB_DATA) + Tabel.html(ctx, sp);
        var f = function (row) { Form.buka({ judul: row ? 'Ubah Ruang' : 'Tambah Ruang', lebar: 'sempit', nilai: row || {}, fields: [{ k: 'nama', label: 'Nama ruang', req: true, ph: 'Ruang 01', span: 2 }, { k: 'kapasitas', label: 'Kapasitas', tipe: 'number', span: 2 }, { k: 'keterangan', label: 'Keterangan', span: 2 }], simpan: function (d) { if (row) d.id = row.id; return T('ruang.simpan', { data: d }, { optimis: row ? optUbah('ruang.list', row.id, d) : optTambah('ruang.list', d) }).then(function () { Toast.ok('Ruang tersimpan.'); }); } }); };
        ctx.aksi({ baru: function () { f(); }, ubah: function (t) { f(x[0].filter(function (r) { return r.id === t.getAttribute('data-id'); })[0]); }, hapus: function (t) { var r = x[0].filter(function (z) { return z.id === t.getAttribute('data-id'); })[0]; tanya('Hapus ' + r.nama + '? Peserta di ruang ini tidak ikut terhapus.', { ya: 'Hapus', bahaya: true }).then(function (y) { if (y) T('ruang.hapus', { id: r.id }, { optimis: optHapus('ruang.list', r.id) }).then(function () { Toast.ok('Ruang dihapus.'); }); }); } });
      });
    }
  });

  // ================= STIMULUS =================
  function kecilkan(file, maks) {
    return new Promise(function (ok, gagal) {
      var r = new FileReader(); r.onerror = function () { gagal(new Error('Gagal membaca berkas.')); };
      r.onload = function () { var img = new Image(); img.onerror = function () { gagal(new Error('Berkas bukan gambar yang valid.')); };
        img.onload = function () { var s = Math.min(1, maks / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height); ok(c.toDataURL('image/jpeg', 0.82)); }; img.src = r.result; };
      r.readAsDataURL(file);
    });
  }
  function formStimulus(row) {
    var b = boot(), v = row || {}, url = v.url_gambar || '';
    var m = Dlg.modal({ judul: row ? 'Ubah Stimulus' : 'Stimulus Baru', lebar: 'lebar', badan: '<div class="grid2"><label class="f"><span>Mata pelajaran *</span><select class="in" id="sMapel">' + U.pilihan(peran() === 'guru' ? b.me.mapel : b.mapel, v.mapel, 'Pilih…') + '</select></label><label class="f"><span>Judul</span><input class="in" id="sJudul" value="' + esc(v.judul || '') + '" placeholder="Mis. Buku Tulis Siti"></label></div><label class="f"><span>Teks bacaan</span><textarea class="in" id="sIsi" rows="7" placeholder="Wacana / teks bacaan…">' + esc(v.isi || '') + '</textarea></label>' +
        '<div><div class="b" style="margin-bottom:6px">Gambar (opsional)</div><div class="dropzone" id="dz">' + I('image', 'l') + '<div>Seret gambar ke sini atau <u>pilih berkas</u></div><div class="muted sm">JPG/PNG, otomatis dikecilkan</div></div><input type="file" id="sFile" accept="image/*" class="hide"><div id="sPrev" style="margin-top:10px"></div></div><div class="errtxt hide" id="sErr"></div>',
      aksi: [{ label: 'Batal', kelas: 'out' }, { id: 'simpan', label: 'Simpan', kelas: 'dark', ikon: 'save', fn: function (mm, bb) {
        var d = { id: row && row.id, mapel: $('#sMapel', m.el).value, judul: $('#sJudul', m.el).value.trim(), isi: $('#sIsi', m.el).value.trim(), url_gambar: url }, e = $('#sErr', m.el);
        if (!d.mapel) { e.textContent = 'Pilih mata pelajaran.'; e.classList.remove('hide'); return; } bb.classList.add('load'); bb.disabled = true;
        T('stimulus.simpan', { data: d }, { optimis: row ? optUbah('stimulus.list', row.id, d) : optTambah('stimulus.list', d) }).then(function () { Toast.ok('Stimulus tersimpan.'); mm.tutup(); }, function (er) { e.textContent = er.message; e.classList.remove('hide'); bb.classList.remove('load'); bb.disabled = false; }); } }] });
    var prev = function () { $('#sPrev', m.el).innerHTML = url ? '<div class="row"><img src="' + esc(/^https?:/.test(url) ? url : '') + '" style="max-height:120px;border-radius:10px" alt=""><button class="btn sm danger" id="sHapusG">' + I('trash', 's') + 'Hapus gambar</button></div>' : ''; var h = $('#sHapusG', m.el); if (h) h.onclick = function () { url = ''; prev(); }; };
    var up = function (f) { if (!f) return; $('#dz', m.el).innerHTML = '<div class="muted">Mengunggah…</div>'; kecilkan(f, 1100).then(function (data) { return T('stimulus.unggah', { base64: data, mime: 'image/jpeg' }); }).then(function (r) { url = r.url; $('#dz', m.el).innerHTML = I('checkc', 'l') + '<div>Gambar terunggah. Klik untuk mengganti.</div>'; prev(); }, function (e) { $('#dz', m.el).innerHTML = I('image', 'l') + '<div>Seret gambar ke sini atau <u>pilih berkas</u></div>'; Toast.err(e.message); }); };
    var dz = $('#dz', m.el), fi = $('#sFile', m.el); dz.onclick = function () { fi.click(); }; fi.onchange = function () { up(fi.files[0]); };
    ['dragover', 'dragenter'].forEach(function (ev) { dz.addEventListener(ev, function (e) { e.preventDefault(); dz.classList.add('over'); }); }); ['dragleave', 'drop'].forEach(function (ev) { dz.addEventListener(ev, function (e) { e.preventDefault(); dz.classList.remove('over'); if (ev === 'drop') up(e.dataTransfer.files[0]); }); }); prev();
  }
  Router.daftar('stimulus', {
    judul: 'Stimulus', kerangka: 'tabel', muat: function () { return [['stimulus.list', {}], ['soal.list', {}]]; },
    render: function (ctx) {
      return semua(Halaman.stimulus.muat()).then(function (x) {
        var jml = {}; x[1].forEach(function (s) { if (s.id_stimulus) jml[s.id_stimulus] = (jml[s.id_stimulus] || 0) + 1; });
        var sp = { id: 'tabel', data: x[0].slice().reverse(), cariKeys: ['judul', 'isi', 'mapel'], ph: 'Cari stimulus…', kosong: { judul: 'Belum ada stimulus', teks: 'Stimulus = bacaan/gambar yang dipakai bersama beberapa soal.' },
          kolom: [{ l: 'Judul', fn: function (r) { return '<b>' + esc(r.judul || '(tanpa judul)') + '</b><div class="muted sm">' + esc((r.isi || '').slice(0, 90)) + (r.isi && r.isi.length > 90 ? '…' : '') + '</div>'; } }, { l: 'Mapel', k: 'mapel' }, { l: 'Jenis', fn: function (r) { return '<span class="pill mint">' + esc(r.jenis) + '</span>'; } }, { l: 'Gambar', fn: function (r) { return r.gambar ? '<img src="' + esc(r.gambar) + '" alt="" style="height:36px;border-radius:6px" loading="lazy" referrerpolicy="no-referrer">' : '—'; } }, { l: 'Dipakai', fn: function (r) { return (jml[r.id] || 0) + ' soal'; } }],
          aksi: function (r) { return ib('ubah', 'pencil', 'Ubah', r.id) + ib('hapus', 'trash', 'Hapus', r.id); } };
        ctx.el.innerHTML = ph('Stimulus', 'Bacaan dan gambar yang dipakai oleh banyak soal', bt('baru', 'Stimulus Baru', 'plusc', 'pri'), 'DATA • ' + tahun()) + subtabs('stimulus', TAB_DATA) + Tabel.html(ctx, sp);
        ctx.aksi({ baru: function () { formStimulus(); }, ubah: function (t) { formStimulus(x[0].filter(function (r) { return r.id === t.getAttribute('data-id'); })[0]); }, hapus: function (t) { var r = x[0].filter(function (z) { return z.id === t.getAttribute('data-id'); })[0]; tanya('Hapus stimulus "' + (r.judul || r.id) + '"?', { ya: 'Hapus', bahaya: true }).then(function (y) { if (y) T('stimulus.hapus', { id: r.id }, { optimis: optHapus('stimulus.list', r.id) }).then(function () { Toast.ok('Stimulus dihapus.'); }, function (e) { Toast.err(e.message); }); }); } });
      });
    }
  });

  // ================= SOAL =================
  function formSoal(row, stimList) {
    var b = boot(), v = row || { tipe: 'PG', bobot: 1 }, st = { tipe: v.tipe, opsi: (v.opsi && v.opsi.length ? v.opsi.slice() : ['', '', '', '']), kunci: v.kunci ? v.kunci.slice() : [] };
    if (st.tipe === 'BS' && st.kunci.length !== st.opsi.length) st.kunci = st.opsi.map(function () { return true; });
    var mapelOpt = peran() === 'guru' ? b.me.mapel : b.mapel;
    var m = Dlg.modal({ judul: row ? 'Ubah Soal' : 'Soal Baru', lebar: 'lebar', badan: '<div class="row between wrap"><div class="seg" id="qTipe"><button data-t="PG">Pilihan Ganda</button><button data-t="PGK">PG Kompleks</button><button data-t="BS">Benar/Salah</button></div></div>' +
      '<div class="grid3"><label class="f"><span>Mata pelajaran *</span><select class="in" id="qMapel">' + U.pilihan(mapelOpt, v.mapel, 'Pilih…') + '</select></label><label class="f"><span>Paket (opsional)</span><input class="in" id="qPaket" value="' + esc(v.paket || '') + '"></label><label class="f"><span>Bobot</span><input class="in" id="qBobot" type="number" step="0.5" min="0.5" value="' + esc(v.bobot || 1) + '"></label></div>' +
      '<label class="f"><span>Stimulus (opsional)</span><select class="in" id="qStim"></select></label><div id="qStimPrev" class="info-box hide"></div><label class="f"><span>Pertanyaan *</span><textarea class="in" id="qTanya" rows="3">' + esc(v.pertanyaan || '') + '</textarea></label><div><div class="b" id="qOpsiJudul" style="margin-bottom:8px"></div><div id="qOpsi" class="col gap-s"></div><button class="btn sm out" id="qTambah" style="margin-top:8px">' + I('plus', 's') + 'Tambah pilihan</button></div><div class="errtxt hide" id="qErr"></div>',
      aksi: [{ label: 'Batal', kelas: 'out' }, { id: 'simpan', label: 'Simpan Soal', kelas: 'dark', ikon: 'save', fn: simpan }] });
    var el = m.el, stimOpt = function () { var mp = $('#qMapel', el).value; return stimList.filter(function (s) { return !mp || s.mapel === mp; }).map(function (s) { return { v: s.id, t: (s.judul || s.id) + ' — ' + (s.isi || '').slice(0, 40) }; }); };
    function isiStim() { var cur = row ? row.id_stimulus : ''; $('#qStim', el).innerHTML = U.pilihan(stimOpt(), $('#qStim', el).value || cur, 'Tanpa stimulus'); prevStim(); }
    function prevStim() { var id = $('#qStim', el).value, s = stimList.filter(function (x) { return x.id === id; })[0], p = $('#qStimPrev', el); if (s) { p.classList.remove('hide'); p.innerHTML = I('book') + '<div><b>' + esc(s.judul || '') + '</b><div class="sm">' + esc((s.isi || '').slice(0, 220)) + '</div></div>'; } else p.classList.add('hide'); }
    function gambarOpsi() {
      var t = st.tipe, maks = t === 'BS' ? 10 : 5;
      $$('#qTipe button', el).forEach(function (x) { x.classList.toggle('on', x.getAttribute('data-t') === t); });
      $('#qOpsiJudul', el).textContent = t === 'BS' ? 'Pernyataan (tentukan Benar/Salah)' : (t === 'PG' ? 'Pilihan jawaban (pilih 1 kunci)' : 'Pilihan jawaban (pilih semua kunci)');
      $('#qOpsi', el).innerHTML = st.opsi.map(function (o, i) {
        var kontrol = t === 'PG' ? '<input type="radio" name="kunciPG" data-k="' + i + '" ' + (st.kunci[0] === i ? 'checked' : '') + ' aria-label="Kunci ' + (i + 1) + '" style="width:20px;height:20px;accent-color:var(--primary-c)">' : t === 'PGK' ? '<input type="checkbox" data-k="' + i + '" ' + (st.kunci.indexOf(i) >= 0 ? 'checked' : '') + ' aria-label="Kunci ' + (i + 1) + '" style="width:20px;height:20px;accent-color:var(--primary-c)">' : '<div class="seg"><button data-bk="' + i + ':1" class="' + (st.kunci[i] === true ? 'on' : '') + '">Benar</button><button data-bk="' + i + ':0" class="' + (st.kunci[i] === false ? 'on' : '') + '">Salah</button></div>';
        return '<div class="row"><b style="width:22px">' + (t === 'BS' ? (i + 1) : 'ABCDE'[i]) + '</b><input class="in sm grow" data-o="' + i + '" value="' + esc(o) + '" placeholder="' + (t === 'BS' ? 'Pernyataan…' : 'Teks pilihan…') + '">' + kontrol + '<button class="btn sm ic ghost" data-del="' + i + '" aria-label="Hapus">' + I('x', 's') + '</button></div>'; }).join('');
      $('#qTambah', el).classList.toggle('hide', st.opsi.length >= maks);
    }
    function sinkron() { $$('[data-o]', el).forEach(function (i) { st.opsi[+i.getAttribute('data-o')] = i.value; }); }
    isiStim(); gambarOpsi();
    $('#qMapel', el).onchange = isiStim; $('#qStim', el).onchange = prevStim;
    $('#qTipe', el).onclick = function (e) { var t = e.target.closest('[data-t]'); if (!t) return; sinkron(); var n = t.getAttribute('data-t'); if (n === st.tipe) return; st.tipe = n; st.kunci = n === 'BS' ? st.opsi.map(function () { return true; }) : []; if (n === 'BS' && st.opsi.length < 2) st.opsi = ['', '']; if (n !== 'BS' && st.opsi.length < 2) st.opsi = ['', '', '', '']; if (n !== 'BS' && st.opsi.length > 5) st.opsi = st.opsi.slice(0, 5); gambarOpsi(); };
    $('#qTambah', el).onclick = function () { sinkron(); st.opsi.push(''); if (st.tipe === 'BS') st.kunci.push(true); gambarOpsi(); };
    $('#qOpsi', el).oninput = function () { sinkron(); };
    $('#qOpsi', el).onclick = function (e) { sinkron();
      var d = e.target.closest('[data-del]'), k = e.target.closest('input[data-k]'), bk = e.target.closest('[data-bk]');
      if (d) { var i = +d.getAttribute('data-del'); if (st.opsi.length <= 2) return Toast.warn('Minimal 2 pilihan.'); st.opsi.splice(i, 1); if (st.tipe === 'BS') st.kunci.splice(i, 1); else st.kunci = st.kunci.filter(function (x) { return x !== i; }).map(function (x) { return x > i ? x - 1 : x; }); gambarOpsi(); }
      else if (k) { var j = +k.getAttribute('data-k'); if (st.tipe === 'PG') st.kunci = [j]; else { var p = st.kunci.indexOf(j); if (p >= 0) st.kunci.splice(p, 1); else st.kunci.push(j); } }
      else if (bk) { var q = bk.getAttribute('data-bk').split(':'); st.kunci[+q[0]] = q[1] === '1'; gambarOpsi(); } };
    function simpan(mm, bb) {
      sinkron(); var e = $('#qErr', el); e.classList.add('hide');
      var d = { id: row && row.id, tipe: st.tipe, mapel: $('#qMapel', el).value, paket: $('#qPaket', el).value.trim(), bobot: Number($('#qBobot', el).value) || 1, id_stimulus: $('#qStim', el).value, pertanyaan: $('#qTanya', el).value.trim(), opsi: st.opsi.map(function (x) { return x.trim(); }), kunci: st.tipe === 'BS' ? st.kunci : st.kunci.slice().sort() };
      bb.classList.add('load'); bb.disabled = true;
      T('soal.simpan', { data: d }, { optimis: row ? optUbah('soal.list', row.id, d) : optTambah('soal.list', Object.assign({ status: 'Aktif' }, d)) }).then(function () { Toast.ok('Soal tersimpan.'); mm.tutup(); }, function (er) { e.textContent = er.message; e.classList.remove('hide'); bb.classList.remove('load'); bb.disabled = false; e.scrollIntoView({ block: 'nearest' }); });
    }
  }
  function donatMini(bag) {
    var tot = bag.reduce(function (a, b) { return a + b.n; }, 0) || 1, c = 2 * Math.PI * 15, off = 0;
    return '<svg viewBox="0 0 40 40" width="44" height="44" style="transform:rotate(-90deg)" role="img" aria-label="Komposisi tipe soal"><circle cx="20" cy="20" r="15" fill="none" stroke="#e6e9e7" stroke-width="7"/>' + bag.map(function (b) { var len = c * b.n / tot, e = '<circle cx="20" cy="20" r="15" fill="none" stroke="' + b.w + '" stroke-width="7" stroke-dasharray="' + len + ' ' + (c - len) + '" stroke-dashoffset="' + (-off) + '"/>'; off += len; return e; }).join('') + '</svg>';
  }
  Router.daftar('soal', {
    judul: 'Soal', kerangka: 'tabel', muat: function () { return [['soal.list', {}], ['stimulus.list', {}], ['soal.acak.get', {}]]; },
    render: function (ctx) {
      return semua(Halaman.soal.muat()).then(function (x) {
        var b = boot(), st = HST['soal.tabel'] = HST['soal.tabel'] || { q: '', p: 1 }, stimMap = {}, rows = x[0], acak = x[2]; x[1].forEach(function (s) { stimMap[s.id] = s; });
        var mapelOpt = peran() === 'guru' ? b.me.mapel : b.mapel, jml = function (t) { return rows.filter(function (r) { return r.tipe === t; }).length; }, tot = rows.length, terbit = rows.filter(function (r) { return r.status !== 'Nonaktif'; }).length, pers = function (n) { return tot ? Math.round(n / tot * 100) : 0; };
        var sp = { id: 'tabel', data: rows.slice().reverse(), cariKeys: ['pertanyaan', 'mapel', 'tipe', 'paket', 'id'], cari: false, cb: true, satuan: 'soal', filterKey: ['mapel', 'tipe', 'status'], kosong: { judul: 'Belum ada soal', teks: 'Klik "Tambah Soal" atau impor dari CSV.' },
          filter: function (r, s) { return (!s.mapel || r.mapel === s.mapel) && (!s.tipe || r.tipe === s.tipe) && (!s.status || (s.status === 'Terbit' ? r.status !== 'Nonaktif' : r.status === 'Nonaktif')); },
          kolom: [{ l: 'Pertanyaan', fn: function (r) { return '<div class="b" style="max-width:280px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(r.pertanyaan) + '</div><div class="sm muted">ID: ' + esc(r.id) + (r.paket ? ' • Paket ' + esc(r.paket) : '') + '</div>'; } }, { l: 'Mapel', k: 'mapel' },
            { l: 'Tipe', fn: function (r) { return '<span class="pill ' + (r.tipe === 'PG' ? '' : r.tipe === 'PGK' ? 'lime' : 'pink') + '">' + r.tipe + '</span>'; } }, { l: 'Stimulus', fn: function (r) { var s = stimMap[r.id_stimulus]; return s ? '<span class="sm b" style="display:inline-block;max-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(s.judul || 'Stimulus') + '</span>' : '—'; } },
            { l: 'Bobot', cls: 'c', fn: function (r) { return '<b>' + esc(r.bobot) + '</b>'; } }, { l: 'Status', fn: function (r) { return r.status === 'Nonaktif' ? '<span class="pill dot">Draf</span>' : '<span class="pill mint dot">Terbit</span>'; } }],
          aksi: function (r) { return ib('ubah', 'pencil', 'Ubah', r.id) + ib('dup', 'copy', 'Duplikat', r.id) + ib('hapus', 'trash', 'Hapus', r.id); } };
        var a0 = acak['*'] || { soal: 'YA', opsi: 'YA' }, pilMapel = HST['soal.acakMapel'] || '*', ac = acak[pilMapel] || a0;
        ctx.el.innerHTML = ph('Soal', 'Kelola bank soal PG, PGK, dan Benar/Salah', bt('impor', 'Impor', 'upload', 'white') + bt('baru', 'Tambah Soal', 'plus', 'pri'), 'BANK SOAL • ' + tahun()) + subtabs('soal', TAB_DATA) +
          '<div class="kpi-m"><div class="k"><div><div class="l">Total Bank Soal</div><div class="v">' + tot + '</div></div><span class="bg b" style="width:36px;height:36px;border-radius:50%;display:grid;place-items:center">' + I('help', 's') + '</span></div>' +
          '<div class="k"><div><div class="l">Soal Terbit</div><div class="v">' + terbit + (tot ? ' <small>' + (Math.round(terbit / tot * 1000) / 10) + '%</small>' : '') + '</div></div><span class="bg a" style="width:36px;height:36px;border-radius:50%;display:grid;place-items:center">' + I('checkc', 's') + '</span></div>' +
          '<div class="k"><div><div class="l">Dalam Draf</div><div class="v">' + (tot - terbit) + '</div></div><span class="bg c" style="width:36px;height:36px;border-radius:50%;display:grid;place-items:center">' + I('editnote', 's') + '</span></div>' +
          '<div class="k"><div><div class="l">Komposisi Tipe</div><div class="sm b" style="margin-top:2px">PG ' + pers(jml('PG')) + '% • PGK ' + pers(jml('PGK')) + '% • BS ' + pers(jml('BS')) + '%</div></div>' + donatMini([{ n: jml('PG'), w: '#1e3b2f' }, { n: jml('PGK'), w: '#98da27' }, { n: jml('BS'), w: '#ecbbb6' }]) + '</div></div>' +
          '<div class="card pad16" id="acakKartu" style="margin-bottom:24px"><div class="row between wrap"><div class="row"><span class="bg b" style="width:36px;height:36px;border-radius:50%;display:grid;place-items:center">' + I('tune', 's') + '</span><div><h3>Pengaturan Acak Soal</h3><p class="sm muted">Atur apakah urutan soal dan pilihan jawaban diacak untuk setiap siswa. Berlaku untuk sesi yang memilih “Ikuti pengaturan Bank Soal”.</p></div></div></div>' +
          '<div class="row wrap" style="margin-top:14px;gap:20px"><label class="f" style="min-width:220px"><span>Mata pelajaran</span><select class="in sm" id="acMapel">' + U.pilihan([{ v: '*', t: 'Semua mapel (bawaan)' }].concat(mapelOpt.map(function (m) { return { v: m, t: m + (acak[m] ? ' • diatur' : '') }; })).filter(function (o) { return peran() !== 'guru' || o.v !== '*'; }), pilMapel) + '</select></label>' +
          '<div class="toggle-row grow" style="padding:10px 14px"><div><b>Acak urutan soal</b><span id="acSoalT">' + (ac.soal === 'TIDAK' ? 'Soal tampil sesuai urutan bank soal.' : 'Urutan soal diacak berbeda untuk tiap siswa.') + '</span></div><label class="switch"><input type="checkbox" id="acSoal"' + (ac.soal === 'TIDAK' ? '' : ' checked') + ' aria-label="Acak urutan soal"><i></i></label></div>' +
          '<div class="toggle-row grow" style="padding:10px 14px"><div><b>Acak pilihan jawaban</b><span id="acOpsiT">' + (ac.opsi === 'TIDAK' ? 'Pilihan A–E tampil sesuai input.' : 'Urutan pilihan diacak per siswa.') + '</span></div><label class="switch"><input type="checkbox" id="acOpsi"' + (ac.opsi === 'TIDAK' ? '' : ' checked') + ' aria-label="Acak pilihan jawaban"><i></i></label></div>' +
          '<button class="btn dark" data-aksi="simpanAcak">' + I('save', 's') + 'Simpan</button></div></div>' +
          '<div class="filter-card no-print"><div class="cari-f field-icon kiri"><input class="in" data-tb-cari="tabel" placeholder="Cari pertanyaan, mapel, atau stimulus…" value="' + esc(st.q) + '" aria-label="Cari">' + I('search', 's') + '</div>' +
          '<select class="in" style="width:auto" name="mapel" data-tb-filter="tabel" aria-label="Mapel">' + U.pilihan(mapelOpt, st.mapel, 'Semua Mapel') + '</select><select class="in" style="width:auto" name="tipe" data-tb-filter="tabel" aria-label="Tipe">' + U.pilihan(['PG', 'PGK', 'BS'], st.tipe, 'Semua Tipe') + '</select><select class="in" style="width:auto" name="status" data-tb-filter="tabel" aria-label="Status">' + U.pilihan(['Terbit', 'Draf'], st.status, 'Semua Status') + '</select><button class="btn" data-tb-reset="tabel">' + I('restart', 's') + 'Reset</button></div>' + Tabel.html(ctx, sp);
        var cari = function (id) { return rows.filter(function (r) { return r.id === id; })[0]; };
        var sinkAcak = function () { var m = $('#acMapel', ctx.el).value, v = acak[m] || a0; $('#acSoal', ctx.el).checked = v.soal !== 'TIDAK'; $('#acOpsi', ctx.el).checked = v.opsi !== 'TIDAK'; HST['soal.acakMapel'] = m; teksAcak(); };
        var teksAcak = function () { $('#acSoalT', ctx.el).textContent = $('#acSoal', ctx.el).checked ? 'Urutan soal diacak berbeda untuk tiap siswa.' : 'Soal tampil sesuai urutan bank soal.'; $('#acOpsiT', ctx.el).textContent = $('#acOpsi', ctx.el).checked ? 'Urutan pilihan diacak per siswa.' : 'Pilihan A–E tampil sesuai input.'; };
        $('#acMapel', ctx.el).onchange = sinkAcak; $('#acSoal', ctx.el).onchange = teksAcak; $('#acOpsi', ctx.el).onchange = teksAcak;
        ctx.aksi({ baru: function () { formSoal(null, x[1]); }, impor: function () { Router.pergi('impor', { jenis: 'soal' }); }, ubah: function (t) { formSoal(cari(t.getAttribute('data-id')), x[1]); },
          simpanAcak: function (t) { var m = $('#acMapel', ctx.el).value, p = { mapel: m, soal: $('#acSoal', ctx.el).checked ? 'YA' : 'TIDAK', opsi: $('#acOpsi', ctx.el).checked ? 'YA' : 'TIDAK' }; t.classList.add('load');
            T('soal.acak.simpan', p, { optimis: [{ a: 'soal.acak.get', fn: function (o) { o[m] = { soal: p.soal, opsi: p.opsi }; return o; } }] }).then(function () { Toast.ok('Pengaturan acak ' + (m === '*' ? 'semua mapel' : m) + ' tersimpan.'); }, function (e) { Toast.err(e.message); }).then(function () { t.classList.remove('load'); }); },
          dup: function (t) { T('soal.duplikat', { id: t.getAttribute('data-id') }, { optimis: [{ a: 'soal.list', saat: 'akhir', fn: function (l, h) { var r = l.filter(function (z) { return z.id === t.getAttribute('data-id'); })[0]; if (r && h) l.push(Object.assign({}, r, { id: h.id })); return l; } }] }).then(function () { Toast.ok('Soal diduplikat.'); }, function (e) { Toast.err(e.message); }); },
          hapus: function (t) { tanya('Hapus soal ini?', { ya: 'Hapus', bahaya: true }).then(function (y) { if (y) T('soal.hapus', { id: t.getAttribute('data-id') }, { optimis: optHapus('soal.list', t.getAttribute('data-id')) }).then(function () { Toast.ok('Soal dihapus.'); }, function (e) { Toast.err(e.message); }); }); } });
      });
    }
  });

  // ================= AKUN =================
  Router.daftar('akun', {
    judul: 'Akun Staf', kerangka: 'tabel', muat: function () { return [['akun.list', {}]]; },
    render: function (ctx) {
      return Q('akun.list', {}).then(function (rows) {
        var b = boot(), peranNama = { admin: 'Admin / Proktor', pengawas: 'Pengawas Ruang', guru: 'Guru / Operator' };
        var sp = { id: 'tabel', data: rows, cariKeys: ['nama', 'username', 'peran'], kosong: { judul: 'Belum ada akun' }, kolom: [{ l: 'Nama', fn: function (r) { return '<b>' + esc(r.nama) + '</b><div class="muted sm">@' + esc(r.username) + '</div>'; } }, { l: 'Peran', fn: function (r) { return '<span class="pill ' + (r.peran === 'admin' ? 'info' : r.peran === 'pengawas' ? 'warn' : 'mint') + '">' + esc(peranNama[r.peran] || r.peran) + '</span>'; } }, { l: 'Cakupan', fn: function (r) { return esc(r.peran === 'guru' ? (r.mapel || 'semua mapel') : (r.peran === 'pengawas' ? (r.ruang_diawasi || '—') : 'Seluruh sistem')); } }, { l: 'Status', fn: function (r) { return U.pil(r.status); } }],
          aksi: function (r) { return ib('reset', 'key', 'Reset kata sandi', r.id) + ib('ubah', 'pencil', 'Ubah', r.id) + ib('hapus', 'trash', 'Hapus', r.id); } };
        ctx.el.innerHTML = ph('Akun Staf', 'Admin, pengawas ruang, dan guru', bt('baru', 'Akun Baru', 'plusc', 'pri'), 'PENGATURAN • ' + tahun()) + Tabel.html(ctx, sp);
        var f = function (row) { Form.buka({ judul: row ? 'Ubah Akun' : 'Akun Baru', lebar: 'lebar', nilai: row || { status: 'Aktif', peran: 'guru' }, fields: [{ k: 'username', label: 'Nama pengguna', req: true, hint: 'Huruf kecil/angka, min. 3 karakter' }, { k: 'nama', label: 'Nama lengkap', req: true }, { k: 'peran', label: 'Peran', tipe: 'select', req: true, opts: [{ v: 'admin', t: 'Admin / Proktor' }, { v: 'pengawas', t: 'Pengawas Ruang' }, { v: 'guru', t: 'Guru / Operator' }] }, { k: 'status', label: 'Status', tipe: 'select', opts: ['Aktif', 'Nonaktif'] },
          { k: 'mapel', label: 'Mapel diampu (guru)', hint: 'Pisahkan koma. Tersedia: ' + b.mapel.join(', ') }, { k: 'ruang_diawasi', label: 'Ruang diawasi (pengawas)', hint: 'Pisahkan koma. Tersedia: ' + b.ruangList.join(', ') }, { k: 'email', label: 'Email (opsional)', tipe: 'email' }, { k: 'sandi', label: row ? 'Kata sandi baru (kosongkan bila tetap)' : 'Kata sandi awal', tipe: 'password', req: !row, hint: 'Min. 8 karakter, huruf dan angka' }],
          simpan: function (d) { if (row) d.id = row.id; return T('akun.simpan', { data: d }, { optimis: row ? optUbah('akun.list', row.id, d) : optTambah('akun.list', Object.assign({ status: 'Aktif' }, d)) }).then(function () { Toast.ok('Akun tersimpan.'); }); } }); };
        var cari = function (id) { return rows.filter(function (r) { return r.id === id; })[0]; };
        ctx.aksi({ baru: function () { f(); }, ubah: function (t) { f(cari(t.getAttribute('data-id'))); },
          reset: function (t) { var r = cari(t.getAttribute('data-id')); tanya('Buat kata sandi baru untuk ' + r.nama + '? Perangkat yang sedang masuk akan keluar.', { ya: 'Reset sandi' }).then(function (y) { if (y) T('akun.resetSandi', { id: r.id }).then(function (s) { Dlg.modal({ judul: 'Kata sandi baru', lebar: 'sempit', badan: '<p>Berikan kepada <b>' + esc(r.nama) + '</b>. Kata sandi ini hanya tampil sekali.</p><div class="token-besar" style="font-size:22px;letter-spacing:.08em">' + esc(s.sandi) + '</div>', aksi: [{ label: 'Salin', kelas: 'out', ikon: 'copy', fn: function () { U.salin(s.sandi); } }, { label: 'Selesai', kelas: 'dark' }] }); }, function (e) { Toast.err(e.message); }); }); },
          hapus: function (t) { var r = cari(t.getAttribute('data-id')); tanya('Hapus akun ' + r.nama + '?', { ya: 'Hapus', bahaya: true }).then(function (y) { if (y) T('akun.hapus', { id: r.id }, { optimis: optHapus('akun.list', r.id) }).then(function () { Toast.ok('Akun dihapus.'); }, function (e) { Toast.err(e.message); }); }); } });
      });
    }
  });
})();
