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
    <div className="page">
      <div className="card narrow">
        <h1>Registrasi Peserta</h1>
        <p className="muted">Buat akun untuk mendaftar kelas kursus.</p>
        <form onSubmit={submit} className="form">
          <label>Nama lengkap<input name="nama_lengkap" value={form.nama_lengkap} onChange={onChange} required /></label>
          <label>Email<input name="email" type="email" value={form.email} onChange={onChange} required /></label>
          <label>No HP<input name="no_hp" value={form.no_hp} onChange={onChange} /></label>
          <label>Alamat<input name="alamat" value={form.alamat} onChange={onChange} /></label>
          <label>Kata sandi<input name="kata_sandi" type="password" value={form.kata_sandi} onChange={onChange} required minLength={6} /></label>
          {error && <div className="alert error" role="alert">{error}</div>}
          {ok && <div className="alert success">{ok} <Link to="/login">Login sekarang</Link></div>}
          <button type="submit" disabled={loading}>{loading ? "Memproses..." : "Daftar"}</button>
        </form>
        <div className="hint">
          Sudah punya akun? <Link to="/login">Login</Link>
        </div>
      </div>
    </div>
  );
}
