# Goal
Peserta bisa mendaftar kelas, membayar, belajar lewat materi, dan mendapat sertifikat; Admin, Instruktur, dan Pimpinan mengelola prosesnya. Mulai dari Slice 1 (login dan peran). Nothing else ships before it works.

## Always
- Baca `prd.md` dan `tsd.md` sebelum menulis kode.
- Kerjakan hanya slice yang disebut di tugas (lihat Slice Plan di `prd.md`).
- Tulis minimal satu test per acceptance criteria. Tanpa test, belum selesai.
- Jalankan `npm run check` (lint dan test) sebelum bilang "selesai".
- Sertakan bukti selesai sesuai Slice Plan: test lulus, flow diklik, atau halaman terbuka di localhost.
- Taruh semua SQL di `server/repositories`, dan aturan bisnis di `server/services`.

## Never
- Menambah payment gateway, kelas live, kuis online, forum, aplikasi mobile native, notifikasi email/WhatsApp, atau peran selain Peserta, Admin, Instruktur, Pimpinan. (PRD non-goal)
- Memanggil database dari komponen UI, atau menulis SQL di `routes`. (TSD boundary)
- Menambah tabel atau field yang tidak ada di `db/schema.sql`.
- Memercayai nilai dari klien untuk status kelulusan, status pembayaran, atau hak akses; semuanya dihitung dan dicek di server.
- Menyimpan secret di repo, kata sandi dalam plaintext, atau data pribadi di log.
- Menambah dependency di luar yang tercantum di `tsd.md`.

## Ask first
- Apa pun yang tercantum di "Open Questions" pada `prd.md` (kuota penuh, pembatalan pendaftaran, aktivasi pendaftaran, format bukti transfer, format kartu dan sertifikat, cicilan, dan seterusnya).
- Dependency baru, perubahan skema atau migrasi, dan perubahan auth.
- Mengubah aturan bisnis di `tsd.md`.
