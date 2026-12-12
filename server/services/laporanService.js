const PDFDocument = require("pdfkit");
const repo = require("../repositories/laporanRepo");

function parsePeriode(query) {
  const dari = query.dari ? String(query.dari).slice(0, 10) : "";
  const sampai = query.sampai ? String(query.sampai).slice(0, 10) : "";
  return {
    dari: /^\d{4}-\d{2}-\d{2}$/.test(dari) ? dari : "",
    sampai: /^\d{4}-\d{2}-\d{2}$/.test(sampai) ? sampai : "",
  };
}

async function getDashboardSummary() {
  return repo.getSummary();
}

const REPORTS = {
  peserta: { title: "Laporan Peserta", columns: ["id_peserta", "nama_lengkap", "email", "no_hp", "alamat", "tanggal_daftar_akun"], labels: ["ID", "Nama", "Email", "No HP", "Alamat", "Tgl Daftar"] },
  kelas: { title: "Laporan Kelas dan Jadwal", columns: ["id_kelas", "nama_kelas", "nama_program", "nama_instruktur", "jadwal", "jumlah_pendaftar"], labels: ["ID", "Kelas", "Program", "Instruktur", "Jadwal", "Jumlah Pendaftar"] },
  pembayaran: { title: "Laporan Pembayaran", columns: ["id_pembayaran", "tanggal_bayar", "nama_peserta", "nama_kelas", "metode", "jumlah", "status_verifikasi", "status_pembayaran"], labels: ["ID", "Tanggal", "Peserta", "Kelas", "Metode", "Jumlah", "Verifikasi", "Status Bayar"] },
  nilai: { title: "Laporan Nilai dan Kelulusan", columns: ["id_nilai", "nama_peserta", "nama_kelas", "nama_program", "nilai_akhir", "nilai_minimal", "status_kelulusan", "status_pembayaran"], labels: ["ID", "Peserta", "Kelas", "Program", "Nilai", "Min", "Kelulusan", "Pembayaran"] },
  sertifikat: { title: "Laporan Sertifikat", columns: ["id_sertifikat", "nomor_sertifikat", "nama_peserta", "nama_kelas", "status_pengajuan", "tanggal_pengajuan", "tanggal_disetujui"], labels: ["ID", "Nomor", "Peserta", "Kelas", "Status", "Tgl Ajukan", "Tgl Setuju"] },
};

async function getReportData(jenis, periode) {
  if (jenis === "peserta") return repo.reportPeserta(periode);
  if (jenis === "kelas") return repo.reportKelas(periode);
  if (jenis === "pembayaran") return repo.reportPembayaran(periode);
  if (jenis === "nilai") return repo.reportNilai(periode);
  if (jenis === "sertifikat") return repo.reportSertifikat(periode);
  const err = new Error("Jenis laporan tidak dikenal");
  err.status = 400;
  throw err;
}

async function fetchReport(jenis, query) {
  const periode = parsePeriode(query || {});
  const meta = REPORTS[jenis];
  if (!meta) {
    const err = new Error("Jenis laporan tidak dikenal");
    err.status = 400;
    throw err;
  }
  const rows = await getReportData(jenis, periode);
  return { jenis, ...meta, periode, rows };
}

function streamReportPdf(res, report) {
  const filename = `laporan-${report.jenis}.pdf`;
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);

  const doc = new PDFDocument({ size: "A4", layout: "landscape", margin: 36, compress: false });
  doc.pipe(res);

  doc.fontSize(16).text(report.title, { align: "center" });
  const periodeText = (report.periode.dari || report.periode.sampai)
    ? `Periode: ${report.periode.dari || "-"} s/d ${report.periode.sampai || "-"}`
    : "Periode: Semua";
  doc.moveDown(0.3);
  doc.fontSize(10).text(periodeText, { align: "center" });
  doc.text(`Dicetak: ${new Date().toLocaleString("id-ID")}`, { align: "center" });
  doc.moveDown(1);

  const cols = report.columns;
  const labels = report.labels;
  const pageWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
  const colWidth = pageWidth / cols.length;
  const startX = doc.page.margins.left;

  function drawRow(values, opts) {
    const y = doc.y;
    const fontSize = opts.header ? 9 : 8;
    doc.fontSize(fontSize);
    const height = opts.header ? 18 : 16;
    if (y + height > doc.page.height - doc.page.margins.bottom) {
      doc.addPage();
      drawRow(labels, { header: true });
    }
    const rowY = doc.y;
    if (opts.header) {
      doc.rect(startX, rowY - 2, pageWidth, height).fillAndStroke("#e8f0f4", "#cccccc");
      doc.fillColor("#000");
    }
    values.forEach((v, i) => {
      const text = v === null || v === undefined ? "-" : String(v);
      doc.fillColor("#000").text(text, startX + i * colWidth + 3, rowY + 2, { width: colWidth - 6, height: height - 4, ellipsis: true });
    });
    doc.y = rowY + height;
    if (!opts.header) {
      doc.moveTo(startX, doc.y).lineTo(startX + pageWidth, doc.y).strokeColor("#dddddd").stroke();
    }
  }

  drawRow(labels, { header: true });
  if (!report.rows.length) {
    doc.moveDown(0.5);
    doc.fontSize(10).fillColor("#000").text("Tidak ada data untuk periode ini.", startX, doc.y);
  } else {
    report.rows.forEach((r) => drawRow(cols.map((c) => r[c]), { header: false }));
  }

  doc.end();
}

module.exports = { getDashboardSummary, fetchReport, streamReportPdf, REPORTS };
