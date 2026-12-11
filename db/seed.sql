-- Seed akun awal (kata sandi semua: password123)
USE kursus_db;

INSERT INTO akun (email, kata_sandi, peran) VALUES
('admin@kursus.local', '$2b$10$0lpztkCVYkP3tIaXwnH0ee7taAAHm7lb4TxkNityzVe/R4XGMXcHW', 'Admin'),
('pimpinan@kursus.local', '$2b$10$0lpztkCVYkP3tIaXwnH0ee7taAAHm7lb4TxkNityzVe/R4XGMXcHW', 'Pimpinan'),
('instruktur@kursus.local', '$2b$10$0lpztkCVYkP3tIaXwnH0ee7taAAHm7lb4TxkNityzVe/R4XGMXcHW', 'Instruktur'),
('peserta@kursus.local', '$2b$10$0lpztkCVYkP3tIaXwnH0ee7taAAHm7lb4TxkNityzVe/R4XGMXcHW', 'Peserta');

INSERT INTO instruktur (id_akun, nama_lengkap, no_hp)
SELECT id_akun, 'Instruktur Demo', '081200000001' FROM akun WHERE email='instruktur@kursus.local';

INSERT INTO peserta (id_akun, nama_lengkap, no_hp, alamat)
SELECT id_akun, 'Peserta Demo', '081200000002', 'Alamat demo' FROM akun WHERE email='peserta@kursus.local';
