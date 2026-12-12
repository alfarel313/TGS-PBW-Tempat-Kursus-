const express = require("express");
const { requireAuth, requireRole } = require("../middleware/auth");
const svc = require("../services/laporanService");

const router = express.Router();

router.get("/summary", requireAuth, requireRole("Pimpinan"), async (_req, res) => {
  try {
    const data = await svc.getDashboardSummary();
    return res.json({ data });
  } catch (err) {
    return res.status(err.status || 500).json({ message: err.message || "Terjadi kesalahan" });
  }
});

router.get("/:jenis", requireAuth, requireRole("Pimpinan"), async (req, res) => {
  try {
    const report = await svc.fetchReport(req.params.jenis, req.query || {});
    return res.json(report);
  } catch (err) {
    return res.status(err.status || 500).json({ message: err.message || "Terjadi kesalahan" });
  }
});

router.get("/:jenis/pdf", requireAuth, requireRole("Pimpinan"), async (req, res) => {
  try {
    const report = await svc.fetchReport(req.params.jenis, req.query || {});
    return svc.streamReportPdf(res, report);
  } catch (err) {
    return res.status(err.status || 500).json({ message: err.message || "Terjadi kesalahan" });
  }
});

module.exports = router;
