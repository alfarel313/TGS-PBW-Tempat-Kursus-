const express = require("express");
const path = require("path");
const fs = require("fs");
const { requireAuth, requireRole } = require("../middleware/auth");
const { uploadMateri } = require("../middleware/uploadMateri");
const svc = require("../services/instrukturService");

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

router.get("/kelas", requireAuth, requireRole("Instruktur"), wrap(async (req) => {
  const data = await svc.listKelasSaya(req.user.id_akun);
  return { data };
}));

router.get("/kelas/:idKelas/peserta", requireAuth, requireRole("Instruktur"), wrap(async (req) => {
  const data = await svc.listPesertaKelas(req.user.id_akun, req.params.idKelas);
  return { data };
}));

router.get("/kelas/:idKelas/pertemuan", requireAuth, requireRole("Instruktur"), wrap(async (req) => {
  const data = await svc.listPertemuanKelas(req.user.id_akun, req.params.idKelas);
  return { data };
}));

router.post("/kelas/:idKelas/pertemuan", requireAuth, requireRole("Instruktur"), wrap(async (req) => {
  const data = await svc.createPertemuan(req.user.id_akun, req.params.idKelas, req.body || {});
  return { data, message: "Pertemuan berhasil ditambahkan" };
}));

router.put("/pertemuan/:id", requireAuth, requireRole("Instruktur"), wrap(async (req) => {
  const data = await svc.updatePertemuan(req.user.id_akun, req.params.id, req.body || {});
  return { data, message: "Pertemuan berhasil diperbarui" };
}));

router.delete("/pertemuan/:id", requireAuth, requireRole("Instruktur"), wrap(async (req) => {
  return await svc.deletePertemuan(req.user.id_akun, req.params.id);
}));

function handleMateriUpload(req, res, next) {
  uploadMateri.single("file")(req, res, (err) => {
    if (!err) return next();
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({ message: "Ukuran file materi maksimal 10 MB" });
    }
    return res.status(400).json({ message: err.message || "Gagal mengunggah file materi" });
  });
}

router.post("/pertemuan/:idPertemuan/materi", requireAuth, requireRole("Instruktur"), handleMateriUpload, async (req, res) => {
  try {
    const data = await svc.createMateri(req.user.id_akun, req.params.idPertemuan, req.body || {}, req.file);
    return res.json({ data, message: "Materi berhasil ditambahkan" });
  } catch (err) {
    if (req.file && req.file.path) fs.unlink(req.file.path, () => {});
    return res.status(err.status || 500).json({ message: err.message || "Terjadi kesalahan" });
  }
});

router.put("/materi/:id", requireAuth, requireRole("Instruktur"), handleMateriUpload, async (req, res) => {
  try {
    const data = await svc.updateMateri(req.user.id_akun, req.params.id, req.body || {}, req.file);
    return res.json({ data, message: "Materi berhasil diperbarui" });
  } catch (err) {
    // hapus file baru yang terlanjur diupload kalau update gagal
    if (req.file && req.file.path) fs.unlink(req.file.path, () => {});
    return res.status(err.status || 500).json({ message: err.message || "Terjadi kesalahan" });
  }
});

router.delete("/materi/:id", requireAuth, requireRole("Instruktur"), wrap(async (req) => {
  return await svc.deleteMateri(req.user.id_akun, req.params.id);
}));

// Download/akses file materi (Instruktur pemilik atau Peserta Aktif)
router.get("/materi/file/:filename", requireAuth, wrap(async (req, res) => {
  const filename = path.basename(req.params.filename || "");
  if (!filename) {
    res.status(400).json({ message: "Nama file tidak valid" });
    return undefined;
  }
  await svc.assertCanAccessMateriFile(req.user, filename);
  const filePath = path.join(__dirname, "..", "..", "uploads", "materi", filename);
  res.sendFile(filePath, (err) => {
    if (err && !res.headersSent) res.status(404).json({ message: "File materi tidak ditemukan" });
  });
  return undefined;
}));

module.exports = router;
