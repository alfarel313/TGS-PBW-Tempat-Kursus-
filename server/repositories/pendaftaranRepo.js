const { pool } = require("../db");

async function findByPesertaAndKelas(idPeserta, idKelas, db = pool) {
  const [rows] = await db.execute(
    `SELECT id_pendaftaran FROM pendaftaran WHERE id_peserta = ? AND id_kelas = ? LIMIT 1`,
    [idPeserta, idKelas]
  );
  return rows[0] || null;
}

async function create(data, db = pool) {
  const { id_peserta, id_kelas, total_tagihan } = data;
  const [result] = await db.execute(
    `INSERT INTO pendaftaran (id_peserta, id_kelas, status_pendaftaran, total_tagihan, status_pembayaran)
     VALUES (?, ?, 'Menunggu', ?, 'BelumLunas')`,
    [id_peserta, id_kelas, total_tagihan]
  );
  return result.insertId;
}

async function findById(id, db = pool) {
  const [rows] = await db.execute(
    `SELECT d.id_pendaftaran, d.id_peserta, d.id_kelas, d.tanggal_daftar, d.status_pendaftaran,
            d.total_tagihan, d.status_pembayaran,
            k.nama_kelas, k.jadwal, p.nama_program
     FROM pendaftaran d
     JOIN kelas k ON k.id_kelas = d.id_kelas
     JOIN program_kursus p ON p.id_program = k.id_program
     WHERE d.id_pendaftaran = ? LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

async function findByIdWithDetail(id, db = pool) {
  const [rows] = await db.execute(
    `SELECT d.id_pendaftaran, d.id_peserta, d.id_kelas, d.tanggal_daftar, d.status_pendaftaran,
            d.total_tagihan, d.status_pembayaran,
            k.nama_kelas, k.jadwal, k.id_instruktur,
            p.id_program, p.nama_program, p.deskripsi AS deskripsi_program, p.nilai_minimal,
            ps.nama_lengkap, ps.no_hp, ps.alamat, a.email
     FROM pendaftaran d
     JOIN kelas k ON k.id_kelas = d.id_kelas
     JOIN program_kursus p ON p.id_program = k.id_program
     JOIN peserta ps ON ps.id_peserta = d.id_peserta
     JOIN akun a ON a.id_akun = ps.id_akun
     WHERE d.id_pendaftaran = ? LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

async function listByPeserta(idPeserta, db = pool) {
  const [rows] = await db.execute(
    `SELECT d.id_pendaftaran, d.id_peserta, d.id_kelas, d.tanggal_daftar, d.status_pendaftaran,
            d.total_tagihan, d.status_pembayaran,
            k.nama_kelas, k.jadwal, p.nama_program
     FROM pendaftaran d
     JOIN kelas k ON k.id_kelas = d.id_kelas
     JOIN program_kursus p ON p.id_program = k.id_program
     WHERE d.id_peserta = ?
     ORDER BY d.id_pendaftaran DESC`,
    [idPeserta]
  );
  return rows;
}

async function listAll(db = pool) {
  const [rows] = await db.execute(
    `SELECT d.id_pendaftaran, d.id_peserta, d.id_kelas, d.tanggal_daftar, d.status_pendaftaran,
            d.total_tagihan, d.status_pembayaran,
            k.nama_kelas, p.nama_program, ps.nama_lengkap AS nama_peserta, a.email
     FROM pendaftaran d
     JOIN kelas k ON k.id_kelas = d.id_kelas
     JOIN program_kursus p ON p.id_program = k.id_program
     JOIN peserta ps ON ps.id_peserta = d.id_peserta
     JOIN akun a ON a.id_akun = ps.id_akun
     ORDER BY d.id_pendaftaran DESC`
  );
  return rows;
}

async function listByKelas(idKelas, db = pool) {
  const [rows] = await db.execute(
    `SELECT d.id_pendaftaran, d.id_peserta, d.id_kelas, d.tanggal_daftar, d.status_pendaftaran,
            d.total_tagihan, d.status_pembayaran,
            ps.nama_lengkap AS nama_peserta, a.email, ps.no_hp
     FROM pendaftaran d
     JOIN peserta ps ON ps.id_peserta = d.id_peserta
     JOIN akun a ON a.id_akun = ps.id_akun
     WHERE d.id_kelas = ?
     ORDER BY ps.nama_lengkap ASC`,
    [idKelas]
  );
  return rows;
}

async function listByKelasWithNilai(idKelas, db = pool) {
  const [rows] = await db.execute(
    `SELECT d.id_pendaftaran, d.id_peserta, d.id_kelas, d.tanggal_daftar, d.status_pendaftaran,
            d.total_tagihan, d.status_pembayaran,
            ps.nama_lengkap AS nama_peserta, a.email, ps.no_hp,
            n.id_nilai, n.nilai_akhir, n.status_kelulusan,
            p.nilai_minimal, p.nama_program
     FROM pendaftaran d
     JOIN peserta ps ON ps.id_peserta = d.id_peserta
     JOIN akun a ON a.id_akun = ps.id_akun
     JOIN kelas k ON k.id_kelas = d.id_kelas
     JOIN program_kursus p ON p.id_program = k.id_program
     LEFT JOIN nilai n ON n.id_pendaftaran = d.id_pendaftaran
     WHERE d.id_kelas = ?
     ORDER BY ps.nama_lengkap ASC`,
    [idKelas]
  );
  return rows;
}

async function findActiveByPesertaAndKelas(idPeserta, idKelas, db = pool) {
  const [rows] = await db.execute(
    `SELECT id_pendaftaran, status_pendaftaran FROM pendaftaran
     WHERE id_peserta = ? AND id_kelas = ? AND status_pendaftaran = 'Aktif'
     LIMIT 1`,
    [idPeserta, idKelas]
  );
  return rows[0] || null;
}

async function updateStatusPembayaran(id, statusPembayaran, db = pool) {
  await db.execute(
    `UPDATE pendaftaran SET status_pembayaran = ? WHERE id_pendaftaran = ?`,
    [statusPembayaran, id]
  );
}

async function updateStatusPendaftaran(id, statusPendaftaran, db = pool) {
  await db.execute(
    `UPDATE pendaftaran SET status_pendaftaran = ? WHERE id_pendaftaran = ?`,
    [statusPendaftaran, id]
  );
}

module.exports = {
  findByPesertaAndKelas,
  create,
  findById,
  findByIdWithDetail,
  listByPeserta,
  listAll,
  listByKelas,
  listByKelasWithNilai,
  findActiveByPesertaAndKelas,
  updateStatusPembayaran,
  updateStatusPendaftaran,
};
