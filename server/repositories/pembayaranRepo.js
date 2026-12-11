const { pool } = require("../db");

async function create(data, db = pool) {
  const { id_pendaftaran, jumlah, metode, bukti_transfer, status_verifikasi } = data;
  const [result] = await db.execute(
    `INSERT INTO pembayaran (id_pendaftaran, jumlah, metode, bukti_transfer, status_verifikasi)
     VALUES (?, ?, ?, ?, ?)`,
    [id_pendaftaran, jumlah, metode, bukti_transfer || null, status_verifikasi]
  );
  return result.insertId;
}

async function findById(id, db = pool) {
  const [rows] = await db.execute(
    `SELECT b.id_pembayaran, b.id_pendaftaran, b.jumlah, b.metode, b.bukti_transfer,
            b.status_verifikasi, b.alasan_penolakan, b.tanggal_bayar,
            d.id_peserta, d.total_tagihan, d.status_pembayaran, d.status_pendaftaran,
            k.nama_kelas, pr.nama_program, ps.nama_lengkap AS nama_peserta
     FROM pembayaran b
     JOIN pendaftaran d ON d.id_pendaftaran = b.id_pendaftaran
     JOIN peserta ps ON ps.id_peserta = d.id_peserta
     JOIN kelas k ON k.id_kelas = d.id_kelas
     JOIN program_kursus pr ON pr.id_program = k.id_program
     WHERE b.id_pembayaran = ? LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

async function listByPeserta(idPeserta, db = pool) {
  const [rows] = await db.execute(
    `SELECT b.id_pembayaran, b.id_pendaftaran, b.jumlah, b.metode, b.bukti_transfer,
            b.status_verifikasi, b.alasan_penolakan, b.tanggal_bayar,
            d.total_tagihan, d.status_pembayaran, d.status_pendaftaran,
            k.nama_kelas, pr.nama_program
     FROM pembayaran b
     JOIN pendaftaran d ON d.id_pendaftaran = b.id_pendaftaran
     JOIN kelas k ON k.id_kelas = d.id_kelas
     JOIN program_kursus pr ON pr.id_program = k.id_program
     WHERE d.id_peserta = ?
     ORDER BY b.id_pembayaran DESC`,
    [idPeserta]
  );
  return rows;
}

async function listPendingTransfer(db = pool) {
  const [rows] = await db.execute(
    `SELECT b.id_pembayaran, b.id_pendaftaran, b.jumlah, b.metode, b.bukti_transfer,
            b.status_verifikasi, b.alasan_penolakan, b.tanggal_bayar,
            d.total_tagihan, d.status_pembayaran, d.status_pendaftaran,
            k.nama_kelas, pr.nama_program, ps.nama_lengkap AS nama_peserta, a.email
     FROM pembayaran b
     JOIN pendaftaran d ON d.id_pendaftaran = b.id_pendaftaran
     JOIN peserta ps ON ps.id_peserta = d.id_peserta
     JOIN akun a ON a.id_akun = ps.id_akun
     JOIN kelas k ON k.id_kelas = d.id_kelas
     JOIN program_kursus pr ON pr.id_program = k.id_program
     WHERE b.metode = 'Transfer' AND b.status_verifikasi = 'Menunggu'
     ORDER BY b.id_pembayaran ASC`
  );
  return rows;
}

async function hasPendingTransfer(idPendaftaran, db = pool) {
  const [rows] = await db.execute(
    `SELECT id_pembayaran FROM pembayaran
     WHERE id_pendaftaran = ? AND metode = 'Transfer' AND status_verifikasi = 'Menunggu'
     LIMIT 1`,
    [idPendaftaran]
  );
  return !!rows[0];
}

async function sumDiterima(idPendaftaran, db = pool) {
  const [rows] = await db.execute(
    `SELECT COALESCE(SUM(jumlah), 0) AS total
     FROM pembayaran
     WHERE id_pendaftaran = ? AND status_verifikasi = 'Diterima'`,
    [idPendaftaran]
  );
  return Number(rows[0].total || 0);
}

async function updateVerifikasi(id, { status_verifikasi, alasan_penolakan }, db = pool) {
  const [result] = await db.execute(
    `UPDATE pembayaran SET status_verifikasi = ?, alasan_penolakan = ? WHERE id_pembayaran = ?`,
    [status_verifikasi, alasan_penolakan || null, id]
  );
  return result.affectedRows;
}

async function findByBuktiFilename(filename, db = pool) {
  const rel = `uploads/bukti/${filename}`;
  const [rows] = await db.execute(
    `SELECT b.id_pembayaran, b.bukti_transfer, d.id_peserta
     FROM pembayaran b
     JOIN pendaftaran d ON d.id_pendaftaran = b.id_pendaftaran
     WHERE b.bukti_transfer = ? LIMIT 1`,
    [rel]
  );
  return rows[0] || null;
}

module.exports = {
  create,
  findById,
  listByPeserta,
  listPendingTransfer,
  hasPendingTransfer,
  sumDiterima,
  updateVerifikasi,
  findByBuktiFilename,
};
