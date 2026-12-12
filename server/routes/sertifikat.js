const express = require("express");
const { requireAuth, requireRole } = require("../middleware/auth");
const svc = require("../services/sertifikatService");

const router = express.Router();

router.get("/saya", requireAuth, requireRole("Peserta"), async (req, res) => {
  try {
    const data = await svc.listSaya(req.user.id_akun);
    return res.json({ data });
  } catch (err) {
    return res.status(err.status || 500).json({ message: err.message || "Terjadi kesalahan" });
  }
});

router.post("/saya", requireAuth, requireRole("Peserta"), async (req, res) => {
  try {
    const data = await svc.ajukanSaya(req.user.id_akun, req.body || {});
    return res.status(201).json({ data, message: "Pengajuan sertifikat berhasil dikirim" });
  } catch (err) {
    return res.status(err.status || 500).json({ message: err.message || "Terjadi kesalahan" });
  }
});

router.get("/admin", requireAuth, requireRole("Admin"), async (_req, res) => {
  try {
    const data = await svc.listAdmin();
    return res.json({ data });
  } catch (err) {
    return res.status(err.status || 500).json({ message: err.message || "Terjadi kesalahan" });
  }
});

router.post("/admin", requireAuth, requireRole("Admin"), async (req, res) => {
  try {
    const data = await svc.adminAjukan(req.body || {});
    return res.status(201).json({ data, message: "Pengajuan sertifikat berhasil dibuat" });
  } catch (err) {
    return res.status(err.status || 500).json({ message: err.message || "Terjadi kesalahan" });
  }
});

router.get("/pimpinan", requireAuth, requireRole("Pimpinan"), async (_req, res) => {
  try {
    const data = await svc.listPimpinan();
    return res.json({ data });
  } catch (err) {
    return res.status(err.status || 500).json({ message: err.message || "Terjadi kesalahan" });
  }
});

router.post("/pimpinan/:id/keputusan", requireAuth, requireRole("Pimpinan"), async (req, res) => {
  try {
    const data = await svc.keputusanPimpinan(req.params.id, req.body || {});
    return res.json({ data, message: "Keputusan sertifikat berhasil disimpan" });
  } catch (err) {
    return res.status(err.status || 500).json({ message: err.message || "Terjadi kesalahan" });
  }
});

router.get("/:id/unduh", requireAuth, requireRole("Peserta"), async (req, res) => {
  try {
    const row = await svc.getUnduhData(req.user.id_akun, req.params.id);
    return svc.streamSertifikatPdf(res, row);
  } catch (err) {
    return res.status(err.status || 500).json({ message: err.message || "Terjadi kesalahan" });
  }
});

module.exports = router;
