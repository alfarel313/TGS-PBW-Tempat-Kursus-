const bcrypt = require("bcrypt");
const { withTransaction } = require("../db");
const akunRepo = require("../repositories/akunRepo");
const programRepo = require("../repositories/programRepo");
const instrukturRepo = require("../repositories/instrukturRepo");
const pesertaRepo = require("../repositories/pesertaRepo");
const kelasRepo = require("../repositories/kelasRepo");

function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

function required(value, message) {
  if (value === undefined || value === null || String(value).trim() === "") {
    throw httpError(400, message);
  }
}

function toNumber(value, message) {
  const n = Number(value);
  if (Number.isNaN(n)) throw httpError(400, message);
  return n;
}

function normalizeProgram(body) {
  required(body.nama_program, "Nama program wajib diisi");
  const biaya = toNumber(body.biaya ?? 0, "Biaya harus berupa angka");
  const kuota = toNumber(body.kuota ?? 0, "Kuota harus berupa angka");
  const nilai_minimal = toNumber(body.nilai_minimal ?? 0, "Nilai minimal harus berupa angka");
  if (biaya < 0 || kuota < 0 || nilai_minimal < 0) throw httpError(400, "Nilai tidak boleh negatif");
  return {
    nama_program: String(body.nama_program).trim(),
    deskripsi: body.deskripsi ? String(body.deskripsi).trim() : null,
    biaya,
    kuota,
    nilai_minimal,
  };
}

async function listPrograms() { return programRepo.list(); }
async function createProgram(body) {
  const data = normalizeProgram(body);
  const id = await programRepo.create(data);
  return programRepo.findById(id);
}
async function updateProgram(id, body) {
  const data = normalizeProgram(body);
  const affected = await programRepo.update(id, data);
  if (!affected) throw httpError(404, "Program tidak ditemukan");
  return programRepo.findById(id);
}
async function deleteProgram(id) {
  try {
    const affected = await programRepo.remove(id);
    if (!affected) throw httpError(404, "Program tidak ditemukan");
  } catch (err) {
    if (err.code === "ER_ROW_IS_REFERENCED_2") throw httpError(400, "Program tidak bisa dihapus karena masih dipakai kelas");
    throw err;
  }
  return { message: "Program dihapus" };
}

function normalizeInstruktur(body, { forCreate }) {
  required(body.nama_lengkap, "Nama instruktur wajib diisi");
  required(body.email, "Email instruktur wajib diisi");
  if (forCreate) required(body.kata_sandi, "Kata sandi akun instruktur wajib diisi");
  if (body.kata_sandi && String(body.kata_sandi).length < 6) throw httpError(400, "Kata sandi minimal 6 karakter");
  return {
    nama_lengkap: String(body.nama_lengkap).trim(),
    no_hp: body.no_hp ? String(body.no_hp).trim() : null,
    email: String(body.email).trim().toLowerCase(),
    kata_sandi: body.kata_sandi ? String(body.kata_sandi) : null,
  };
}

async function listInstruktur() { return instrukturRepo.list(); }
async function createInstruktur(body) {
  const data = normalizeInstruktur(body, { forCreate: true });
  return withTransaction(async (conn) => {
    const existing = await akunRepo.findByEmail(data.email, conn);
    if (existing) throw httpError(400, "Email sudah digunakan");
    const hash = await bcrypt.hash(data.kata_sandi, 10);
    const idAkun = await akunRepo.create({ email: data.email, kata_sandi: hash, peran: "Instruktur" }, conn);
    const id = await instrukturRepo.create({ id_akun: idAkun, nama_lengkap: data.nama_lengkap, no_hp: data.no_hp }, conn);
    return instrukturRepo.findById(id, conn);
  });
}
async function updateInstruktur(id, body) {
  const data = normalizeInstruktur(body, { forCreate: false });
  return withTransaction(async (conn) => {
    const existing = await instrukturRepo.findById(id, conn);
    if (!existing) throw httpError(404, "Instruktur tidak ditemukan");
    const emailOwner = await akunRepo.findByEmail(data.email, conn);
    if (emailOwner && emailOwner.id_akun !== existing.id_akun) throw httpError(400, "Email sudah digunakan");
    await akunRepo.updateEmail(existing.id_akun, data.email, conn);
    if (data.kata_sandi) {
      const hash = await bcrypt.hash(data.kata_sandi, 10);
      await akunRepo.updatePassword(existing.id_akun, hash, conn);
    }
    await instrukturRepo.update(id, { nama_lengkap: data.nama_lengkap, no_hp: data.no_hp }, conn);
    return instrukturRepo.findById(id, conn);
  });
}
async function deleteInstruktur(id) {
  return withTransaction(async (conn) => {
    const existing = await instrukturRepo.findById(id, conn);
    if (!existing) throw httpError(404, "Instruktur tidak ditemukan");
    try {
      await instrukturRepo.remove(id, conn);
      await akunRepo.remove(existing.id_akun, conn);
    } catch (err) {
      if (err.code === "ER_ROW_IS_REFERENCED_2") throw httpError(400, "Instruktur tidak bisa dihapus karena masih mengajar kelas");
      throw err;
    }
    return { message: "Instruktur dihapus" };
  });
}

function normalizePeserta(body, { forCreate }) {
  required(body.nama_lengkap, "Nama peserta wajib diisi");
  required(body.email, "Email peserta wajib diisi");
  if (forCreate) required(body.kata_sandi, "Kata sandi akun peserta wajib diisi");
  if (body.kata_sandi && String(body.kata_sandi).length < 6) throw httpError(400, "Kata sandi minimal 6 karakter");
  return {
    nama_lengkap: String(body.nama_lengkap).trim(),
    no_hp: body.no_hp ? String(body.no_hp).trim() : null,
    alamat: body.alamat ? String(body.alamat).trim() : null,
    email: String(body.email).trim().toLowerCase(),
    kata_sandi: body.kata_sandi ? String(body.kata_sandi) : null,
  };
}

async function listPeserta() { return pesertaRepo.list(); }
async function createPeserta(body) {
  const data = normalizePeserta(body, { forCreate: true });
  return withTransaction(async (conn) => {
    const existing = await akunRepo.findByEmail(data.email, conn);
    if (existing) throw httpError(400, "Email sudah digunakan");
    const hash = await bcrypt.hash(data.kata_sandi, 10);
    const idAkun = await akunRepo.create({ email: data.email, kata_sandi: hash, peran: "Peserta" }, conn);
    const id = await pesertaRepo.create({ id_akun: idAkun, nama_lengkap: data.nama_lengkap, no_hp: data.no_hp, alamat: data.alamat }, conn);
    return pesertaRepo.findById(id, conn);
  });
}
async function updatePeserta(id, body) {
  const data = normalizePeserta(body, { forCreate: false });
  return withTransaction(async (conn) => {
    const existing = await pesertaRepo.findById(id, conn);
    if (!existing) throw httpError(404, "Peserta tidak ditemukan");
    const emailOwner = await akunRepo.findByEmail(data.email, conn);
    if (emailOwner && emailOwner.id_akun !== existing.id_akun) throw httpError(400, "Email sudah digunakan");
    await akunRepo.updateEmail(existing.id_akun, data.email, conn);
    if (data.kata_sandi) {
      const hash = await bcrypt.hash(data.kata_sandi, 10);
      await akunRepo.updatePassword(existing.id_akun, hash, conn);
    }
    await pesertaRepo.update(id, { nama_lengkap: data.nama_lengkap, no_hp: data.no_hp, alamat: data.alamat }, conn);
    return pesertaRepo.findById(id, conn);
  });
}
async function deletePeserta(id) {
  return withTransaction(async (conn) => {
    const existing = await pesertaRepo.findById(id, conn);
    if (!existing) throw httpError(404, "Peserta tidak ditemukan");
    try {
      await pesertaRepo.remove(id, conn);
      await akunRepo.remove(existing.id_akun, conn);
    } catch (err) {
      if (err.code === "ER_ROW_IS_REFERENCED_2") throw httpError(400, "Peserta tidak bisa dihapus karena sudah memiliki pendaftaran");
      throw err;
    }
    return { message: "Peserta dihapus" };
  });
}

function normalizeKelas(body) {
  required(body.nama_kelas, "Nama kelas wajib diisi");
  required(body.id_program, "Kelas wajib terhubung ke satu program");
  required(body.id_instruktur, "Kelas wajib terhubung ke satu instruktur");
  return {
    nama_kelas: String(body.nama_kelas).trim(),
    id_program: toNumber(body.id_program, "Program tidak valid"),
    id_instruktur: toNumber(body.id_instruktur, "Instruktur tidak valid"),
    jadwal: body.jadwal ? String(body.jadwal).trim() : null,
  };
}

async function listKelas() { return kelasRepo.list(); }
async function createKelas(body) {
  const data = normalizeKelas(body);
  const program = await programRepo.findById(data.id_program);
  if (!program) throw httpError(400, "Program tidak ditemukan");
  const instruktur = await instrukturRepo.findById(data.id_instruktur);
  if (!instruktur) throw httpError(400, "Instruktur tidak ditemukan");
  const id = await kelasRepo.create(data);
  return kelasRepo.findById(id);
}
async function updateKelas(id, body) {
  const data = normalizeKelas(body);
  const program = await programRepo.findById(data.id_program);
  if (!program) throw httpError(400, "Program tidak ditemukan");
  const instruktur = await instrukturRepo.findById(data.id_instruktur);
  if (!instruktur) throw httpError(400, "Instruktur tidak ditemukan");
  const affected = await kelasRepo.update(id, data);
  if (!affected) throw httpError(404, "Kelas tidak ditemukan");
  return kelasRepo.findById(id);
}
async function deleteKelas(id) {
  try {
    const affected = await kelasRepo.remove(id);
    if (!affected) throw httpError(404, "Kelas tidak ditemukan");
  } catch (err) {
    if (err.code === "ER_ROW_IS_REFERENCED_2") throw httpError(400, "Kelas tidak bisa dihapus karena sudah memiliki data terkait");
    throw err;
  }
  return { message: "Kelas dihapus" };
}


async function resetPasswordAkun(idAkun, kataSandiBaru) {
  required(idAkun, "Akun wajib dipilih");
  required(kataSandiBaru, "Kata sandi baru wajib diisi");
  if (String(kataSandiBaru).length < 6) throw httpError(400, "Kata sandi minimal 6 karakter");
  const akun = await akunRepo.findById(idAkun);
  if (!akun) throw httpError(404, "Akun tidak ditemukan");
  const hash = await bcrypt.hash(String(kataSandiBaru), 10);
  await akunRepo.updatePassword(idAkun, hash);
  return { message: "Kata sandi berhasil diatur ulang" };
}
module.exports = {
  resetPasswordAkun,
  listPrograms, createProgram, updateProgram, deleteProgram,
  listInstruktur, createInstruktur, updateInstruktur, deleteInstruktur,
  listPeserta, createPeserta, updatePeserta, deletePeserta,
  listKelas, createKelas, updateKelas, deleteKelas,
};