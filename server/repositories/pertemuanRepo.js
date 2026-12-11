const { pool } = require("../db");

async function listByKelas(idKelas, db = pool) {
  const [rows] = await db.execute(
    `SELECT p.id_pertemuan, p.id_kelas, p.judul_pertemuan, p.tanggal_pertemuan
     FROM pertemuan p
     WHERE p.id_kelas = ?
     ORDER BY p.tanggal_pertemuan ASC, p.id_pertemuan ASC`,
    [idKelas]
  );
  return rows;
}

async function findById(id, db = pool) {
  const [rows] = await db.execute(
    `SELECT p.id_pertemuan, p.id_kelas, p.judul_pertemuan, p.tanggal_pertemuan,
            k.id_instruktur, k.nama_kelas
     FROM pertemuan p
     JOIN kelas k ON k.id_kelas = p.id_kelas
     WHERE p.id_pertemuan = ? LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

async function create(data, db = pool) {
  const { id_kelas, judul_pertemuan, tanggal_pertemuan } = data;
  const [result] = await db.execute(
    `INSERT INTO pertemuan (id_kelas, judul_pertemuan, tanggal_pertemuan)
     VALUES (?, ?, ?)`,
    [id_kelas, judul_pertemuan, tanggal_pertemuan || null]
  );
  return result.insertId;
}

async function update(id, data, db = pool) {
  const { judul_pertemuan, tanggal_pertemuan } = data;
  const [result] = await db.execute(
    `UPDATE pertemuan SET judul_pertemuan = ?, tanggal_pertemuan = ? WHERE id_pertemuan = ?`,
    [judul_pertemuan, tanggal_pertemuan || null, id]
  );
  return result.affectedRows;
}

async function remove(id, db = pool) {
  const [result] = await db.execute(`DELETE FROM pertemuan WHERE id_pertemuan = ?`, [id]);
  return result.affectedRows;
}

module.exports = { listByKelas, findById, create, update, remove };
