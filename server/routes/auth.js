const express = require("express");
const authService = require("../services/authService");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

const cookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: false,
  maxAge: 24 * 60 * 60 * 1000,
};


router.post("/register", async (req, res) => {
  try {
    const result = await authService.registerPeserta(req.body || {});
    return res.status(201).json(result);
  } catch (err) {
    return res.status(err.status || 500).json({ message: err.message || "Terjadi kesalahan" });
  }
});
router.post("/login", async (req, res) => {
  try {
    const { email, kata_sandi } = req.body || {};
    const result = await authService.login(email, kata_sandi);
    res.cookie("token", result.token, cookieOptions);
    return res.json({ akun: result.akun });
  } catch (err) {
    return res.status(err.status || 500).json({ message: err.message || "Terjadi kesalahan" });
  }
});

router.post("/logout", (_req, res) => {
  res.clearCookie("token", { httpOnly: true, sameSite: "lax", secure: false });
  return res.json({ message: "Logout berhasil" });
});

router.get("/me", requireAuth, async (req, res) => {
  try {
    const akun = await authService.getMe(req.user.id_akun);
    return res.json({ akun });
  } catch (err) {
    return res.status(err.status || 500).json({ message: err.message || "Terjadi kesalahan" });
  }
});

router.post("/change-password", requireAuth, async (req, res) => {
  try {
    const { kata_sandi_lama, kata_sandi_baru } = req.body || {};
    const result = await authService.changePassword(
      req.user.id_akun,
      kata_sandi_lama,
      kata_sandi_baru
    );
    return res.json(result);
  } catch (err) {
    return res.status(err.status || 500).json({ message: err.message || "Terjadi kesalahan" });
  }
});

module.exports = router;
