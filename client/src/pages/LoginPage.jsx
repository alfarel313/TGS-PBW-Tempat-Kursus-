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
    <div className="page auth-page">
      <div className="auth-shell">
        <aside className="auth-aside" aria-label="Informasi aplikasi">
          <div className="auth-brand">
            <div className="auth-brand-mark" aria-hidden="true">SI</div>
            <div>
              <div className="auth-brand-title">Kursus</div>
              <div className="auth-brand-sub">Sistem Informasi Kursus</div>
            </div>
          </div>

          <div className="auth-aside-body">
            <p className="auth-eyebrow">Platform Pembelajaran</p>
            <h2>Kelola perjalanan belajar dalam satu tempat.</h2>
            <p>
              Dari pendaftaran, pembayaran, materi, hingga sertifikat. Semua terhubung untuk
              peserta, instruktur, admin, dan pimpinan.
            </p>
            <ul className="auth-features">
              <li><span className="auth-feature-dot" aria-hidden="true"></span><span>Pendaftaran kelas yang jelas dan terpantau</span></li>
              <li><span className="auth-feature-dot" aria-hidden="true"></span><span>Pembayaran, nilai, dan sertifikat dalam satu alur</span></li>
              <li><span className="auth-feature-dot" aria-hidden="true"></span><span>Akses aman sesuai peran pengguna</span></li>
            </ul>
          </div>

          <div className="auth-aside-foot">© {new Date().getFullYear()} Sistem Informasi Kursus</div>
        </aside>

        <main className="auth-main">
          <div className="auth-main-inner">
            <div className="auth-main-header">
              <h1>Masuk ke akun Anda</h1>
              <p className="muted">Gunakan email dan kata sandi yang terdaftar.</p>
            </div>

            <form onSubmit={submit} className="form auth-form">
              <label>
                Email
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@kursus.local"
                  autoComplete="email"
                  required
                />
              </label>
              <label>
                Kata sandi
                <input
                  type="password"
                  value={kataSandi}
                  onChange={(e) => setKataSandi(e.target.value)}
                  placeholder="Masukkan kata sandi"
                  autoComplete="current-password"
                  required
                />
              </label>
              {error && <div className="alert error" role="alert">{error}</div>}
              <button type="submit" disabled={loading}>
                {loading ? "Memproses..." : "Masuk"}
              </button>
            </form>

            <div className="auth-footer">
              Belum punya akun? <Link to="/register">Daftar sebagai peserta</Link>
              <div className="auth-demo">
                <strong>Akun demo</strong>
                <div><code>admin@kursus.local</code> / password123</div>
                <div><code>pimpinan@kursus.local</code> / password123</div>
                <div><code>instruktur@kursus.local</code> / password123</div>
                <div><code>peserta@kursus.local</code> / password123</div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
