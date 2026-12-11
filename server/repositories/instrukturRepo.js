const { pool } = require("../db");

async function list() {
  const [rows] = await pool.execute(
    `SELECT i.id_instruktur, i.id_akun, i.nama_lengkap, i.no_hp, a.email
     FROM instruktur i JOIN akun a ON a.id_akun = i.id_akun
     ORDER BY i.id_instruktur DESC`
  );
  return rows;
}

async function findById(id, db = pool) {
  const [rows] = await db.execute(
    `SELECT i.id_instruktur, i.id_akun, i.nama_lengkap, i.no_hp, a.email
     FROM instruktur i JOIN akun a ON a.id_akun = i.id_akun
     WHERE i.id_instruktur = ? LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

async function findByAkunId(idAkun, db = pool) {
  const [rows] = await db.execute(
    `SELECT i.id_instruktur, i.id_akun, i.nama_lengkap, i.no_hp, a.email
     FROM instruktur i JOIN akun a ON a.id_akun = i.id_akun
     WHERE i.id_akun = ? LIMIT 1`,
    [idAkun]
  );
  return rows[0] || null;
}

async function create(data, db = pool) {
  const { id_akun, nama_lengkap, no_hp } = data;
  const [result] = await db.execute(
    "INSERT INTO instruktur (id_akun, nama_lengkap, no_hp) VALUES (?, ?, ?)",
    [id_akun, nama_lengkap, no_hp || null]
  );
  return result.insertId;
}

async function update(id, data, db = pool) {
  const { nama_lengkap, no_hp } = data;
  const [result] = await db.execute(
    "UPDATE instruktur SET nama_lengkap=?, no_hp=? WHERE id_instruktur=?",
    [nama_lengkap, no_hp || null, id]
  );
  return result.affectedRows;
}

async function remove(id, db = pool) {
  const [result] = await db.execute("DELETE FROM instruktur WHERE id_instruktur = ?", [id]);
  return result.affectedRows;
}

module.exports = { list, findById, findByAkunId, create, update, remove };