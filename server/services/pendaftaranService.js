const { withTransaction } = require("../db");
const pesertaRepo = require("../repositories/pesertaRepo");
const kelasRepo = require("../repositories/kelasRepo");
const pendaftaranRepo = require("../repositories/pendaftaranRepo");

function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

async function listKelasTersedia() {
  return kelasRepo.listAvailable();
}

async function listPendaftaranSaya(idAkun) {
  const peserta = await pesertaRepo.findByAkunId(idAkun);
  if (!peserta) throw httpError(404, "Data peserta tidak ditemukan");
  return pendaftaranRepo.listByPeserta(peserta.id_peserta);
}

async function daftarKelas(idAkun, idKelas) {
  if (!idKelas) throw httpError(400, "Kelas wajib dipilih");
  return withTransaction(async (conn) => {
    const peserta = await pesertaRepo.findByAkunId(idAkun, conn);
    if (!peserta) throw httpError(404, "Data peserta tidak ditemukan");

    const kelas = await kelasRepo.findByIdForUpdate(idKelas, conn);
    if (!kelas) throw httpError(404, "Kelas tidak ditemukan");

    const existing = await pendaftaranRepo.findByPesertaAndKelas(peserta.id_peserta, idKelas, conn);
    if (existing) throw httpError(400, "Anda sudah terdaftar di kelas ini");

    const jumlah = await kelasRepo.countPendaftar(idKelas, conn);
    const kuota = Number(kelas.kuota || 0);
    if (kuota > 0 && jumlah >= kuota) throw httpError(400, "Kuota kelas penuh");

    const totalTagihan = Number(kelas.biaya || 0);
    const idPendaftaran = await pendaftaranRepo.create(
      { id_peserta: peserta.id_peserta, id_kelas: idKelas, total_tagihan: totalTagihan },
      conn
    );
    return pendaftaranRepo.findById(idPendaftaran, conn);
  });
}

async function adminDaftarkanPeserta({ id_peserta, id_kelas }) {
  if (!id_peserta) throw httpError(400, "Peserta wajib dipilih");
  if (!id_kelas) throw httpError(400, "Kelas wajib dipilih");
  return withTransaction(async (conn) => {
    const peserta = await pesertaRepo.findById(id_peserta, conn);
    if (!peserta) throw httpError(404, "Peserta tidak ditemukan");

    const kelas = await kelasRepo.findByIdForUpdate(id_kelas, conn);
    if (!kelas) throw httpError(404, "Kelas tidak ditemukan");

    const existing = await pendaftaranRepo.findByPesertaAndKelas(id_peserta, id_kelas, conn);
    if (existing) throw httpError(400, "Peserta sudah terdaftar di kelas ini");

    const jumlah = await kelasRepo.countPendaftar(id_kelas, conn);
    const kuota = Number(kelas.kuota || 0);
    if (kuota > 0 && jumlah >= kuota) throw httpError(400, "Kuota kelas penuh");

    const totalTagihan = Number(kelas.biaya || 0);
    const idPendaftaran = await pendaftaranRepo.create(
      { id_peserta, id_kelas, total_tagihan: totalTagihan },
      conn
    );
    return pendaftaranRepo.findByIdWithDetail(idPendaftaran, conn);
  });
}

async function getKartuPeserta(idAkun, idPendaftaran) {
  const peserta = await pesertaRepo.findByAkunId(idAkun);
  if (!peserta) throw httpError(404, "Data peserta tidak ditemukan");

  const detail = await pendaftaranRepo.findByIdWithDetail(idPendaftaran);
  if (!detail) throw httpError(404, "Pendaftaran tidak ditemukan");
  if (Number(detail.id_peserta) !== Number(peserta.id_peserta)) {
    throw httpError(403, "Anda tidak berhak mengakses pendaftaran ini");
  }

  if (detail.status_pendaftaran !== "Aktif") {
    return {
      eligible: false,
      status_pendaftaran: detail.status_pendaftaran,
      message: `Kartu peserta belum dapat dicetak. Status pendaftaran: ${detail.status_pendaftaran}.`,
      data: detail,
    };
  }

  return { eligible: true, data: detail };
}

module.exports = { listKelasTersedia, listPendaftaranSaya, daftarKelas, adminDaftarkanPeserta, getKartuPeserta };
