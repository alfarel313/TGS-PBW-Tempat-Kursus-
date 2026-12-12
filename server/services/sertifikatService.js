const PDFDocument = require("pdfkit");
const { withTransaction } = require("../db");
const pesertaRepo = require("../repositories/pesertaRepo");
const pendaftaranRepo = require("../repositories/pendaftaranRepo");
const nilaiRepo = require("../repositories/nilaiRepo");
const sertifikatRepo = require("../repositories/sertifikatRepo");

function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

function ensureEligible(detail) {
  if (!detail) throw httpError(404, "Pendaftaran tidak ditemukan");
  if (detail.status_pembayaran !== "Lunas") throw httpError(400, "Sertifikat hanya bisa diajukan jika pembayaran sudah lunas");
  if (detail.status_kelulusan !== "Lulus") throw httpError(400, "Sertifikat hanya bisa diajukan jika peserta sudah lulus");
}

async function ajukanSaya(idAkun, { id_pendaftaran }) {
  if (!id_pendaftaran) throw httpError(400, "Pendaftaran wajib dipilih");
  return withTransaction(async (conn) => {
    const peserta = await pesertaRepo.findByAkunId(idAkun, conn);
    if (!peserta) throw httpError(404, "Data peserta tidak ditemukan");
    const detail = await pendaftaranRepo.findByIdWithDetail(id_pendaftaran, conn);
    if (!detail) throw httpError(404, "Pendaftaran tidak ditemukan");
    if (Number(detail.id_peserta) !== Number(peserta.id_peserta)) {
      throw httpError(403, "Anda tidak berhak mengajukan sertifikat untuk pendaftaran ini");
    }
    const nilaiRow = await nilaiRepo.findByPendaftaran(id_pendaftaran, conn);
    ensureEligible({ ...detail, status_kelulusan: nilaiRow ? nilaiRow.status_kelulusan : null });
    const existing = await sertifikatRepo.findByPendaftaran(id_pendaftaran, conn);
    if (existing) throw httpError(400, "Pengajuan sertifikat untuk pendaftaran ini sudah ada");
    const id = await sertifikatRepo.createPengajuan(id_pendaftaran, conn);
    return sertifikatRepo.findById(id, conn);
  });
}

async function listSaya(idAkun) {
  const peserta = await pesertaRepo.findByAkunId(idAkun);
  if (!peserta) throw httpError(404, "Data peserta tidak ditemukan");
  return sertifikatRepo.listByPeserta(peserta.id_peserta);
}

async function adminAjukan({ id_pendaftaran }) {
  if (!id_pendaftaran) throw httpError(400, "Pendaftaran wajib dipilih");
  return withTransaction(async (conn) => {
    const detail = await pendaftaranRepo.findByIdWithDetail(id_pendaftaran, conn);
    if (!detail) throw httpError(404, "Pendaftaran tidak ditemukan");
    const nilaiRow = await nilaiRepo.findByPendaftaran(id_pendaftaran, conn);
    ensureEligible({ ...detail, status_kelulusan: nilaiRow ? nilaiRow.status_kelulusan : null });
    const existing = await sertifikatRepo.findByPendaftaran(id_pendaftaran, conn);
    if (existing) throw httpError(400, "Pengajuan sertifikat untuk pendaftaran ini sudah ada");
    const id = await sertifikatRepo.createPengajuan(id_pendaftaran, conn);
    return sertifikatRepo.findById(id, conn);
  });
}

async function listAdmin() {
  return sertifikatRepo.listAll();
}

async function listPimpinan() {
  return sertifikatRepo.listAll();
}

function makeNomor(id) {
  const year = new Date().getFullYear();
  return `CERT-${year}-${String(id).padStart(6, "0")}`;
}

async function keputusanPimpinan(idSertifikat, { status_pengajuan, alasan_penolakan }) {
  if (!["Disetujui", "Ditolak"].includes(status_pengajuan)) {
    throw httpError(400, "Status pengajuan tidak valid");
  }
  const alasan = alasan_penolakan ? String(alasan_penolakan).trim() : "";
  if (status_pengajuan === "Ditolak" && !alasan) {
    throw httpError(400, "Alasan penolakan wajib diisi");
  }
  return withTransaction(async (conn) => {
    const row = await sertifikatRepo.findById(idSertifikat, conn);
    if (!row) throw httpError(404, "Pengajuan sertifikat tidak ditemukan");
    if (row.status_pengajuan !== "Diajukan") {
      throw httpError(400, "Pengajuan sertifikat ini sudah diproses");
    }
    if (status_pengajuan === "Disetujui") {
      await sertifikatRepo.updateKeputusan(
        idSertifikat,
        {
          status_pengajuan: "Disetujui",
          alasan_penolakan: null,
          nomor_sertifikat: makeNomor(row.id_sertifikat),
          tanggal_disetujui: new Date(),
        },
        conn
      );
    } else {
      await sertifikatRepo.updateKeputusan(
        idSertifikat,
        {
          status_pengajuan: "Ditolak",
          alasan_penolakan: alasan,
          nomor_sertifikat: row.nomor_sertifikat || null,
          tanggal_disetujui: null,
        },
        conn
      );
    }
    return sertifikatRepo.findById(idSertifikat, conn);
  });
}

async function getUnduhData(idAkun, idSertifikat) {
  const peserta = await pesertaRepo.findByAkunId(idAkun);
  if (!peserta) throw httpError(404, "Data peserta tidak ditemukan");
  const row = await sertifikatRepo.findById(idSertifikat);
  if (!row) throw httpError(404, "Sertifikat tidak ditemukan");
  if (Number(row.id_peserta) !== Number(peserta.id_peserta)) {
    throw httpError(403, "Anda tidak berhak mengakses sertifikat ini");
  }
  if (row.status_pengajuan !== "Disetujui") {
    throw httpError(400, "Sertifikat hanya bisa diunduh setelah disetujui");
  }
  return row;
}

function streamSertifikatPdf(res, row) {
  const filename = `sertifikat-${row.nomor_sertifikat || row.id_sertifikat}.pdf`;
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);

  const doc = new PDFDocument({ size: "A4", margin: 50, compress: false });
  doc.pipe(res);

  doc.fontSize(20).text("SERTIFIKAT KELULUSAN", { align: "center" });
  doc.moveDown(0.5);
  doc.fontSize(10).text(`Nomor: ${row.nomor_sertifikat || "-"}`, { align: "center" });
  doc.moveDown(1.5);

  doc.fontSize(12).text("Diberikan kepada:", { align: "center" });
  doc.moveDown(0.5);
  doc.fontSize(18).text(row.nama_lengkap || "-", { align: "center", underline: true });
  doc.moveDown(0.5);
  doc.fontSize(11).text(`Email: ${row.email || "-"}`, { align: "center" });
  doc.moveDown(1.5);

  doc.fontSize(12).text("Telah menyelesaikan program:", { align: "center" });
  doc.moveDown(0.3);
  doc.fontSize(16).text(row.nama_program || "-", { align: "center" });
  doc.moveDown(0.3);
  doc.fontSize(11).text(`Kelas: ${row.nama_kelas || "-"}`, { align: "center" });
  doc.moveDown(1);

  doc.fontSize(11).text(`Nilai Akhir: ${row.nilai_akhir ?? "-"}`, { align: "center" });
  doc.text(`Status Kelulusan: ${row.status_kelulusan || "-"}`, { align: "center" });
  doc.moveDown(1.5);

  const tgl = row.tanggal_disetujui ? new Date(row.tanggal_disetujui).toLocaleDateString("id-ID") : "-";
  doc.fontSize(11).text(`Tanggal Disetujui: ${tgl}`, { align: "center" });
  doc.moveDown(2);
  doc.fontSize(10).text("Dokumen ini diterbitkan oleh Sistem Informasi Kursus.", { align: "center" });

  doc.end();
}

module.exports = {
  ajukanSaya,
  listSaya,
  adminAjukan,
  listAdmin,
  listPimpinan,
  keputusanPimpinan,
  getUnduhData,
  streamSertifikatPdf,
};
