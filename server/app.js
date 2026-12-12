require("dotenv").config();
const express = require("express");
const cookieParser = require("cookie-parser");
const cors = require("cors");
const authRoutes = require("./routes/auth");
const dashboardRoutes = require("./routes/dashboard");
const masterRoutes = require("./routes/master");
const pendaftaranRoutes = require("./routes/pendaftaran");
const pembayaranRoutes = require("./routes/pembayaran");
const instrukturRoutes = require("./routes/instruktur");
const materiRoutes = require("./routes/materi");
const nilaiRoutes = require("./routes/nilai");
const sertifikatRoutes = require("./routes/sertifikat");
const laporanRoutes = require("./routes/laporan");

function createApp() {
  const app = express();
  app.use(express.json());
  app.use(cookieParser());
  app.use(
    cors({
      origin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
      credentials: true,
    })
  );

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.use("/api/auth", authRoutes);
  app.use("/api/dashboard", dashboardRoutes);
  app.use("/api/master", masterRoutes);
  app.use("/api/pendaftaran", pendaftaranRoutes);
  app.use("/api/pembayaran", pembayaranRoutes);
  app.use("/api/instruktur", instrukturRoutes);
  app.use("/api/materi", materiRoutes);
  app.use("/api/nilai", nilaiRoutes);
  app.use("/api/sertifikat", sertifikatRoutes);
  app.use("/api/laporan", laporanRoutes);

  // Handler error sederhana
  app.use((err, _req, res, _next) => {
    const status = err.status || 500;
    res.status(status).json({ message: err.message || "Terjadi kesalahan" });
  });

  return app;
}

module.exports = { createApp };
