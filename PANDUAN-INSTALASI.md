# Panduan Instalasi — CBT Ujian MI. Raudlatus Shalihin (v1.2.0)

Panduan untuk orang awam. Total waktu ±45–60 menit. Anda membutuhkan: akun Google (sebaiknya akun resmi madrasah), akun GitHub (gratis), dan laptop.

Aplikasi terdiri dari dua bagian:

| Bagian | Isi | Tempat |
|---|---|---|
| **Backend** | 12 berkas (`appsscript.json` + 11 berkas `.gs`) | Google Apps Script (diserahkan terpisah) |
| **Frontend** | berkas di ZIP ini (`index.html`, `css`, `js`, `assets`) | GitHub Pages |

---

## A. Pasang Backend (Google Apps Script)

### A1. Buat proyek
1. Buka <https://script.google.com> → **Proyek baru** (*New project*).
2. Klik nama proyek (kiri atas) → ganti menjadi `CBT Ujian MI Raudlatus Shalihin`.

### A2. Atur zona waktu dan izin
1. Klik ikon roda gigi **Setelan proyek** (*Project Settings*) → centang **Tampilkan file manifes "appsscript.json" di editor**.
2. Kembali ke **Editor**. Klik `appsscript.json` → hapus isinya → tempel isi berkas `appsscript.json` dari paket backend → **Ctrl+S**.

### A3. Tempel 11 berkas `.gs`
Untuk **setiap** berkas, urutannya bebas, tetapi **namanya harus persis sama**:
1. Berkas pertama: klik ⋮ di samping `Kode.gs` → **Ganti nama** → `Config` (tanpa `.gs`).
2. Berkas berikutnya: klik **+** di samping **Berkas** → **Skrip** → ketik nama (mis. `Core`) → Enter.
3. Klik area kode → **Ctrl+A** → tempel isi berkas → **Ctrl+S**.

Daftar berkas: `Config`, `Core`, `Auth`, `Master`, `Ujian`, `Monitor`, `Migrasi`, `Notifikasi`, `Crm`, `Dokumen`, `Sistem`.

### A4. Jalankan setup (sekali saja)
1. Pilih fungsi **`setupAppEnvironment`** pada menu di bagian atas editor → klik **Jalankan**.
2. Klik **Tinjau izin** → pilih akun Anda → **Lanjutan** → **Buka … (tidak aman)** → **Izinkan**. (Peringatan ini normal untuk skrip buatan sendiri.)
3. Tunggu **Log eksekusi** menulis **✅ SELESAI**.

### A5. Catat kata sandi (hanya tampil sekali!)
Di Log eksekusi ada dua bagian ini:
```
🔐 AKSES DARURAT ... pengguna = darurat · sandi = xxxxxxxxxxxxxxxx
👤 AKUN ADMIN ... pengguna = admin · sandi = xxxxxxxxxxxx
```
**Salin dan simpan keduanya sekarang** (pengelola sandi). Bila hilang: jalankan fungsi `resetAksesDarurat` (sandi darurat baru). Setup juga membuat folder Drive **CBT Ujian MI Raudlatus Shalihin** dan spreadsheet database di dalamnya.

### A6. Deploy sebagai Aplikasi Web
1. **Deploy** → **Penerapan baru** → ikon roda gigi → **Aplikasi web**.
2. **Jalankan sebagai**: **Saya**. **Yang memiliki akses**: **Siapa saja**. → **Deploy**.
3. Salin **URL Aplikasi web** (berakhiran `/exec`).

### A7. Tes koneksi
Buka URL `/exec` di tab baru. Harus tampil tulisan yang diawali `{"ok":true`.

---

## B. Pasang Frontend (GitHub Pages)

### B1. Isi alamat server
1. Ekstrak ZIP frontend. Buka `js/config.js` dengan Notepad.
2. Ganti `GANTI_DENGAN_URL_WEB_APP_GAS_ANDA/exec` dengan URL `/exec` dari A6 (seluruhnya, termasuk `https://…`). Simpan.

### B2. Buat repository
1. Buka <https://github.com/new> → *Repository name*: `cbt-mi` (bebas) → **Public** → jangan centang *Add a README* → **Create repository**.

### B3. Unggah berkas (cara paling mudah, tanpa Git)
1. Di halaman repository kosong, klik **uploading an existing file**.
2. Buka folder hasil ekstrak, **pilih semua isinya** (`index.html`, `css`, `js`, `assets`, `manifest.json`, `sw.js`, `offline.html`, `.nojekyll`, …) lalu seret ke halaman GitHub. *Pastikan `index.html` berada di akar repository, bukan di dalam folder lain.*
3. Klik **Commit changes**.

<details><summary>Alternatif: lewat Git (terminal)</summary>

Buka PowerShell di folder hasil ekstrak, lalu satu per satu:
```
git init
git add .
git commit -m "CBT Ujian v1.0.0"
git branch -M main
git remote add origin https://github.com/USERNAME/cbt-mi.git
git push -u origin main
```
Bila diminta *Password*, GitHub tidak menerima kata sandi akun: buat **Personal Access Token** (centang `repo`) di <https://github.com/settings/tokens/new> dan tempel sebagai password.
</details>

### B4. Aktifkan GitHub Pages
1. Repository → **Settings** → **Pages**.
2. **Source**: *Deploy from a branch*. **Branch**: `main`, folder `/ (root)` → **Save**.
3. Tunggu ±1–2 menit; muat ulang halaman Pages. Alamat situs muncul: `https://USERNAME.github.io/cbt-mi/`.

### B5. Mengubah berkas di kemudian hari
Unggah ulang berkas yang berubah (atau `git push`). Situs diperbarui ±1 menit. Bila tampilan lama masih muncul tekan **Ctrl+F5**.

---

## C. Masuk pertama (admin)

1. Buka alamat situs → pilih tab **Admin** (untuk Admin/Proktor/Pengawas) atau **Guru** → pengguna `admin` + sandi dari A5. Siswa memakai tab **Siswa** (NISN + token).
2. Menu **Madrasah**: periksa nama madrasah, tahun ajaran, daftar kelas & mata pelajaran; isi **Alamat aplikasi (GitHub Pages)**; **Simpan**. Lalu **Ganti kata sandi saya**.
3. Menu **Ruang** → tambah ruang (mis. `Ruang 01`). Menu **Peserta** → **Impor** CSV (unduh templatnya, isi, **Pindai** dulu baru **Impor**).
4. Menu **Stimulus** dan **Soal**: tambah manual atau impor CSV. Tipe soal: **PG**, **PG Kompleks**, **Benar/Salah**. Satu stimulus (bacaan/gambar) dapat dipakai banyak soal.
5. Menu **Akun Staf**: buat akun **Pengawas Ruang** (isi ruang yang diawasi) dan **Guru** (isi mapel yang diampu).
6. *(Disarankan sebelum ujian resmi)* Login sebagai `darurat` → **Madrasah → Isi data contoh** untuk mencoba alur dengan data palsu.

## C2. Atur acak soal dan anti-curang (v1.2)

- **Acak soal**: menu **Soal** → kartu **Pengaturan Acak Soal** → pilih mata pelajaran (atau "Semua mapel") → atur saklar *Acak urutan soal* dan *Acak pilihan jawaban* → **Simpan**. Berlaku untuk sesi yang memilih "Ikuti pengaturan Bank Soal" (bawaan saat membuat sesi).
- **Anti-curang**: menu **Madrasah → Anti-Curang & Aturan Ujian**. *Batas peringatan* bawaan 3: pelanggaran ke-1 dan ke-2 membunyikan alarm + layar peringatan; ke-3 membuat ujian **otomatis terkirim**. Isi 0 untuk mematikan pengiriman otomatis. Alarm juga dapat dimatikan.
- Yang dihitung sebagai pelanggaran: pindah tab/minimize, jendela kehilangan fokus, keluar dari layar penuh. Percobaan menyalin/mencetak hanya dicatat. Perhitungan ada di server.
- **Log Pelanggaran**: menu **Log Pelanggaran** (Admin dan Pengawas) menampilkan riwayat per siswa, ringkasan per siswa, filter, ekspor CSV/Excel, dan cetak.

> Catatan: alarm membutuhkan siswa menekan **Mulai Ujian** (peramban mewajibkan interaksi pengguna sebelum suara boleh diputar). Pada sebagian HP, peramban menghentikan JavaScript saat aplikasi di latar; peringatan dan alarm akan muncul begitu siswa kembali ke halaman ujian, dan kejadian tetap tercatat.

## D. Hari ujian

1. **Jadwal & Sesi** → **Sesi Baru** (mapel, tanggal, jam, durasi, kelas/ruang) → **Aktifkan**. Token 6 karakter dibuat otomatis (menu **Token**: tampil besar untuk dibacakan).
2. Siswa membuka alamat situs → NISN + token → konfirmasi data → **Mulai Ujian**.
3. Proktor/pengawas memantau di **Live Monitoring** (otomatis tiap 5 detik). Siswa terputus/pindah perangkat: **Buka kembali**. Selesai: **Tutup** sesi (siswa tersisa dinilai otomatis).
4. **Hasil**: nilai, sebaran, analisis butir soal; ekspor CSV/Excel atau cetak. **Terbitkan nilai** bila ingin siswa/wali melihatnya.
5. **Cetak & Dokumen**: kartu peserta ber-QR dan dokumen resmi (Berita Acara, Daftar Hadir, Rekap Nilai) ber-nomor, bertanda tangan PIN, ber-QR verifikasi.

## E. Fitur tambahan (opsional)

- **WhatsApp (Fonnte)**: daftar di fonnte.com, hubungkan nomor madrasah, salin token → menu **Notifikasi WA** → tempel & Simpan → centang *Aktifkan notifikasi WhatsApp* → Simpan. Isi nomor WA wali di data peserta lalu **Kontak Wali → Sinkron dari Peserta**.
- **Pasang di HP**: Android Chrome → ⋮ → *Instal aplikasi*. iPhone Safari → Bagikan → *Tambahkan ke Layar Utama*.
- **Dokumen resmi**: **Cetak & Dokumen → Dokumen Resmi** → *Siapkan template bawaan* → tambah pejabat (nama, jabatan, akun, PIN 6 angka) → *Buat dokumen* → Ajukan → pejabat menyetujui dengan PIN → Terbitkan (PDF ber-QR).

## F0. Memperbarui dari versi 1.0 ke 1.2
1. Apps Script: tempel ulang isi berkas `Config`, `Core`, `Auth`, `Master`, `Ujian`, `Monitor`, `Sistem` (yang lain tidak berubah) → **Ctrl+S**.
2. Jalankan fungsi `setupAppEnvironment` sekali (aman diulang; sesi lama otomatis mengikuti pengaturan acak Bank Soal).
3. **Deploy → Kelola penerapan → ikon pensil → Versi: Versi baru → Deploy** (URL `/exec` tidak berubah).
4. Frontend: ganti isi repository GitHub dengan isi ZIP v1.2.0, **kecuali** `js/config.js` yang sudah berisi URL Anda (tetapi salin baris `LOGO_BAWAAN`, `BG_LOGIN`, `FOTO_KELAS`, `VERSI` dari berkas baru).
5. Tekan **Ctrl+F5** di peramban; PWA di HP otomatis memperbarui diri pada pembukaan berikutnya.

## F. Memperbarui backend
Ubah kode di Apps Script → **Deploy** → **Kelola penerapan** → ikon pensil → **Versi: Versi baru** → **Deploy**. URL `/exec` tidak berubah. Bila Anda mengedit langsung isi Google Sheets, jalankan fungsi `bersihkanCache` agar aplikasi membaca data terbaru.

## G. Jika ada masalah

| Gejala | Penyebab & perbaikan |
|---|---|
| "Aplikasi belum dikonfigurasi" | `js/config.js` masih berisi alamat contoh → ulangi B1 lalu unggah ulang. |
| "Server membalas tidak valid" / tidak bisa terhubung | URL harus berakhiran `/exec`, akses **Siapa saja**; deployment harus versi terbaru (bagian F). |
| `… is not defined` saat Jalankan | Ada berkas `.gs` yang belum ditempel/disimpan atau namanya salah. |
| Siswa langsung "dikirim otomatis" | Batas peringatan tercapai (bawaan 3). Ubah di Madrasah → Anti-Curang, atau isi 0 untuk mematikan. |
| Siswa: "Belum waktunya ujian" | Jam mulai sesi belum tiba (siswa boleh masuk 15 menit lebih awal; ubah di Madrasah). |
| Siswa: "Sesi ujian belum dibuka" | Sesi masih Draf → **Aktifkan**. |
| Gambar stimulus tidak tampil | Kebijakan Google Workspace sekolah melarang berbagi publik. Minta admin Workspace mengizinkan "siapa pun dengan tautan" untuk folder `Gambar_Stimulus`, atau pakai akun Google biasa. |
| WA tidak terkirim | Periksa token Fonnte, perangkat Fonnte tersambung, nomor wali valid (08…), dan klik **Proses antrean sekarang**. |
| "Server sedang sibuk" | Banyak penulisan bersamaan; aplikasi mencoba ulang otomatis. |

## H. Batasan yang perlu diketahui
- Peramban **tidak dapat mengunci** perangkat siswa. Aplikasi mengurangi kecurangan (soal & pilihan diacak per siswa, token per sesi, waktu dari server, pencatatan keluar tab/layar penuh) tetapi tidak menghilangkannya — pengawasan ruang tetap diperlukan.
- Kuota Google Apps Script akun gratis: ±90 menit waktu eksekusi/hari dan 30 eksekusi bersamaan. Jalur ujian dirancang sangat ringan (tanpa baca Sheets pada penyimpanan jawaban), tetapi **lakukan uji coba dengan 10–20 siswa sebelum ujian resmi** dan pakai akun Google Workspace madrasah bila memungkinkan.
- Font desain dimuat dari Google Fonts (offline memakai font sistem). Foto latar login dan logo bawaan berasal dari desain dan dimuat dari server Google; ganti di `js/config.js` bila ingin berkas sendiri.
- QR pada kartu/dokumen memakai layanan `api.qrserver.com` (hanya memuat tautan verifikasi, tanpa data pribadi).
- Aplikasi ini diuji dengan simulator Google Apps Script dan browser otomatis; **uji pada akun Google Anda sendiri sebelum dipakai ujian sungguhan**.
