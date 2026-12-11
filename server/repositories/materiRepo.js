const { pool } = require("../db");

async function listByPertemuan(idPertemuan, db = pool) {
  const [rows] = await db.execute(
    `SELECT m.id_materi, m.id_pertemuan, m.judul_materi, m.jenis_materi, m.file_path, m.tautan
     FROM materi m
     WHERE m.id_pertemuan = ?
     ORDER BY m.id_materi ASC`,
    [idPertemuan]
  );
  return rows;
}

async function listByKelas(idKelas, db = pool) {
  const [rows] = await db.execute(
    `SELECT m.id_materi, m.id_pertemuan, m.judul_materi, m.jenis_materi, m.file_path, m.tautan,
            p.judul_pertemuan, p.tanggal_pertemuan
     FROM materi m
     JOIN pertemuan p ON p.id_pertemuan = m.id_pertemuan
     WHERE p.id_kelas = ?
     ORDER BY p.tanggal_pertemuan ASC, p.id_pertemuan ASC, m.id_materi ASC`,
    [idKelas]
  );
  return rows;
}

async function findById(id, db = pool) {
  const [rows] = await db.execute(
    `SELECT m.id_materi, m.id_pertemuan, m.judul_materi, m.jenis_materi, m.file_path, m.tautan,
            p.id_kelas, k.id_instruktur
     FROM materi m
     JOIN pertemuan p ON p.id_pertemuan = m.id_pertemuan
     JOIN kelas k ON k.id_kelas = p.id_kelas
     WHERE m.id_materi = ? LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

async function create(data, db = pool) {
  const { id_pertemuan, judul_materi, jenis_materi, file_path, tautan } = data;
  const [result] = await db.execute(
    `INSERT INTO materi (id_pertemuan, judul_materi, jenis_materi, file_path, tautan)
     VALUES (?, ?, ?, ?, ?)`,
    [id_pertemuan, judul_materi, jenis_materi, file_path || null, tautan || null]
  );
  return result.insertId;
}

async function update(id, data, db = pool) {
  const { judul_materi, jenis_materi, file_path, tautan } = data;
  const [result] = await db.execute(
    `UPDATE materi SET judul_materi = ?, jenis_materi = ?, file_path = ?, tautan = ?
     WHERE id_materi = ?`,
    [judul_materi, jenis_materi, file_path || null, tautan || null, id]
  );
  return result.affectedRows;
}

async function remove(id, db = pool) {
  const [result] = await db.execute(`DELETE FROM materi WHERE id_materi = ?`, [id]);
  return result.affectedRows;
}

async function findByFilePath(filePath, db = pool) {
  const [rows] = await db.execute(
    `SELECT m.id_materi, m.id_pertemuan, m.judul_materi, m.jenis_materi, m.file_path, m.tautan,
            p.id_kelas, k.id_instruktur
     FROM materi m
     JOIN pertemuan p ON p.id_pertemuan = m.id_pertemuan
     JOIN kelas k ON k.id_kelas = p.id_kelas
     WHERE m.file_path = ? LIMIT 1`,
    [filePath]
  );
  return rows[0] || null;
}

module.exports = { listByPertemuan, listByKelas, findById, create, update, remove, findByFilePath };
