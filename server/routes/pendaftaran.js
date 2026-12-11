const express = require("express");
const { requireAuth, requireRole } = require("../middleware/auth");
const svc = require("../services/pendaftaranService");

const router = express.Router();

router.get("/kelas", async (_req, res) => {
  try {
    const data = await svc.listKelasTersedia();
    return res.json({ data });
  } catch (err) {
    return res.status(err.status || 500).json({ message: err.message || "Terjadi kesalahan" });
  }
});

router.get("/saya", requireAuth, requireRole("Peserta"), async (req, res) => {
  try {
    const data = await svc.listPendaftaranSaya(req.user.id_akun);
    return res.json({ data });
  } catch (err) {
    return res.status(err.status || 500).json({ message: err.message || "Terjadi kesalahan" });
  }
});

router.post("/", requireAuth, requireRole("Peserta"), async (req, res) => {
  try {
    const { id_kelas } = req.body || {};
    const data = await svc.daftarKelas(req.user.id_akun, id_kelas);
    return res.status(201).json({ data });
  } catch (err) {
    return res.status(err.status || 500).json({ message: err.message || "Terjadi kesalahan" });
  }
});

// Admin: daftar peserta manual (tanpa form peserta)
router.post("/admin/manual", requireAuth, requireRole("Admin"), async (req, res) => {
  try {
    const { id_peserta, id_kelas } = req.body || {};
    const data = await svc.adminDaftarkanPeserta({ id_peserta, id_kelas });
    return res.status(201).json({ data, message: "Peserta berhasil didaftarkan ke kelas" });
  } catch (err) {
    return res.status(err.status || 500).json({ message: err.message || "Terjadi kesalahan" });
  }
});

// Peserta: data kartu peserta (hanya jika pendaftaran Aktif)
router.get("/:id/kartu", requireAuth, requireRole("Peserta"), async (req, res) => {
  try {
    const data = await svc.getKartuPeserta(req.user.id_akun, req.params.id);
    return res.json(data);
  } catch (err) {
    return res.status(err.status || 500).json({ message: err.message || "Terjadi kesalahan" });
  }
});

module.exports = router;
