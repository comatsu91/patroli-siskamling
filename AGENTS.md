# AGENTS.md — Panduan & Aturan Proyek Patroli Siskamling

Dokumen ini berisi aturan kerja bagi agent dan kontributor pada repositori **Patroli Siskamling** agar struktur kode, keamanan, dan kualitas perubahan tetap terjaga.

## 1. Struktur Proyek & Komponen
- Pertahankan pemisahan tanggung jawab antar direktori:
  - `src/types/` — Definisi tipe TypeScript (`PatrolEntry`, `PatrolStatus`, `ValidationErrors`, dll.).
  - `src/utils/` — Fungsi murni untuk validasi, sanitasi, filter/pengurutan, kalkulasi ringkasan, dan ringkasan asisten lokal.
  - `src/services/` — Abstraksi persistensi data (`patrolStorage.ts`).
  - `src/components/` — Komponen UI modular (`ConditionSummary`, `PatrolForm`, `StatusFilter`, `PatrolList`, `PatrolAssistant`).
  - `docs/` — Dokumentasi kebutuhan (`project-brief.md`, `requirements.md`).
- Hindari menaruh logika bisnis berat atau manipulasi storage langsung di dalam file komponen UI; gunakan helper di `src/utils/` dan service di `src/services/`.

## 2. Validasi Form & Penanganan State
- Setiap perubahan pada form input (`PatrolForm`) wajib melewati `validatePatrolInput()` dan sanitasi teks (`sanitizePlainText()`):
  - Field wajib tidak boleh kosong/whitespace saja.
  - Panjang minimal dan maksimal tiap input harus ditegakkan (`officerName` 3–80 karakter, `area` 3–100 karakter, `notes` wajib min. 10 karakter untuk `perlu_perhatian` dan `insiden`, maks. 500 karakter).
  - Validasi waktu patroli agar berformat valid dan tidak melampaui batas wajar ke depan.
- Tangani secara eksplisit seluruh kondisi UI: **loading state**, **empty state** (kosong total & kosong hasil filter), dan **error state** (gagal baca/tulis storage) tanpa menghilangkan input pengguna saat gagal simpan.
- Aksi penting atau destruktif (seperti mengosongkan seluruh daftar jurnal) wajib melalui konfirmasi eksplisit pengguna terlebih dahulu.

## 3. Keamanan & Kerahasiaan (Secrets / API Key)
- **Dilarang keras** menyimpan API key, token, password, kredensial, atau file `.env` berisi secret di dalam kode frontend maupun melakukan commit ke repositori Git.
- Selalu perlakukan data dari form pengguna dan `localStorage` sebagai input tidak tepercaya: validasi tipe/skema sebelum dipakai (`isValidPatrolEntry`) dan jangan pernah merender HTML mentah (`dangerouslySetInnerHTML`).
- Jika fitur asisten/AI nantinya dihubungkan ke layanan eksternal, panggilan wajib melalui backend/server terpisah—bukan langsung dengan secret di browser.

## 4. Pengujian & Ringkasan Perubahan
- Setiap perubahan kode harus diverifikasi dengan menjalankan `npm test` dan `npm run build` hingga lulus tanpa error.
- Setiap ringkasan akhir atau laporan perubahan ke pengguna wajib menyertakan:
  - Daftar file yang dibuat atau diubah.
  - Ringkasan perilaku yang ditambahkan/diperbaiki.
  - Hasil aktual pengujian (`npm test`, `npm run build`) dan batasan/catatan jika ada cek yang belum berjalan.
