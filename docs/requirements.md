# Requirements Specification (MVP): Patroli Siskamling

## 1. Kebutuhan Fungsional (MVP)

### FR-01: Form Jurnal Patroli
Pengguna (warga/petugas ronda atau koordinator) dapat mencatat laporan patroli baru dengan atribut terstruktur:
- **Tanggal & Waktu Patroli** (default waktu saat ini, dapat disesuaikan).
- **Nama Petugas / Regu Ronda** (wajib diisi).
- **Area / Pos / Blok Patroli** (wajib diisi, misal: Pos Utama, Blok A–C, Gerbang Selatan).
- **Status Kondisi** (wajib dipilih):
  - `Aman`: Situasi kondusif, tidak ada temuan mencurigakan.
  - `Perlu Perhatian`: Ada hal yang perlu dipantau/ditindaklanjuti (misal: lampu jalan padam, pagar tidak terkunci).
  - `Insiden`: Terjadi gangguan keamanan/kejadian darurat yang memerlukan penanganan segera.
- **Catatan / Temuan Lapangan** (opsional untuk status `Aman`, wajib/disarankan diisi detail untuk `Perlu Perhatian` atau `Insiden`).

### FR-02: Daftar Jurnal Patroli
- Menampilkan seluruh jurnal patroli yang telah dicatat dalam format daftar/kartu atau tabel yang mudah dibaca.
- Diurutkan berdasarkan waktu patroli **terbaru ke terlama**.
- Setiap item menampilkan minimal: waktu patroli, nama petugas/regu, area patroli, badge status kondisi yang jelas secara visual, dan catatan lapangan.
- Menampilkan *empty state* yang informatif apabila belum ada jurnal atau hasil filter kosong.

### FR-03: Filter Status Kondisi
- Pengguna dapat menyaring daftar jurnal berdasarkan status kondisi: `Semua`, `Aman`, `Perlu Perhatian`, dan `Insiden`.
- Perubahan filter langsung memperbarui daftar jurnal yang tampil tanpa memuat ulang seluruh halaman.
- Indikator filter yang sedang aktif terlihat jelas oleh pengguna.

### FR-04: Ringkasan Kondisi
- Menampilkan panel ringkasan di bagian atas halaman berdasarkan data jurnal yang tersimpan:
  - Total jurnal patroli tercatat.
  - Jumlah masing-masing status (`Aman`, `Perlu Perhatian`, `Insiden`).
  - Status kondisi lingkungan terkini (diambil dari jurnal terbaru beserta waktu pembaruan terakhir).

## 2. Kebutuhan Non-Fungsional
- **NFR-01 (Responsif & Mobile-Friendly)**: Tampilan nyaman digunakan di layar ponsel (saat petugas ronda di lapangan) maupun layar desktop (untuk pengurus RT/RW).
- **NFR-02 (Persistensi Data)**: Data jurnal yang disimpan tidak hilang ketika halaman dimuat ulang.
- **NFR-03 (Validasi & Umpan Balik)**: Form memberikan pesan kesalahan yang jelas bila field wajib belum diisi, serta konfirmasi visual saat jurnal berhasil ditambahkan.
- **NFR-04 (Kejelasan Status Visual)**: Status `Aman`, `Perlu Perhatian`, dan `Insiden` dibedakan dengan warna dan label teks yang kontras agar mudah dipindai sekilas.

## 3. Acceptance Criteria (Kriteria Penerimaan)

### AC-01: Form Jurnal Patroli
1. **Validasi input wajib**: Jika pengguna mencoba mengirim form dengan `Nama Petugas`, `Area/Pos`, atau `Status Kondisi` kosong, sistem menolak penyimpanan dan menampilkan pesan validasi pada field terkait.
2. **Penyimpanan berhasil**: Jika seluruh field wajib terisi valid dan pengguna menekan tombol simpan, jurnal baru langsung muncul di urutan teratas **Daftar Jurnal**, form kembali ke kondisi awal (reset), dan pesan sukses ditampilkan.

### AC-02: Daftar Jurnal Patroli
1. **Urutan kronologis**: Jurnal terbaru selalu tampil di posisi paling atas.
2. **Kelengkapan informasi**: Setiap baris/kartu jurnal menampilkan waktu patroli, petugas/regu, area, badge status kondisi, dan catatan.
3. **Persistensi**: Setelah halaman di-refresh, jurnal yang sudah disimpan tetap muncul di daftar.

### AC-03: Filter Status Kondisi
1. **Filter akurat**: Memilih status tertentu (misal `Perlu Perhatian`) hanya menampilkan jurnal dengan status tersebut.
2. **Reset filter**: Memilih `Semua` menampilkan kembali seluruh jurnal yang tersimpan.
3. **Empty state terfilter**: Jika tidak ada jurnal dengan status yang dipilih, sistem menampilkan pesan bahwa tidak ada catatan untuk status tersebut.

### AC-04: Ringkasan Kondisi
1. **Sinkronisasi otomatis**: Ketika jurnal baru ditambahkan, angka total patroli, hitungan per status, dan kondisi terkini pada **Ringkasan Kondisi** langsung terbarui sesuai data terbaru.
2. **Konsistensi saat filter aktif**: Ringkasan Kondisi tetap merepresentasikan keseluruhan data jurnal (bukan hanya daftar yang sedang difilter), atau secara eksplisit memberi label bahwa metrik dihitung dari seluruh jurnal.
