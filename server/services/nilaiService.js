const instrukturRepo = require("../repositories/instrukturRepo");
const kelasRepo = require("../repositories/kelasRepo");
const pendaftaranRepo = require("../repositories/pendaftaranRepo");
const nilaiRepo = require("../repositories/nilaiRepo");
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

async function assertKelasOwner(idAkun, idKelas) {
  const instruktur = await getInstruktur(idAkun);
  const kelas = await kelasRepo.findById(idKelas);
  if (!kelas) throw httpError(404, "Kelas tidak ditemukan");
  if (Number(kelas.id_instruktur) !== Number(instruktur.id_instruktur)) {
    throw httpError(403, "Anda tidak berhak mengakses kelas ini");
  }
  return { instruktur, kelas };
}

async function listNilaiKelas(idAkun, idKelas) {
  const { kelas } = await assertKelasOwner(idAkun, idKelas);
  const data = await pendaftaranRepo.listByKelasWithNilai(idKelas);
  return { kelas, data };
}

function hitungKelulusan(nilaiAkhir, nilaiMinimal) {
  return Number(nilaiAkhir) >= Number(nilaiMinimal) ? "Lulus" : "TidakLulus";
}

async function inputNilai(idAkun, { id_pendaftaran, nilai_akhir }) {
  if (!id_pendaftaran) throw httpError(400, "Pendaftaran wajib dipilih");
  if (nilai_akhir === undefined || nilai_akhir === null || String(nilai_akhir).trim() === "") {
    throw httpError(400, "Nilai akhir wajib diisi");
  }
  const nilaiNum = Number(nilai_akhir);
  if (!Number.isFinite(nilaiNum) || nilaiNum < 0 || nilaiNum > 100) {
    throw httpError(400, "Nilai akhir harus berupa angka 0 sampai 100");
  }

  const pendaftaran = await pendaftaranRepo.findByIdWithDetail(id_pendaftaran);
  if (!pendaftaran) throw httpError(404, "Pendaftaran tidak ditemukan");

  const instruktur = await getInstruktur(idAkun);
  if (Number(pendaftaran.id_instruktur) !== Number(instruktur.id_instruktur)) {
    throw httpError(403, "Anda tidak berhak menginput nilai untuk pendaftaran ini");
  }

  const status_kelulusan = hitungKelulusan(nilaiNum, pendaftaran.nilai_minimal);
  const nilai = await nilaiRepo.upsert({
    id_pendaftaran: pendaftaran.id_pendaftaran,
    nilai_akhir: nilaiNum,
    status_kelulusan,
  });

  return {
    ...nilai,
    id_pendaftaran: pendaftaran.id_pendaftaran,
    nama_peserta: pendaftaran.nama_lengkap,
    nama_kelas: pendaftaran.nama_kelas,
    nama_program: pendaftaran.nama_program,
    nilai_minimal: Number(pendaftaran.nilai_minimal),
  };
}

async function listNilaiSaya(idAkun) {
  const peserta = await pesertaRepo.findByAkunId(idAkun);
  if (!peserta) throw httpError(404, "Data peserta tidak ditemukan");
  return nilaiRepo.listByPeserta(peserta.id_peserta);
}

module.exports = { listNilaiKelas, inputNilai, listNilaiSaya, hitungKelulusan };
