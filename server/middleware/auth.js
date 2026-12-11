const { verifyToken } = require("../services/authService");

function requireAuth(req, res, next) {
  const token = req.cookies && req.cookies.token;
  if (!token) {
    return res.status(401).json({ message: "Anda harus login" });
  }
  try {
    const payload = verifyToken(token);
    req.user = payload;
    return next();
  } catch {
    return res.status(401).json({ message: "Sesi tidak valid, silakan login lagi" });
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: "Anda harus login" });
    }
    if (!roles.includes(req.user.peran)) {
      return res.status(403).json({ message: "Anda tidak memiliki akses ke halaman ini" });
    }
    return next();
  };
}

module.exports = { requireAuth, requireRole };
