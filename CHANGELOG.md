# Catatan Perubahan

## 1.2.0
**Tampilan (UI/UX)**
- Seluruh antarmuka disamakan dengan desain Stitch: sidebar 220 px, header 64 px (logo + judul + pencarian), bilah bawah, tipografi Plus Jakarta Sans + Inter, radius/spasi/warna persis token desain.
- Layar login bergaya Stitch (foto madrasah sebagai latar, kartu, bidang ber-ikon).
- Halaman **Soal** (KPI, komposisi tipe, filter, tabel dengan kolom centang, paginasi bernomor), **Hasil/Laporan** (grafik batang, donat distribusi, pratinjau kartu peserta), **Pengaturan** (pratinjau identitas, unggah logo, saklar, tombol simpan melayang), dan layar ujian siswa (desktop + ponsel).
- Ikon Material Design ditanam langsung (tanpa CDN). Font desain dimuat dari Google Fonts bila online (dan disimpan service worker); bila offline, font sistem dipakai.

**Fitur baru**
- **Tab login Siswa · Admin · Guru** pada halaman login. Akun salah tab ditolak dengan petunjuk (setelah sandi terbukti benar).
- **Pengaturan acak soal di Bank Soal**: per mata pelajaran (atau semua mapel), terpisah untuk urutan soal dan urutan pilihan jawaban. Sesi dapat "Ikuti pengaturan Bank Soal" (bawaan) atau memaksa acak/tidak.
- **Anti-curang siswa**: keluar dari halaman ujian (pindah tab, minimize, jendela kehilangan fokus, keluar layar penuh) → alarm sirene + getar + layar peringatan "Peringatan 1/2/3". Pada peringatan ke-3 ujian **otomatis terkirim**. Batas dapat diubah (0 = nonaktif) dan alarm dapat dimatikan di menu Madrasah. Perhitungan dilakukan di server, bukan di peramban siswa.
- **Menu Log Pelanggaran**: riwayat kejadian per siswa (waktu, siswa, kelas/ruang, sesi, kejadian, keterangan "Peringatan ke-n dari N"), ringkasan per siswa, filter, ekspor CSV/Excel, cetak. Pengawas hanya melihat ruang yang diawasi.

**Performa**
- Aksi tulis (hapus, ubah, tambah, buka/tutup sesi, aktif/nonaktif token) kini **optimistis**: tampilan berubah seketika, server menyusul (dibatalkan otomatis bila gagal).
- Semua menu utama diambil lebih dulu dalam satu batch begitu dashboard tampil; perpindahan menu dari cache ±60–130 ms.
- Animasi transisi halaman dihapus; render ulang tanpa jeda setelah perubahan.
- Jawaban siswa tahan hilangnya status di server: salinan lokal penuh dikirim ulang otomatis.

**Upgrade dari 1.0.x**: tempel ulang berkas `.gs` yang berubah → jalankan `setupAppEnvironment` sekali (aman diulang; mengubah sesi lama agar mengikuti pengaturan acak Bank Soal) → Deploy → Kelola penerapan → Versi baru. Frontend: ganti seluruh isi repository dengan isi ZIP baru (pertahankan `js/config.js` Anda).

## 1.0.0
Rilis pertama: CBT PG/PGK/BS dengan stimulus, live monitoring, token, impor/migrasi, kartu peserta, dokumen resmi ber-QR, CRM & notifikasi WhatsApp, PWA.
