# TSD: Sistem Informasi Kursus (v1)

<!-- Sumber: prd.md v1 + diagram (DFD, ERD, Class Diagram). Item bertanda [ASUMSI] perlu dikonfirmasi. -->

## Stack & Versi
<!-- Jadi guardrail: pin versi, tidak ada dependency baru tanpa tanya. -->
| Lapisan | Pilihan | Versi |
|---------|---------|-------|
| Frontend | React + Vite, React Router | [pin saat init] |
| Backend | Node.js (LTS) + Express, REST API (JSON) | [pin saat init] |
| Database | MySQL/MariaDB (bawaan XAMPP), driver `mysql2` | [versi dari XAMPP; pin `mysql2` saat init] |
| Bahasa | JavaScript (bukan TypeScript) [ASUMSI] | - |
| Auth | Sesi via JWT di cookie httpOnly, hash `bcrypt` | [pin saat init] |
| Upload file | `multer` (bukti transfer, materi) | [pin saat init] |
| PDF | `pdfkit` (kartu peserta, sertifikat, laporan) [ASUMSI] | [pin saat init] |
| Test | Vitest/Jest + Supertest (API) | [pin saat init] |
| Lint | ESLint + Prettier | [pin saat init] |

- Semua versi dipin lewat `package.json` + lockfile. Isi kolom versi di atas setelah `npm init`.
- Tidak ada dependency baru di luar tabel ini tanpa tanya.
- Lokal: XAMPP hanya dipakai untuk modul MySQL (dan phpMyAdmin lewat Apache). API Node.js dan React dijalankan terpisah lewat npm; Apache tidak menyajikan aplikasi ini.

## Struktur Repo
```
/client        # React (UI saja)
/server        # Express API
  /routes      # endpoint, tipis
  /services    # aturan bisnis
  /repositories# satu-satunya tempat query SQL
  /middleware  # auth, role, validasi, upload
/db
  schema.sql   # sumber kebenaran skema
  seed.sql     # data awal (akun Admin, dll.)
.env.example
```

## Batas Arsitektur
<!-- Jadi aturan NEVER: siapa boleh memanggil siapa. -->
- Alur satu arah: UI (`/client`) → API (`routes`) → `services` → `repositories` → MySQL.
- UI tidak pernah mengakses database; UI hanya memanggil REST API.
- `routes` hanya parsing request dan memanggil `services`. Tidak ada SQL dan tidak ada aturan bisnis di `routes`.
- Hanya `repositories` yang boleh menjalankan SQL (parameterized query dengan placeholder `?` dari `mysql2`).
- Otorisasi per peran (Peserta, Admin, Instruktur, Pimpinan) dicek di middleware server, bukan hanya disembunyikan di UI.
- Data kepemilikan dicek di server: Peserta hanya melihat datanya sendiri; Instruktur hanya kelas yang ia ajar.

## Aturan Bisnis (wajib di server)
<!-- Berasal dari DFD dan acceptance criteria PRD. -->
- Pendaftaran baru: status `Menunggu`, `total_tagihan` diambil dari `biaya` program, `jumlah_pendaftar` kelas bertambah (dalam satu transaksi).
- Pendaftaran menjadi `Aktif` hanya setelah `status_pembayaran = Lunas`.
- Penolakan transfer wajib `alasan_penolakan`.
- `status_kelulusan` = `nilai_akhir >= nilai_minimal` program; dihitung server, bukan dikirim dari klien.
- Pengajuan sertifikat hanya jika lulus dan lunas; penolakan sertifikat wajib `alasan_penolakan`.
- Materi hanya bisa dibuka Peserta dengan pendaftaran `Aktif` di kelas tersebut.
- Kartu peserta hanya untuk pendaftaran `Aktif`.

## Data Model
<!-- Skema adalah sumber kebenaran. -->
- Sumber kebenaran: `db/schema.sql`, diturunkan dari ERD. Tidak ada field karangan.
- Tabel: `akun`, `peserta`, `instruktur`, `program_kursus`, `kelas`, `pendaftaran`, `pembayaran`, `nilai`, `sertifikat`, `pertemuan`, `materi`.
- Relasi: program 1–M kelas; instruktur 1–M kelas; peserta 1–M pendaftaran; kelas 1–M pendaftaran; pendaftaran 1–M pembayaran; pendaftaran 1–1 nilai; pendaftaran 1–1 sertifikat; kelas 1–M pertemuan; pertemuan 1–M materi; akun 1–1 peserta/instruktur.
- Semua tabel memakai engine InnoDB dan charset `utf8mb4`. Status memakai kolom `ENUM` MySQL: `status_pendaftaran` (Menunggu, Aktif), `status_pembayaran` (BelumLunas, Lunas), `status_verifikasi` (Menunggu, Diterima, Ditolak), `status_pengajuan` (Diajukan, Disetujui, Ditolak), `jenis_materi` (File, Tautan).
- Penamaan `snake_case`, PK `id_<tabel>`, FK dengan constraint, `NOT NULL` dan `UNIQUE` (mis. `email`, `nomor_sertifikat`) diatur di skema.
- Perubahan skema lewat file migrasi; migrasi termasuk "tanya dulu".
- Admin dan Pimpinan adalah `peran` pada tabel `akun` (tidak punya tabel profil sendiri di ERD). [ASUMSI]

## Keamanan & Privasi
- Secret (`DATABASE_URL`, `JWT_SECRET`, dll.) hanya di `.env`; `.env` masuk `.gitignore`, repo hanya berisi `.env.example`.
- Kata sandi disimpan sebagai hash `bcrypt`, tidak pernah plaintext dan tidak pernah dikirim balik di response.
- Semua query memakai parameter (anti SQL injection); input divalidasi di server.
- Cookie auth: `httpOnly`, `sameSite`; CORS dibatasi ke origin klien.
- Upload: whitelist tipe file (bukti transfer: jpg/png/pdf; materi: file atau tautan), batas ukuran, nama file diacak, disimpan di folder `uploads/` yang masuk `.gitignore`.
- Tidak ada data pribadi (email, no HP, alamat, kata sandi) di log.

## Quality Bar
- `npm run check` (lint + test, klien dan server) lulus sebelum bilang "selesai".
- Setiap acceptance criteria PRD punya minimal satu test; tanpa test, belum selesai.
- Aturan bisnis di atas wajib dites, termasuk batas nilai minimal kelulusan dan akses lintas peran.
- Setiap slice ditutup dengan bukti: test lulus, flow diklik, atau halaman terbuka di localhost.

## Menjalankan Lokal
- Prasyarat: XAMPP (modul MySQL), Node.js LTS.
- Langkah:
  1. Start modul **MySQL** di XAMPP Control Panel (modul Apache hanya perlu jika mau membuka phpMyAdmin).
  2. Buat database di phpMyAdmin, lalu impor `db/schema.sql` dan `db/seed.sql`.
  3. Salin `.env.example` ke `.env` dan isi koneksi (host `localhost`, port `3306`, user dan password MySQL XAMPP).
  4. `npm install`, lalu jalankan server dan klien.
