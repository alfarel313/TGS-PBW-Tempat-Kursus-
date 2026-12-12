const { pool } = require("../db");

async function findByPendaftaran(idPendaftaran, db = pool) {
  const [rows] = await db.execute(
    `SELECT id_nilai, id_pendaftaran, nilai_akhir, status_kelulusan
     FROM nilai WHERE id_pendaftaran = ? LIMIT 1`,
    [idPendaftaran]
  );
  return rows[0] || null;
}

async function upsert({ id_pendaftaran, nilai_akhir, status_kelulusan }, db = pool) {
  await db.execute(
    `INSERT INTO nilai (id_pendaftaran, nilai_akhir, status_kelulusan)
     VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE nilai_akhir = VALUES(nilai_akhir), status_kelulusan = VALUES(status_kelulusan)`,
    [id_pendaftaran, nilai_akhir, status_kelulusan]
  );
  return findByPendaftaran(id_pendaftaran, db);
}

async function listByPeserta(idPeserta, db = pool) {
  const [rows] = await db.execute(
    `SELECT n.id_nilai, n.id_pendaftaran, n.nilai_akhir, n.status_kelulusan,
            d.status_pendaftaran, d.status_pembayaran,
            k.id_kelas, k.nama_kelas, k.jadwal,
            p.nama_program, p.nilai_minimal
     FROM nilai n
     JOIN pendaftaran d ON d.id_pendaftaran = n.id_pendaftaran
     JOIN kelas k ON k.id_kelas = d.id_kelas
     JOIN program_kursus p ON p.id_program = k.id_program
     WHERE d.id_peserta = ?
     ORDER BY n.id_nilai DESC`,
    [idPeserta]
  );
  return rows;
}

module.exports = { findByPendaftaran, upsert, listByPeserta };
