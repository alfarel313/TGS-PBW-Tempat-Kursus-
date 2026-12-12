const express = require("express");
const { requireAuth, requireRole } = require("../middleware/auth");
const svc = require("../services/masterService");

const router = express.Router();

router.use(requireAuth, requireRole("Admin"));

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

// Programs
router.get("/programs", wrap(async () => ({ data: await svc.listPrograms() })));
router.post("/programs", wrap(async (req) => ({ data: await svc.createProgram(req.body || {}) })));
router.put("/programs/:id", wrap(async (req) => ({ data: await svc.updateProgram(req.params.id, req.body || {}) })));
router.delete("/programs/:id", wrap(async (req) => await svc.deleteProgram(req.params.id)));

// Instruktur
router.get("/instruktur", wrap(async () => ({ data: await svc.listInstruktur() })));
router.post("/instruktur", wrap(async (req) => ({ data: await svc.createInstruktur(req.body || {}) })));
router.put("/instruktur/:id", wrap(async (req) => ({ data: await svc.updateInstruktur(req.params.id, req.body || {}) })));
router.delete("/instruktur/:id", wrap(async (req) => await svc.deleteInstruktur(req.params.id)));

// Peserta
router.get("/peserta", wrap(async () => ({ data: await svc.listPeserta() })));
router.post("/peserta", wrap(async (req) => ({ data: await svc.createPeserta(req.body || {}) })));
router.put("/peserta/:id", wrap(async (req) => ({ data: await svc.updatePeserta(req.params.id, req.body || {}) })));
router.delete("/peserta/:id", wrap(async (req) => await svc.deletePeserta(req.params.id)));

// Kelas
router.get("/kelas", wrap(async () => ({ data: await svc.listKelas() })));
router.post("/kelas", wrap(async (req) => ({ data: await svc.createKelas(req.body || {}) })));
router.put("/kelas/:id", wrap(async (req) => ({ data: await svc.updateKelas(req.params.id, req.body || {}) })));
router.delete("/kelas/:id", wrap(async (req) => await svc.deleteKelas(req.params.id)));


// Reset password akun
router.post("/akun/:id/reset-password", wrap(async (req) => await svc.resetPasswordAkun(req.params.id, (req.body || {}).kata_sandi_baru)));
module.exports = router;
