const express = require("express");
const path = require("path");
const fs = require("fs");
const { requireAuth, requireRole } = require("../middleware/auth");
const { uploadBukti } = require("../middleware/upload");
const svc = require("../services/pembayaranService");

const router = express.Router();

function wrap(fn) {
  return async (req, res) => {
    try {
      const result = await fn(req, res);
      if (result !== undefined) res.json(result);
    } catch (err) {
      res.status(err.status || 500).json({ message: err.message || "Terjadi kesalahan" });
    }
  };
}

// Peserta: riwayat pembayaran milik sendiri
router.get("/saya", requireAuth, requireRole("Peserta"), wrap(async (req) => {
  const data = await svc.listPembayaranSaya(req.user.id_akun);
  return { data };
}));

// Peserta: upload bukti transfer
router.post(
  "/transfer",
  requireAuth,
  requireRole("Peserta"),
  (req, res, next) => {
    uploadBukti.single("bukti_transfer")(req, res, (err) => {
      if (!err) return next();
      if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({ message: "Ukuran bukti transfer maksimal 2 MB" });
      }
      return res.status(400).json({ message: err.message || "Gagal mengunggah bukti transfer" });
    });
  },
  async (req, res) => {
    try {
      const data = await svc.uploadBuktiTransfer(req.user.id_akun, req.body || {}, req.file);
      return res.json({ data, message: "Bukti transfer berhasil dikirim dan menunggu verifikasi" });
    } catch (err) {
      if (req.file && req.file.path) {
        fs.unlink(req.file.path, () => {});
      }
      return res.status(err.status || 500).json({ message: err.message || "Terjadi kesalahan" });
    }
  }
);

// Admin: daftar transfer menunggu verifikasi
router.get("/admin/pending", requireAuth, requireRole("Admin"), wrap(async () => {
  const data = await svc.listPendingTransfer();
  return { data };
}));

// Admin: daftar semua pendaftaran (untuk pilih saat catat tunai)
router.get("/admin/pendaftaran", requireAuth, requireRole("Admin"), wrap(async () => {
  const data = await svc.listPendaftaranAdmin();
  return { data };
}));

// Admin: verifikasi / tolak transfer
router.post("/admin/:id/verifikasi", requireAuth, requireRole("Admin"), wrap(async (req) => {
  const data = await svc.verifikasiTransfer(req.params.id, req.body || {});
  return { data, message: "Status verifikasi pembayaran diperbarui" };
}));

// Admin: catat pembayaran tunai
router.post("/admin/tunai", requireAuth, requireRole("Admin"), wrap(async (req) => {
  const data = await svc.catatTunai(req.body || {});
  return { data, message: "Pembayaran tunai berhasil dicatat" };
}));

// Akses bukti transfer (Admin atau pemilik Peserta)
router.get("/bukti/:filename", requireAuth, wrap(async (req, res) => {
  const filename = path.basename(req.params.filename || "");
  if (!filename) {
    res.status(400).json({ message: "Nama file tidak valid" });
    return undefined;
  }
  await svc.assertCanAccessBukti(req.user, filename);
  const filePath = path.join(__dirname, "..", "..", "uploads", "bukti", filename);
  res.sendFile(filePath, (err) => {
    if (err && !res.headersSent) res.status(404).json({ message: "Bukti tidak ditemukan" });
  });
  return undefined;
}));

module.exports = router;
