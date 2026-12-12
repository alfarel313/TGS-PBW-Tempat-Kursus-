const express = require("express");
const { requireAuth, requireRole } = require("../middleware/auth");
const laporanService = require("../services/laporanService");

const router = express.Router();

router.get("/admin", requireAuth, requireRole("Admin"), (_req, res) => {
  res.json({ area: "admin", message: "Dashboard Admin" });
});

router.get("/instruktur", requireAuth, requireRole("Instruktur"), (_req, res) => {
  res.json({ area: "instruktur", message: "Dashboard Instruktur" });
});

router.get("/peserta", requireAuth, requireRole("Peserta"), (_req, res) => {
  res.json({ area: "peserta", message: "Dashboard Peserta" });
});

router.get("/pimpinan", requireAuth, requireRole("Pimpinan"), async (_req, res) => {
  try {
    const summary = await laporanService.getDashboardSummary();
    res.json({ area: "pimpinan", message: "Dashboard Pimpinan", summary });
  } catch (err) {
    res.status(err.status || 500).json({ message: err.message || "Terjadi kesalahan" });
  }
});

module.exports = router;
