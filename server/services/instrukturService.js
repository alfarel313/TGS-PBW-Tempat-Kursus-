const path = require("path");
const fs = require("fs");
const instrukturRepo = require("../repositories/instrukturRepo");
const kelasRepo = require("../repositories/kelasRepo");
const pendaftaranRepo = require("../repositories/pendaftaranRepo");
const pertemuanRepo = require("../repositories/pertemuanRepo");
const materiRepo = require("../repositories/materiRepo");
const pesertaRepo = require("../repositories/pesertaRepo");

function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

async function getInstruktur(idAkun) {
  const instruktur = await instrukturRepo.findByAkunId(idAkun);
  if (!instruktur) throw httpError(404, "Data instruktur tidak ditemukan");
  return instruktur;
}

async function assertKelasOwner(idAkun, idKelas, db) {
  const instruktur = await getInstruktur(idAkun);
  const kelas = await kelasRepo.findById(idKelas, db);
  if (!kelas) throw httpError(404, "Kelas tidak ditemukan");
  if (Number(kelas.id_instruktur) !== Number(instruktur.id_instruktur)) {
    throw httpError(403, "Anda tidak berhak mengakses kelas ini");
  }
  return { instruktur, kelas };
}

async function listKelasSaya(idAkun) {
  const instruktur = await getInstruktur(idAkun);
  return kelasRepo.listByInstruktur(instruktur.id_instruktur);
}

async function listPesertaKelas(idAkun, idKelas) {
  await assertKelasOwner(idAkun, idKelas);
  return pendaftaranRepo.listByKelas(idKelas);
}

async function listPertemuanKelas(idAkun, idKelas) {
  await assertKelasOwner(idAkun, idKelas);
  const pertemuan = await pertemuanRepo.listByKelas(idKelas);
  const materi = await materiRepo.listByKelas(idKelas);
  return { pertemuan, materi };
}

async function createPertemuan(idAkun, idKelas, body) {
  await assertKelasOwner(idAkun, idKelas);
  const judul = body.judul_pertemuan ? String(body.judul_pertemuan).trim() : "";
  if (!judul) throw httpError(400, "Judul pertemuan wajib diisi");
  const tanggal = body.tanggal_pertemuan || null;
  const id = await pertemuanRepo.create({
    id_kelas: idKelas,
    judul_pertemuan: judul,
    tanggal_pertemuan: tanggal,
  });
  return pertemuanRepo.findById(id);
}

async function updatePertemuan(idAkun, idPertemuan, body) {
  const pertemuan = await pertemuanRepo.findById(idPertemuan);
  if (!pertemuan) throw httpError(404, "Pertemuan tidak ditemukan");
  await assertKelasOwner(idAkun, pertemuan.id_kelas);
  const judul = body.judul_pertemuan ? String(body.judul_pertemuan).trim() : "";
  if (!judul) throw httpError(400, "Judul pertemuan wajib diisi");
  const tanggal = body.tanggal_pertemuan || null;
  await pertemuanRepo.update(idPertemuan, { judul_pertemuan: judul, tanggal_pertemuan: tanggal });
  return pertemuanRepo.findById(idPertemuan);
}

async function deletePertemuan(idAkun, idPertemuan) {
  const pertemuan = await pertemuanRepo.findById(idPertemuan);
  if (!pertemuan) throw httpError(404, "Pertemuan tidak ditemukan");
  await assertKelasOwner(idAkun, pertemuan.id_kelas);
  const materiList = await materiRepo.listByPertemuan(idPertemuan);
  for (const m of materiList) {
    if (m.file_path) safeUnlink(m.file_path);
    await materiRepo.remove(m.id_materi);
  }
  await pertemuanRepo.remove(idPertemuan);
  return { message: "Pertemuan dihapus" };
}

function safeUnlink(relPath) {
  if (!relPath) return;
  const filename = path.basename(relPath);
  const full = path.join(__dirname, "..", "..", "uploads", "materi", filename);
  fs.unlink(full, () => {});
}

function normalizeMateriInput(body, file) {
  const judul = body.judul_materi ? String(body.judul_materi).trim() : "";
  const jenis = body.jenis_materi;
  if (!judul) throw httpError(400, "Judul materi wajib diisi");
  if (!["File", "Tautan"].includes(jenis)) throw httpError(400, "Jenis materi tidak valid");

  if (jenis === "Tautan") {
    const tautan = body.tautan ? String(body.tautan).trim() : "";
    if (!tautan) throw httpError(400, "Tautan materi wajib diisi");
    if (!/^https?:\/\/.+/i.test(tautan)) throw httpError(400, "Tautan harus diawali http:// atau https://");
    return { judul_materi: judul, jenis_materi: "Tautan", tautan, file_path: null };
  }

  // File
  if (!file) throw httpError(400, "File materi wajib diunggah");
  const relPath = path.posix.join("uploads/materi", file.filename);
  return { judul_materi: judul, jenis_materi: "File", file_path: relPath, tautan: null };
}

async function createMateri(idAkun, idPertemuan, body, file) {
  const pertemuan = await pertemuanRepo.findById(idPertemuan);
  if (!pertemuan) throw httpError(404, "Pertemuan tidak ditemukan");
  await assertKelasOwner(idAkun, pertemuan.id_kelas);
  const data = normalizeMateriInput(body, file);
  const id = await materiRepo.create({ id_pertemuan: idPertemuan, ...data });
  return materiRepo.findById(id);
}

async function updateMateri(idAkun, idMateri, body, file) {
  const materi = await materiRepo.findById(idMateri);
  if (!materi) throw httpError(404, "Materi tidak ditemukan");
  await assertKelasOwner(idAkun, materi.id_kelas);

  const judul = body.judul_materi ? String(body.judul_materi).trim() : "";
  const jenis = body.jenis_materi;
  if (!judul) throw httpError(400, "Judul materi wajib diisi");
  if (!["File", "Tautan"].includes(jenis)) throw httpError(400, "Jenis materi tidak valid");

  let data;
  if (jenis === "Tautan") {
    const tautan = body.tautan ? String(body.tautan).trim() : "";
    if (!tautan) throw httpError(400, "Tautan materi wajib diisi");
    if (!/^https?:\/\/.+/i.test(tautan)) throw httpError(400, "Tautan harus diawali http:// atau https://");
    data = { judul_materi: judul, jenis_materi: "Tautan", tautan, file_path: null };
  } else {
    // File: jika upload baru pakai itu, kalau tidak pakai file lama
    if (file) {
      data = {
        judul_materi: judul,
        jenis_materi: "File",
        file_path: path.posix.join("uploads/materi", file.filename),
        tautan: null,
      };
    } else if (materi.jenis_materi === "File" && materi.file_path) {
      data = { judul_materi: judul, jenis_materi: "File", file_path: materi.file_path, tautan: null };
    } else {
      throw httpError(400, "File materi wajib diunggah");
    }
  }

  const oldFile = materi.file_path;
  await materiRepo.update(idMateri, data);
  // hapus file lama jika diganti / berubah jadi tautan
  if (oldFile && oldFile !== data.file_path) {
    safeUnlink(oldFile);
  }
  return materiRepo.findById(idMateri);
}

async function deleteMateri(idAkun, idMateri) {
  const materi = await materiRepo.findById(idMateri);
  if (!materi) throw httpError(404, "Materi tidak ditemukan");
  await assertKelasOwner(idAkun, materi.id_kelas);
  await materiRepo.remove(idMateri);
  if (materi.file_path) safeUnlink(materi.file_path);
  return { message: "Materi dihapus" };
}

async function assertCanAccessMateriFile(user, filename) {
  const rel = `uploads/materi/${filename}`;
  const materi = await materiRepo.findByFilePath(rel);
  if (!materi) throw httpError(404, "File materi tidak ditemukan");

  if (user.peran === "Instruktur") {
    const instruktur = await instrukturRepo.findByAkunId(user.id_akun);
    if (!instruktur || Number(instruktur.id_instruktur) !== Number(materi.id_instruktur)) {
      throw httpError(403, "Anda tidak berhak mengakses materi ini");
    }
    return materi;
  }

  if (user.peran === "Peserta") {
    const peserta = await pesertaRepo.findByAkunId(user.id_akun);
    if (!peserta) throw httpError(403, "Anda tidak berhak mengakses materi ini");
    const aktif = await pendaftaranRepo.findActiveByPesertaAndKelas(peserta.id_peserta, materi.id_kelas);
    if (!aktif) throw httpError(403, "Materi hanya dapat diakses peserta dengan pendaftaran aktif di kelas ini");
    return materi;
  }

  throw httpError(403, "Anda tidak berhak mengakses materi ini");
}

async function listMateriForPeserta(idAkun, idKelas) {
  const peserta = await pesertaRepo.findByAkunId(idAkun);
  if (!peserta) throw httpError(404, "Data peserta tidak ditemukan");
  const kelas = await kelasRepo.findById(idKelas);
  if (!kelas) throw httpError(404, "Kelas tidak ditemukan");
  const aktif = await pendaftaranRepo.findActiveByPesertaAndKelas(peserta.id_peserta, idKelas);
  if (!aktif) throw httpError(403, "Materi hanya dapat diakses peserta dengan pendaftaran aktif di kelas ini");
  const pertemuan = await pertemuanRepo.listByKelas(idKelas);
  const materi = await materiRepo.listByKelas(idKelas);
  return { kelas, pertemuan, materi };
}

module.exports = {
  listKelasSaya,
  listPesertaKelas,
  listPertemuanKelas,
  createPertemuan,
  updatePertemuan,
  deletePertemuan,
  createMateri,
  updateMateri,
  deleteMateri,
  assertCanAccessMateriFile,
  listMateriForPeserta,
};
