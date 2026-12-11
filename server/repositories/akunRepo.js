const { pool } = require("../db");

async function findByEmail(email, db = pool) {
  const [rows] = await db.execute(
    "SELECT id_akun, email, kata_sandi, peran FROM akun WHERE email = ? LIMIT 1",
    [email]
  );
  return rows[0] || null;
}

async function findById(idAkun, db = pool) {
  const [rows] = await db.execute(
    "SELECT id_akun, email, kata_sandi, peran FROM akun WHERE id_akun = ? LIMIT 1",
    [idAkun]
  );
  return rows[0] || null;
}

async function create({ email, kata_sandi, peran }, db = pool) {
  const [result] = await db.execute(
    "INSERT INTO akun (email, kata_sandi, peran) VALUES (?, ?, ?)",
    [email, kata_sandi, peran]
  );
  return result.insertId;
}

async function updatePassword(idAkun, hashedPassword, db = pool) {
  await db.execute("UPDATE akun SET kata_sandi = ? WHERE id_akun = ?", [
    hashedPassword,
    idAkun,
  ]);
}

async function updateEmail(idAkun, email, db = pool) {
  await db.execute("UPDATE akun SET email = ? WHERE id_akun = ?", [email, idAkun]);
}

async function remove(idAkun, db = pool) {
  await db.execute("DELETE FROM akun WHERE id_akun = ?", [idAkun]);
}

module.exports = { findByEmail, findById, create, updatePassword, updateEmail, remove };
