# PRD: Sistem Informasi Kursus (v1)

## Tujuan
Peserta bisa mendaftar kelas kursus, membayar, belajar lewat materi kelas, dan mendapat sertifikat, sementara Admin, Instruktur, dan Pimpinan mengelola seluruh prosesnya dalam satu web.

## Peran
| Peran | Fungsi singkat |
|-------|----------------|
| Peserta | Registrasi, daftar kelas, bayar, lihat materi dan nilai, minta sertifikat |
| Admin | Kelola data master, verifikasi pembayaran, daftarkan peserta manual |
| Instruktur | Lihat jadwal dan peserta, input nilai, kelola materi |
| Pimpinan | Setujui sertifikat, lihat laporan dan dashboard |

## User Stories
<!-- Jadi aturan: "Bangun ini dulu. Tidak ada yang rilis sebelum ini jalan." -->
| ID | Prioritas | Cerita |
|----|-----------|--------|
| US-1 | P0 | Sebagai pengguna (semua peran), saya bisa login, logout, dan ganti kata sandi agar akses sesuai peran. |
| US-2 | P0 | Sebagai Admin, saya bisa mengelola program kursus, instruktur (beserta akunnya), kelas, jadwal, dan data peserta agar data master selalu siap. |
| US-3 | P0 | Sebagai Peserta, saya bisa registrasi, melihat kelas tersedia, dan mendaftar kelas agar saya terdaftar di kursus. |
| US-4 | P0 | Sebagai Peserta, saya bisa mengirim bukti transfer dan melihat status pembayaran agar pendaftaran saya aktif. |
| US-5 | P0 | Sebagai Admin, saya bisa memverifikasi atau menolak transfer (dengan alasan) dan mencatat pembayaran tunai agar status pembayaran akurat. |
| US-6 | P1 | Sebagai Admin, saya bisa mendaftarkan peserta secara manual agar peserta yang datang langsung tetap terlayani. |
| US-7 | P1 | Sebagai Peserta, saya bisa mencetak kartu peserta setelah pendaftaran aktif agar punya bukti keanggotaan. |
| US-8 | P1 | Sebagai Instruktur, saya bisa melihat jadwal mengajar dan daftar peserta kelas agar siap mengajar. |
| US-9 | P1 | Sebagai Instruktur, saya bisa mengelola pertemuan dan materi kelas, dan Peserta aktif bisa membukanya agar belajar berjalan. |
| US-10 | P1 | Sebagai Instruktur, saya bisa menginput nilai akhir dan sistem menentukan kelulusan agar hasil belajar tercatat. |
| US-11 | P1 | Sebagai Peserta, saya bisa melihat hasil nilai agar tahu status kelulusan saya. |
| US-12 | P2 | Sebagai Peserta yang lulus dan lunas, saya bisa mengajukan sertifikat, dan Pimpinan bisa menyetujui atau menolak (dengan alasan) agar sertifikat resmi terbit. |
| US-13 | P2 | Sebagai Peserta, saya bisa mengunduh sertifikat yang sudah disetujui agar bisa dipakai di luar sistem. |
| US-14 | P2 | Sebagai Pimpinan, saya bisa melihat dashboard dan laporan (peserta, kelas dan jadwal, pembayaran, nilai dan kelulusan, sertifikat) serta mencetak atau mengunduhnya sebagai PDF. |
| US-15 | P2 | Sebagai Admin, saya bisa mereset kata sandi pengguna agar akun yang terkunci bisa dipulihkan. |

## Acceptance Criteria
<!-- Jadi aturan: "Selesai = ada test yang membuktikan. Tanpa test, belum selesai." -->
- US-1
  - [ ] Login dengan akun valid masuk ke dashboard sesuai peran; akun salah ditolak dengan pesan jelas.
  - [ ] Peran tidak bisa membuka halaman peran lain.
  - [ ] Kata sandi lama wajib benar saat ganti kata sandi.
- US-2
  - [ ] CRUD program, instruktur, kelas, dan peserta tersimpan dan tampil di daftar setelah refresh.
  - [ ] Menambah instruktur otomatis membuat akunnya.
  - [ ] Kelas wajib terhubung ke satu program dan satu instruktur.
- US-3
  - [ ] Registrasi peserta membuat data peserta dan akun, lalu menampilkan konfirmasi.
  - [ ] Daftar kelas menampilkan jadwal, kuota, dan jumlah pendaftar.
  - [ ] Mendaftar kelas membuat pendaftaran berstatus Menunggu, total tagihan terisi, dan jumlah pendaftar kelas bertambah.
  - [ ] Peserta melihat daftar "pendaftaran saya".
- US-4
  - [ ] Unggah bukti transfer membuat pembayaran berstatus verifikasi Menunggu.
  - [ ] Bukti yang ditolak bisa diunggah ulang.
  - [ ] Peserta melihat status dan riwayat pembayaran miliknya saja.
- US-5
  - [ ] Admin melihat daftar transfer menunggu verifikasi.
  - [ ] Verifikasi diterima memperbarui status pembayaran dan mengaktifkan pendaftaran bila lunas.
  - [ ] Penolakan wajib mengisi alasan penolakan, dan alasan terlihat oleh peserta.
  - [ ] Pembayaran tunai tercatat dan ikut memperbarui status pembayaran.
- US-6
  - [ ] Admin bisa membuat pendaftaran untuk peserta tanpa melalui form peserta, dan muncul di daftar pendaftaran masuk.
- US-7
  - [ ] Kartu hanya bisa dicetak jika pendaftaran Aktif; selain itu tampil info status pendaftaran.
  - [ ] Kartu memuat data peserta, kelas, dan program.
- US-8
  - [ ] Instruktur hanya melihat jadwal dan peserta kelas yang ia ajar.
- US-9
  - [ ] Instruktur bisa tambah, ubah, hapus pertemuan dan materi (file atau tautan).
  - [ ] Peserta dengan pendaftaran Aktif di kelas tersebut bisa membuka materi; peserta lain ditolak.
- US-10
  - [ ] Nilai akhir tersimpan per pendaftaran.
  - [ ] Status kelulusan dihitung otomatis dengan membandingkan nilai akhir dan nilai minimal program.
- US-11
  - [ ] Peserta melihat nilai dan status kelulusannya sendiri.
- US-12
  - [ ] Pengajuan hanya bisa dibuat jika peserta lulus dan pembayaran lunas.
  - [ ] Pimpinan melihat daftar pengajuan, lalu menyetujui atau menolak; penolakan wajib beralasan.
  - [ ] Admin bisa membuat pengajuan manual dan melihat status persetujuan.
- US-13
  - [ ] Sertifikat hanya bisa diunduh setelah status Disetujui, dan memuat nomor sertifikat, data peserta, dan program.
- US-14
  - [ ] Dashboard menampilkan ringkasan berdasarkan data peserta, pendaftaran, pembayaran, dan nilai.
  - [ ] Setiap laporan bisa difilter periode dan diunduh atau dicetak sebagai PDF.
- US-15
  - [ ] Admin bisa mengatur ulang kata sandi akun; pengguna bisa login dengan kata sandi baru.

## Non-Goals
<!-- Jadi aturan NEVER: "Jangan tambah kode/paket/env var untuk ini." -->
<!-- Usulan dari diagram; hapus atau ubah jika tidak sesuai. -->
- Tidak ada payment gateway atau pembayaran online di v1 (pembayaran lewat transfer manual dan tunai).
- Tidak ada kelas live (video conference), kuis online, atau forum diskusi di v1.
- Tidak ada aplikasi mobile native di v1.
- Tidak ada peran selain Peserta, Admin, Instruktur, dan Pimpinan.
- Tidak ada notifikasi email atau WhatsApp di v1.

## Open Questions
<!-- Jadi aturan ASK FIRST: "Tanya dulu, jangan menebak." -->
- [ ] Tech stack apa yang dipakai (bahasa, framework, database)? Ini wajib masuk TSD.
- [ ] Apa yang terjadi jika kuota kelas penuh: pendaftaran ditutup atau ada waitlist?
- [ ] Apakah peserta boleh mendaftar lebih dari satu kelas, dan apakah satu pendaftaran boleh dibatalkan?
- [ ] Apakah pendaftaran otomatis Aktif setelah lunas, atau perlu persetujuan Admin?
- [ ] Format dan batas ukuran bukti transfer (jpg, png, pdf; maksimal berapa MB)?
- [ ] Format kartu peserta dan sertifikat: PDF dengan template khusus atau cukup halaman cetak?
- [ ] Apakah peserta bisa pembayaran cicilan, atau harus lunas sekaligus?
- [ ] Apakah Pimpinan dan Admin dibuat manual, atau ada registrasi untuk peran tersebut?
- [ ] Siapa yang mengisi kuota dan nilai minimal per program, dan boleh diubah setelah kelas berjalan?

## Slice Plan
<!-- Satu slice = hal terkecil yang bisa disentuh pengguna. -->
| Slice | Isi | Bukti selesai |
|-------|-----|---------------|
| 1 | US-1 (login, logout, peran, ganti sandi) | Test login per peran lulus; akses lintas peran ditolak |
| 2 | US-2 (data master) | Admin bisa CRUD program, instruktur, kelas, peserta; test lulus |
| 3 | US-3 (registrasi dan daftar kelas) | Peserta daftar kelas dari awal sampai muncul di "pendaftaran saya"; test lulus |
| 4 | US-4, US-5 (pembayaran) | Alur kirim bukti, verifikasi, tolak, dan tunai diklik sampai status berubah |
| 5 | US-6, US-7 (daftar manual, kartu peserta) | Kartu tampil untuk pendaftaran Aktif dan ditolak untuk yang belum |
| 6 | US-8, US-9 (jadwal, peserta kelas, materi) | Instruktur unggah materi, peserta aktif bisa membuka |
| 7 | US-10, US-11 (nilai dan kelulusan) | Nilai diinput, kelulusan terhitung benar; test batas nilai minimal lulus |
| 8 | US-12, US-13 (sertifikat) | Alur ajukan, setuju, tolak, unduh diklik; PDF terbuka |
| 9 | US-14, US-15 (laporan, dashboard, reset sandi) | Lima laporan terunduh sebagai PDF; dashboard tampil |

## Referensi Diagram
<!-- Sumber: DFD_klmpk1_revisi_drawio.xml (Diagram Konteks, DFD Level 0 dan 1, Use Case, ERD, Class Diagram) -->
- **Entitas data (ERD):** Akun, Peserta, Instruktur, Program Kursus, Kelas, Pendaftaran, Pembayaran, Nilai, Sertifikat, Pertemuan, Materi.
- **Relasi utama:** Program 1–M Kelas; Instruktur 1–M Kelas; Peserta 1–M Pendaftaran; Kelas 1–M Pendaftaran; Pendaftaran 1–M Pembayaran; Pendaftaran 1–1 Nilai; Pendaftaran 1–1 Sertifikat; Kelas 1–M Pertemuan; Pertemuan 1–M Materi.
- **Status (enum):** StatusPendaftaran (Menunggu, Aktif); StatusPembayaran (BelumLunas, Lunas); StatusVerifikasi (Menunggu, Diterima, Ditolak); StatusPengajuan sertifikat (Diajukan, Disetujui, Ditolak); JenisMateri (File, Tautan).
- **Proses (DFD):** 1.0 Kelola Data Master, 2.0 Pendaftaran Peserta, 3.0 Pembayaran, 4.0 Kartu Peserta, 5.0 Pengolahan Nilai, 6.0 Penerbitan Sertifikat, 7.0 Laporan dan Dashboard, 8.0 Akun dan Autentikasi, 9.0 Materi Kelas.
