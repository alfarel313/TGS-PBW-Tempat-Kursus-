-- Sumber kebenaran skema (TSD/ERD)
CREATE DATABASE IF NOT EXISTS kursus_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE kursus_db;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS materi;
DROP TABLE IF EXISTS pertemuan;
DROP TABLE IF EXISTS sertifikat;
DROP TABLE IF EXISTS nilai;
DROP TABLE IF EXISTS pembayaran;
DROP TABLE IF EXISTS pendaftaran;
DROP TABLE IF EXISTS kelas;
DROP TABLE IF EXISTS program_kursus;
DROP TABLE IF EXISTS instruktur;
DROP TABLE IF EXISTS peserta;
DROP TABLE IF EXISTS akun;
SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE akun (
  id_akun INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(190) NOT NULL UNIQUE,
  kata_sandi VARCHAR(255) NOT NULL,
  peran ENUM('Peserta','Admin','Instruktur','Pimpinan') NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE peserta (
  id_peserta INT AUTO_INCREMENT PRIMARY KEY,
  id_akun INT NOT NULL UNIQUE,
  nama_lengkap VARCHAR(150) NOT NULL,
  no_hp VARCHAR(30) NULL,
  alamat TEXT NULL,
  CONSTRAINT fk_peserta_akun FOREIGN KEY (id_akun) REFERENCES akun(id_akun)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE instruktur (
  id_instruktur INT AUTO_INCREMENT PRIMARY KEY,
  id_akun INT NOT NULL UNIQUE,
  nama_lengkap VARCHAR(150) NOT NULL,
  no_hp VARCHAR(30) NULL,
  CONSTRAINT fk_instruktur_akun FOREIGN KEY (id_akun) REFERENCES akun(id_akun)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE program_kursus (
  id_program INT AUTO_INCREMENT PRIMARY KEY,
  nama_program VARCHAR(150) NOT NULL,
  deskripsi TEXT NULL,
  biaya DECIMAL(12,2) NOT NULL DEFAULT 0,
  kuota INT NOT NULL DEFAULT 0,
  nilai_minimal DECIMAL(5,2) NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE kelas (
  id_kelas INT AUTO_INCREMENT PRIMARY KEY,
  id_program INT NOT NULL,
  id_instruktur INT NOT NULL,
  nama_kelas VARCHAR(150) NOT NULL,
  jadwal VARCHAR(255) NULL,
  CONSTRAINT fk_kelas_program FOREIGN KEY (id_program) REFERENCES program_kursus(id_program)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_kelas_instruktur FOREIGN KEY (id_instruktur) REFERENCES instruktur(id_instruktur)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE pendaftaran (
  id_pendaftaran INT AUTO_INCREMENT PRIMARY KEY,
  id_peserta INT NOT NULL,
  id_kelas INT NOT NULL,
  tanggal_daftar DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  status_pendaftaran ENUM('Menunggu','Aktif') NOT NULL DEFAULT 'Menunggu',
  total_tagihan DECIMAL(12,2) NOT NULL DEFAULT 0,
  status_pembayaran ENUM('BelumLunas','Lunas') NOT NULL DEFAULT 'BelumLunas',
  CONSTRAINT fk_pendaftaran_peserta FOREIGN KEY (id_peserta) REFERENCES peserta(id_peserta)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_pendaftaran_kelas FOREIGN KEY (id_kelas) REFERENCES kelas(id_kelas)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE pembayaran (
  id_pembayaran INT AUTO_INCREMENT PRIMARY KEY,
  id_pendaftaran INT NOT NULL,
  jumlah DECIMAL(12,2) NOT NULL,
  metode ENUM('Transfer','Tunai') NOT NULL,
  bukti_transfer VARCHAR(255) NULL,
  status_verifikasi ENUM('Menunggu','Diterima','Ditolak') NOT NULL DEFAULT 'Menunggu',
  alasan_penolakan TEXT NULL,
  tanggal_bayar DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_pembayaran_pendaftaran FOREIGN KEY (id_pendaftaran) REFERENCES pendaftaran(id_pendaftaran)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE nilai (
  id_nilai INT AUTO_INCREMENT PRIMARY KEY,
  id_pendaftaran INT NOT NULL UNIQUE,
  nilai_akhir DECIMAL(5,2) NOT NULL,
  status_kelulusan ENUM('Lulus','TidakLulus') NOT NULL,
  CONSTRAINT fk_nilai_pendaftaran FOREIGN KEY (id_pendaftaran) REFERENCES pendaftaran(id_pendaftaran)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE sertifikat (
  id_sertifikat INT AUTO_INCREMENT PRIMARY KEY,
  id_pendaftaran INT NOT NULL UNIQUE,
  nomor_sertifikat VARCHAR(100) NULL UNIQUE,
  status_pengajuan ENUM('Diajukan','Disetujui','Ditolak') NOT NULL DEFAULT 'Diajukan',
  alasan_penolakan TEXT NULL,
  tanggal_pengajuan DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  tanggal_disetujui DATETIME NULL,
  CONSTRAINT fk_sertifikat_pendaftaran FOREIGN KEY (id_pendaftaran) REFERENCES pendaftaran(id_pendaftaran)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE pertemuan (
  id_pertemuan INT AUTO_INCREMENT PRIMARY KEY,
  id_kelas INT NOT NULL,
  judul_pertemuan VARCHAR(150) NOT NULL,
  tanggal_pertemuan DATE NULL,
  CONSTRAINT fk_pertemuan_kelas FOREIGN KEY (id_kelas) REFERENCES kelas(id_kelas)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE materi (
  id_materi INT AUTO_INCREMENT PRIMARY KEY,
  id_pertemuan INT NOT NULL,
  judul_materi VARCHAR(150) NOT NULL,
  jenis_materi ENUM('File','Tautan') NOT NULL,
  file_path VARCHAR(255) NULL,
  tautan VARCHAR(500) NULL,
  CONSTRAINT fk_materi_pertemuan FOREIGN KEY (id_pertemuan) REFERENCES pertemuan(id_pertemuan)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
