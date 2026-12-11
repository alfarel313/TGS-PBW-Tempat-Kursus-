const { pool } = require("../db");

async function list() {
  const [rows] = await pool.execute(
    "SELECT id_program, nama_program, deskripsi, biaya, kuota, nilai_minimal FROM program_kursus ORDER BY id_program DESC"
  );
  return rows;
}

async function findById(id, db = pool) {
  const [rows] = await db.execute(
    "SELECT id_program, nama_program, deskripsi, biaya, kuota, nilai_minimal FROM program_kursus WHERE id_program = ? LIMIT 1",
    [id]
  );
  return rows[0] || null;
}

async function create(data) {
  const { nama_program, deskripsi, biaya, kuota, nilai_minimal } = data;
  const [result] = await pool.execute(
    "INSERT INTO program_kursus (nama_program, deskripsi, biaya, kuota, nilai_minimal) VALUES (?, ?, ?, ?, ?)",
    [nama_program, deskripsi || null, biaya, kuota, nilai_minimal]
  );
  return result.insertId;
}

async function update(id, data) {
  const { nama_program, deskripsi, biaya, kuota, nilai_minimal } = data;
  const [result] = await pool.execute(
    "UPDATE program_kursus SET nama_program=?, deskripsi=?, biaya=?, kuota=?, nilai_minimal=? WHERE id_program=?",
    [nama_program, deskripsi || null, biaya, kuota, nilai_minimal, id]
  );
  return result.affectedRows;
}

async function remove(id) {
  const [result] = await pool.execute("DELETE FROM program_kursus WHERE id_program = ?", [id]);
  return result.affectedRows;
}

module.exports = { list, findById, create, update, remove };