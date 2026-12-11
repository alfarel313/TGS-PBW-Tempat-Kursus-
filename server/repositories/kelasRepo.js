const { pool } = require("../db");

async function list(db = pool) {
  const [rows] = await db.execute(
    `SELECT k.id_kelas, k.id_program, k.id_instruktur, k.nama_kelas, k.jadwal,
            p.nama_program, i.nama_lengkap AS nama_instruktur
     FROM kelas k
     JOIN program_kursus p ON p.id_program = k.id_program
     JOIN instruktur i ON i.id_instruktur = k.id_instruktur
     ORDER BY k.id_kelas DESC`
  );
  return rows;
}

async function listByInstruktur(idInstruktur, db = pool) {
  const [rows] = await db.execute(
    `SELECT k.id_kelas, k.id_program, k.id_instruktur, k.nama_kelas, k.jadwal,
            p.nama_program,
            COUNT(d.id_pendaftaran) AS jumlah_pendaftar
     FROM kelas k
     JOIN program_kursus p ON p.id_program = k.id_program
     LEFT JOIN pendaftaran d ON d.id_kelas = k.id_kelas
     WHERE k.id_instruktur = ?
     GROUP BY k.id_kelas, k.id_program, k.id_instruktur, k.nama_kelas, k.jadwal, p.nama_program
     ORDER BY k.id_kelas DESC`,
    [idInstruktur]
  );
  return rows;
}

async function listAvailable(db = pool) {
  const [rows] = await db.execute(
    `SELECT k.id_kelas, k.id_program, k.id_instruktur, k.nama_kelas, k.jadwal,
            p.nama_program, p.deskripsi, p.biaya, p.kuota, p.nilai_minimal,
            i.nama_lengkap AS nama_instruktur,
            COUNT(d.id_pendaftaran) AS jumlah_pendaftar
     FROM kelas k
     JOIN program_kursus p ON p.id_program = k.id_program
     JOIN instruktur i ON i.id_instruktur = k.id_instruktur
     LEFT JOIN pendaftaran d ON d.id_kelas = k.id_kelas
     GROUP BY k.id_kelas, k.id_program, k.id_instruktur, k.nama_kelas, k.jadwal,
              p.nama_program, p.deskripsi, p.biaya, p.kuota, p.nilai_minimal, i.nama_lengkap
     ORDER BY k.id_kelas DESC`
  );
  return rows;
}

async function findById(id, db = pool) {
  const [rows] = await db.execute(
    `SELECT k.id_kelas, k.id_program, k.id_instruktur, k.nama_kelas, k.jadwal,
            p.nama_program, p.biaya, p.kuota, p.nilai_minimal, i.nama_lengkap AS nama_instruktur
     FROM kelas k
     JOIN program_kursus p ON p.id_program = k.id_program
     JOIN instruktur i ON i.id_instruktur = k.id_instruktur
     WHERE k.id_kelas = ? LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}


async function findByIdForUpdate(id, db) {
  const [rows] = await db.execute(
    `SELECT k.id_kelas, k.id_program, k.nama_kelas,
            p.nama_program, p.biaya, p.kuota
     FROM kelas k
     JOIN program_kursus p ON p.id_program = k.id_program
     WHERE k.id_kelas = ? LIMIT 1
     FOR UPDATE`,
    [id]
  );
  return rows[0] || null;
}
async function countPendaftar(idKelas, db = pool) {
  const [rows] = await db.execute(
    "SELECT COUNT(*) AS jumlah FROM pendaftaran WHERE id_kelas = ?",
    [idKelas]
  );
  return Number(rows[0].jumlah || 0);
}

async function create(data) {
  const { id_program, id_instruktur, nama_kelas, jadwal } = data;
  const [result] = await pool.execute(
    "INSERT INTO kelas (id_program, id_instruktur, nama_kelas, jadwal) VALUES (?, ?, ?, ?)",
    [id_program, id_instruktur, nama_kelas, jadwal || null]
  );
  return result.insertId;
}

async function update(id, data) {
  const { id_program, id_instruktur, nama_kelas, jadwal } = data;
  const [result] = await pool.execute(
    "UPDATE kelas SET id_program=?, id_instruktur=?, nama_kelas=?, jadwal=? WHERE id_kelas=?",
    [id_program, id_instruktur, nama_kelas, jadwal || null, id]
  );
  return result.affectedRows;
}

async function remove(id) {
  const [result] = await pool.execute("DELETE FROM kelas WHERE id_kelas = ?", [id]);
  return result.affectedRows;
}

module.exports = { list, listByInstruktur, listAvailable, findById, findByIdForUpdate, countPendaftar, create, update, remove };
