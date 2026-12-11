const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { withTransaction } = require("../db");
const akunRepo = require("../repositories/akunRepo");
const pesertaRepo = require("../repositories/pesertaRepo");

const JWT_SECRET = process.env.JWT_SECRET || "dev-secret";
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "1d";

function signToken(akun) {
  return jwt.sign(
    { id_akun: akun.id_akun, peran: akun.peran, email: akun.email },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
}

function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET);
}

function safeAkun(akun) {
  return { id_akun: akun.id_akun, email: akun.email, peran: akun.peran };
}

async function login(email, kataSandi) {
  if (!email || !kataSandi) {
    const err = new Error("Email dan kata sandi wajib diisi");
    err.status = 400;
    throw err;
  }
  const akun = await akunRepo.findByEmail(email);
  if (!akun) {
    const err = new Error("Email atau kata sandi salah");
    err.status = 401;
    throw err;
  }
  const cocok = await bcrypt.compare(kataSandi, akun.kata_sandi);
  if (!cocok) {
    const err = new Error("Email atau kata sandi salah");
    err.status = 401;
    throw err;
  }
  const token = signToken(akun);
  return { token, akun: safeAkun(akun) };
}

async function getMe(idAkun) {
  const akun = await akunRepo.findById(idAkun);
  if (!akun) {
    const err = new Error("Akun tidak ditemukan");
    err.status = 404;
    throw err;
  }
  return safeAkun(akun);
}

async function changePassword(idAkun, kataSandiLama, kataSandiBaru) {
  if (!kataSandiLama || !kataSandiBaru) {
    const err = new Error("Kata sandi lama dan baru wajib diisi");
    err.status = 400;
    throw err;
  }
  if (String(kataSandiBaru).length < 6) {
    const err = new Error("Kata sandi baru minimal 6 karakter");
    err.status = 400;
    throw err;
  }
  const akun = await akunRepo.findById(idAkun);
  if (!akun) {
    const err = new Error("Akun tidak ditemukan");
    err.status = 404;
    throw err;
  }
  const cocok = await bcrypt.compare(kataSandiLama, akun.kata_sandi);
  if (!cocok) {
    const err = new Error("Kata sandi lama tidak benar");
    err.status = 400;
    throw err;
  }
  const hash = await bcrypt.hash(kataSandiBaru, 10);
  await akunRepo.updatePassword(idAkun, hash);
  return { message: "Kata sandi berhasil diubah" };
}


async function registerPeserta(body) {
  const nama = body.nama_lengkap ? String(body.nama_lengkap).trim() : "";
  const email = body.email ? String(body.email).trim().toLowerCase() : "";
  const kataSandi = body.kata_sandi ? String(body.kata_sandi) : "";
  const noHp = body.no_hp ? String(body.no_hp).trim() : null;
  const alamat = body.alamat ? String(body.alamat).trim() : null;
  if (!nama || !email || !kataSandi) {
    const err = new Error("Nama lengkap, email, dan kata sandi wajib diisi");
    err.status = 400;
    throw err;
  }
  if (kataSandi.length < 6) {
    const err = new Error("Kata sandi minimal 6 karakter");
    err.status = 400;
    throw err;
  }
  return withTransaction(async (conn) => {
    const existing = await akunRepo.findByEmail(email, conn);
    if (existing) {
      const err = new Error("Email sudah terdaftar");
      err.status = 400;
      throw err;
    }
    const hash = await bcrypt.hash(kataSandi, 10);
    const idAkun = await akunRepo.create({ email, kata_sandi: hash, peran: "Peserta" }, conn);
    const idPeserta = await pesertaRepo.create({ id_akun: idAkun, nama_lengkap: nama, no_hp: noHp, alamat }, conn);
    return { message: "Registrasi berhasil. Silakan login.", peserta: { id_peserta: idPeserta, nama_lengkap: nama, email } };
  });
}
module.exports = { login, getMe, changePassword, registerPeserta, verifyToken, signToken, safeAkun };
