import React, { useState } from "react";
import { Link } from "react-router-dom";

export default function LoginPage({ onLogin }) {
  const [email, setEmail] = useState("");
  const [kataSandi, setKataSandi] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await onLogin(email, kataSandi);
    } catch (err) {
      setError(err.message || "Gagal login");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page">
      <div className="card narrow">
        <h1>Sistem Informasi Kursus</h1>
        <p className="muted">Masuk sesuai peran Anda.</p>
        <form onSubmit={submit} className="form">
          <label>
            Email
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@kursus.local"
              required
            />
          </label>
          <label>
            Kata sandi
            <input
              type="password"
              value={kataSandi}
              onChange={(e) => setKataSandi(e.target.value)}
              placeholder="Kata sandi"
              required
            />
          </label>
          {error && <div className="alert error" role="alert">{error}</div>}
          <button type="submit" disabled={loading}>
            {loading ? "Memproses..." : "Login"}
          </button>
        </form>
        <div className="hint">
          Belum punya akun? <Link to="/register">Registrasi peserta</Link>
          <div style={{ marginTop: 10 }}><strong>Akun demo:</strong></div>
          <div>admin@kursus.local / password123</div>
          <div>pimpinan@kursus.local / password123</div>
          <div>instruktur@kursus.local / password123</div>
          <div>peserta@kursus.local / password123</div>
        </div>
      </div>
    </div>
  );
}
