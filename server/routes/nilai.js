const express = require("express");
const { requireAuth, requireRole } = require("../middleware/auth");
const svc = require("../services/nilaiService");

const router = express.Router();

router.get("/instruktur/kelas/:idKelas", requireAuth, requireRole("Instruktur"), async (req, res) => {
  try {
    const data = await svc.listNilaiKelas(req.user.id_akun, req.params.idKelas);
    return res.json(data);
  } catch (err) {
    return res.status(err.status || 500).json({ message: err.message || "Terjadi kesalahan" });
  }
});

router.post("/instruktur", requireAuth, requireRole("Instruktur"), async (req, res) => {
  try {
    const data = await svc.inputNilai(req.user.id_akun, req.body || {});
    return res.json({ data, message: "Nilai berhasil disimpan" });
  } catch (err) {
    return res.status(err.status || 500).json({ message: err.message || "Terjadi kesalahan" });
  }
});

router.get("/saya", requireAuth, requireRole("Peserta"), async (req, res) => {
  try {
    const data = await svc.listNilaiSaya(req.user.id_akun);
    return res.json({ data });
  } catch (err) {
    return res.status(err.status || 500).json({ message: err.message || "Terjadi kesalahan" });
  }
});

module.exports = router;
