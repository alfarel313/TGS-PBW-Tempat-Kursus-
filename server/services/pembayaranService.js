const path = require("path");
const { withTransaction } = require("../db");
const pesertaRepo = require("../repositories/pesertaRepo");
const pendaftaranRepo = require("../repositories/pendaftaranRepo");
const pembayaranRepo = require("../repositories/pembayaranRepo");

function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

async function listPembayaranSaya(idAkun) {
  const peserta = await pesertaRepo.findByAkunId(idAkun);
  if (!peserta) throw httpError(404, "Data peserta tidak ditemukan");
  return pembayaranRepo.listByPeserta(peserta.id_peserta);
}

async function uploadBuktiTransfer(idAkun, { id_pendaftaran, jumlah }, file) {
  if (!id_pendaftaran) throw httpError(400, "Pendaftaran wajib dipilih");
  if (!file) throw httpError(400, "Bukti transfer wajib diunggah");
  const jumlahNum = Number(jumlah);
  if (!Number.isFinite(jumlahNum) || jumlahNum <= 0) throw httpError(400, "Jumlah pembayaran tidak valid");

  return withTransaction(async (conn) => {
    const peserta = await pesertaRepo.findByAkunId(idAkun, conn);
    if (!peserta) throw httpError(404, "Data peserta tidak ditemukan");

    const pendaftaran = await pendaftaranRepo.findById(id_pendaftaran, conn);
    if (!pendaftaran) throw httpError(404, "Pendaftaran tidak ditemukan");
    if (Number(pendaftaran.id_peserta) !== Number(peserta.id_peserta)) {
      throw httpError(403, "Anda tidak berhak mengakses pendaftaran ini");
    }
    if (pendaftaran.status_pembayaran === "Lunas") {
      throw httpError(400, "Pendaftaran ini sudah lunas");
    }

    const pending = await pembayaranRepo.hasPendingTransfer(id_pendaftaran, conn);
    if (pending) throw httpError(400, "Masih ada bukti transfer yang menunggu verifikasi");

    const relPath = path.posix.join("uploads/bukti", file.filename);
    const idPembayaran = await pembayaranRepo.create(
      {
        id_pendaftaran,
        jumlah: jumlahNum,
        metode: "Transfer",
        bukti_transfer: relPath,
        status_verifikasi: "Menunggu",
      },
      conn
    );
    return pembayaranRepo.findById(idPembayaran, conn);
  });
}

async function listPendingTransfer() {
  return pembayaranRepo.listPendingTransfer();
}

async function verifikasiTransfer(idPembayaran, { status_verifikasi, alasan_penolakan }) {
  const status = status_verifikasi;
  if (!["Diterima", "Ditolak"].includes(status)) {
    throw httpError(400, "Status verifikasi tidak valid");
  }
  const alasan = alasan_penolakan ? String(alasan_penolakan).trim() : "";
  if (status === "Ditolak" && !alasan) {
    throw httpError(400, "Alasan penolakan wajib diisi");
  }

  return withTransaction(async (conn) => {
    const pembayaran = await pembayaranRepo.findById(idPembayaran, conn);
    if (!pembayaran) throw httpError(404, "Pembayaran tidak ditemukan");
    if (pembayaran.metode !== "Transfer") throw httpError(400, "Hanya transfer yang diverifikasi");
    if (pembayaran.status_verifikasi !== "Menunggu") {
      throw httpError(400, "Pembayaran ini sudah diverifikasi");
    }

    await pembayaranRepo.updateVerifikasi(
      idPembayaran,
      { status_verifikasi: status, alasan_penolakan: status === "Ditolak" ? alasan : null },
      conn
    );

    if (status === "Diterima") {
      await recalcStatusPendaftaran(pembayaran.id_pendaftaran, conn);
    }

    return pembayaranRepo.findById(idPembayaran, conn);
  });
}

async function catatTunai({ id_pendaftaran, jumlah }) {
  if (!id_pendaftaran) throw httpError(400, "Pendaftaran wajib dipilih");
  const jumlahNum = Number(jumlah);
  if (!Number.isFinite(jumlahNum) || jumlahNum <= 0) throw httpError(400, "Jumlah pembayaran tidak valid");

  return withTransaction(async (conn) => {
    const pendaftaran = await pendaftaranRepo.findById(id_pendaftaran, conn);
    if (!pendaftaran) throw httpError(404, "Pendaftaran tidak ditemukan");
    if (pendaftaran.status_pembayaran === "Lunas") {
      throw httpError(400, "Pendaftaran ini sudah lunas");
    }

    const idPembayaran = await pembayaranRepo.create(
      {
        id_pendaftaran,
        jumlah: jumlahNum,
        metode: "Tunai",
        bukti_transfer: null,
        status_verifikasi: "Diterima",
      },
      conn
    );

    await recalcStatusPendaftaran(id_pendaftaran, conn);
    return pembayaranRepo.findById(idPembayaran, conn);
  });
}

async function recalcStatusPendaftaran(idPendaftaran, conn) {
  const pendaftaran = await pendaftaranRepo.findById(idPendaftaran, conn);
  if (!pendaftaran) throw httpError(404, "Pendaftaran tidak ditemukan");
  const totalDiterima = await pembayaranRepo.sumDiterima(idPendaftaran, conn);
  const totalTagihan = Number(pendaftaran.total_tagihan || 0);
  if (totalDiterima >= totalTagihan && totalTagihan > 0) {
    await pendaftaranRepo.updateStatusPembayaran(idPendaftaran, "Lunas", conn);
    await pendaftaranRepo.updateStatusPendaftaran(idPendaftaran, "Aktif", conn);
  } else {
    await pendaftaranRepo.updateStatusPembayaran(idPendaftaran, "BelumLunas", conn);
    // jangan turunkan status pendaftaran yang sudah Aktif secara manual di masa depan; untuk v1 aman
  }
}

async function listPendaftaranAdmin() {
  return pendaftaranRepo.listAll();
}

async function assertCanAccessBukti(user, filename) {
  if (!user) throw httpError(401, "Anda harus login");
  if (user.peran === "Admin") return true;
  if (user.peran !== "Peserta") throw httpError(403, "Anda tidak memiliki akses ke bukti ini");

  const row = await pembayaranRepo.findByBuktiFilename(filename);
  if (!row) throw httpError(404, "Bukti tidak ditemukan");
  const peserta = await pesertaRepo.findByAkunId(user.id_akun);
  if (!peserta || Number(peserta.id_peserta) !== Number(row.id_peserta)) {
    throw httpError(403, "Anda tidak memiliki akses ke bukti ini");
  }
  return true;
}

module.exports = {
  listPembayaranSaya,
  uploadBuktiTransfer,
  listPendingTransfer,
  verifikasiTransfer,
  catatTunai,
  listPendaftaranAdmin,
  assertCanAccessBukti,
};
