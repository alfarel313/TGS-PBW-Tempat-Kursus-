import React, { useState } from "react";
import { Link } from "react-router-dom";
import { register } from "../api";

export default function RegisterPage() {
  const [form, setForm] = useState({ nama_lengkap: "", email: "", no_hp: "", alamat: "", kata_sandi: "" });
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const [loading, setLoading] = useState(false);

  function onChange(e) {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  }

  async function submit(e) {
    e.preventDefault();
    setError("");
    setOk("");
    setLoading(true);
    try {
      const res = await register(form);
      setOk(res.message || "Registrasi berhasil.");
      setForm({ nama_lengkap: "", email: "", no_hp: "", alamat: "", kata_sandi: "" });
    } catch (err) {
      setError(err.message || "Gagal registrasi");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page auth-page">
      <div className="auth-shell">
        <aside className="auth-aside" aria-label="Informasi pendaftaran">
          <div className="auth-brand">
            <div className="auth-brand-mark" aria-hidden="true">SI</div>
            <div>
              <div className="auth-brand-title">Kursus</div>
              <div className="auth-brand-sub">Sistem Informasi Kursus</div>
            </div>
          </div>

          <div className="auth-aside-body">
            <p className="auth-eyebrow">Mulai Belajar</p>
            <h2>Buat akun peserta Anda.</h2>
            <p>
              Daftar sekali untuk mengakses kelas, mengirim pembayaran, melihat nilai,
              dan mengajukan sertifikat kelulusan.
            </p>
            <ul className="auth-features">
              <li><span className="auth-feature-dot" aria-hidden="true"></span><span>Pilih kelas yang sesuai jadwal Anda</span></li>
              <li><span className="auth-feature-dot" aria-hidden="true"></span><span>Pantau status pendaftaran dan pembayaran</span></li>
              <li><span className="auth-feature-dot" aria-hidden="true"></span><span>Akses materi dan sertifikat secara digital</span></li>
            </ul>
          </div>

          <div className="auth-aside-foot">Sudah terdaftar? Masuk untuk melanjutkan.</div>
        </aside>

        <main className="auth-main">
          <div className="auth-main-inner">
            <div className="auth-main-header">
              <h1>Registrasi Peserta</h1>
              <p className="muted">Lengkapi data di bawah untuk membuat akun.</p>
            </div>

            <form onSubmit={submit} className="form auth-form">
              <label>Nama lengkap<input name="nama_lengkap" value={form.nama_lengkap} onChange={onChange} placeholder="Nama lengkap Anda" autoComplete="name" required /></label>
              <label>Email<input name="email" type="email" value={form.email} onChange={onChange} placeholder="nama@email.com" autoComplete="email" required /></label>
              <label>No. HP<input name="no_hp" value={form.no_hp} onChange={onChange} placeholder="08xxxxxxxxxx" autoComplete="tel" /></label>
              <label>Alamat<input name="alamat" value={form.alamat} onChange={onChange} placeholder="Alamat (opsional)" autoComplete="street-address" /></label>
              <label>
                Kata sandi
                <input name="kata_sandi" type="password" value={form.kata_sandi} onChange={onChange} placeholder="Minimal 6 karakter" autoComplete="new-password" required minLength={6} />
              </label>
              {error && <div className="alert error" role="alert">{error}</div>}
              {ok && <div className="alert success">{ok} <Link to="/login">Login sekarang</Link></div>}
              <button type="submit" disabled={loading}>{loading ? "Memproses..." : "Buat akun"}</button>
            </form>

            <div className="auth-footer">
              Sudah punya akun? <Link to="/login">Masuk</Link>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
