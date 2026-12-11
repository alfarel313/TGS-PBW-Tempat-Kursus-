const { pool } = require("../db");

async function list() {
  const [rows] = await pool.execute(
    `SELECT p.id_peserta, p.id_akun, p.nama_lengkap, p.no_hp, p.alamat, a.email
     FROM peserta p JOIN akun a ON a.id_akun = p.id_akun
     ORDER BY p.id_peserta DESC`
  );
  return rows;
}

async function findById(id, db = pool) {
  const [rows] = await db.execute(
    `SELECT p.id_peserta, p.id_akun, p.nama_lengkap, p.no_hp, p.alamat, a.email
     FROM peserta p JOIN akun a ON a.id_akun = p.id_akun
     WHERE p.id_peserta = ? LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

async function findByAkunId(idAkun, db = pool) {
  const [rows] = await db.execute(
    `SELECT p.id_peserta, p.id_akun, p.nama_lengkap, p.no_hp, p.alamat, a.email
     FROM peserta p JOIN akun a ON a.id_akun = p.id_akun
     WHERE p.id_akun = ? LIMIT 1`,
    [idAkun]
  );
  return rows[0] || null;
}

async function create(data, db = pool) {
  const { id_akun, nama_lengkap, no_hp, alamat } = data;
  const [result] = await db.execute(
    "INSERT INTO peserta (id_akun, nama_lengkap, no_hp, alamat) VALUES (?, ?, ?, ?)",
    [id_akun, nama_lengkap, no_hp || null, alamat || null]
  );
  return result.insertId;
}

async function update(id, data, db = pool) {
  const { nama_lengkap, no_hp, alamat } = data;
  const [result] = await db.execute(
    "UPDATE peserta SET nama_lengkap=?, no_hp=?, alamat=? WHERE id_peserta=?",
    [nama_lengkap, no_hp || null, alamat || null, id]
  );
  return result.affectedRows;
}

async function remove(id, db = pool) {
  const [result] = await db.execute("DELETE FROM peserta WHERE id_peserta = ?", [id]);
  return result.affectedRows;
}

module.exports = { list, findById, findByAkunId, create, update, remove };