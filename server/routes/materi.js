const express = require("express");
const { requireAuth, requireRole } = require("../middleware/auth");
const svc = require("../services/instrukturService");

const router = express.Router();

// Peserta: lihat materi kelas (hanya jika pendaftaran Aktif)
router.get("/kelas/:idKelas", requireAuth, requireRole("Peserta"), async (req, res) => {
  try {
    const data = await svc.listMateriForPeserta(req.user.id_akun, req.params.idKelas);
    return res.json({ data });
  } catch (err) {
    return res.status(err.status || 500).json({ message: err.message || "Terjadi kesalahan" });
  }
});

module.exports = router;
