# CBT Ujian MI. Raudlatus Shalihin — Frontend (GitHub Pages)

Aplikasi ujian berbasis komputer (CBT) bergaya ANBK untuk madrasah. Folder ini adalah **frontend statis** (HTML + CSS + JavaScript murni, tanpa framework; ikon tertanam, font desain dimuat dari Google Fonts bila online).
Data dan logika ada di **backend Google Apps Script + Google Sheets** (berkas `.gs` diserahkan terpisah).

```
index.html            halaman utama (satu-satunya halaman; navigasi memakai #/rute)
manifest.json, sw.js  PWA: bisa dipasang di layar utama HP; hanya berkas statis yang di-cache
offline.html          layar saat tidak ada jaringan
css/style.css         seluruh gaya (token desain hijau tua + hijau limau)
js/config.js          ← SATU-SATUNYA berkas yang perlu Anda ubah (URL Web App GAS)
js/core.js            API, lapisan data cepat (SWR + batch), sesi, router, kerangka
js/exam.js            alur siswa: konfirmasi → ujian → hasil (timer server, simpan otomatis, offline)
js/admin1.js          dashboard, monitoring, sesi, token, peserta, ruang, stimulus, soal, akun
js/admin2.js          hasil, cetak & dokumen, kontak wali (CRM), notifikasi WA, impor, pengaturan
assets/               logo dan ikon PWA
```

## Pasang (ringkas)
1. Ikuti **PANDUAN-INSTALASI.md** bagian backend → dapatkan URL Web App berakhiran `/exec`.
2. Edit `js/config.js`, ganti `GAS_API_URL` dengan URL tersebut.
3. Unggah **isi folder ini** ke repository GitHub (berkas `index.html` harus berada di akar repository).
4. GitHub → Settings → Pages → *Deploy from a branch* → `main` / `(root)`.

## Keamanan
- Tidak ada rahasia di frontend. URL `/exec` memang publik; semua rahasia (sandi, token Fonnte, kunci sesi) ada di *Script Properties* backend.
- Kunci jawaban tidak pernah dikirim ke peramban siswa.
- `index.html` memuat Content-Security-Policy; semua skrip dari domain sendiri, koneksi data hanya ke `script.google.com`.

## Catatan teknis
- Font Plus Jakarta Sans + Inter dimuat dari Google Fonts (tidak memblokir tampilan; dicache oleh service worker). Offline → font sistem. Ikon sudah tertanam di `js/ikon.js`.
- Logo, foto latar login, dan foto kelas bawaan diambil dari desain (lihat `LOGO_BAWAAN`, `BG_LOGIN`, `FOTO_KELAS` di `js/config.js`); ganti sesuai kebutuhan. Logo madrasah juga dapat diunggah di menu **Madrasah**.
- Versi 1.2.0 — lihat `CHANGELOG.md`.
- QR pada kartu peserta diambil dari `api.qrserver.com` saat dicetak (butuh internet); bila gagal, kode verifikasi teks tetap tercetak.
