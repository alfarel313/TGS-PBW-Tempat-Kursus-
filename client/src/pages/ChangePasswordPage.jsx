import React, { useState } from "react";
import { Link } from "react-router-dom";

function routeForRole(peran) {
  const map = { Admin: "/admin", Pimpinan: "/pimpinan", Instruktur: "/instruktur", Peserta: "/peserta" };
  return map[peran] || "/login";
}

export default function ChangePasswordPage({ akun, onLogout, onSubmit }) {
  const [lama, setLama] = useState("");
  const [baru, setBaru] = useState("");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setMsg("");
    setError("");
    setLoading(true);
    try {
      const res = await onSubmit(lama, baru);
      setMsg(res.message || "Kata sandi berhasil diubah");
      setLama("");
      setBaru("");
    } catch (err) {
      setError(err.message || "Gagal mengganti kata sandi");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page auth-page">
      <div className="card narrow" style={{ width: "min(520px, 100%)" }}>
        <div className="topbar">
          <div>
            <p className="page-eyebrow">Keamanan Akun</p>
            <h1>Ganti Kata Sandi</h1>
            <p className="page-sub">Perbarui kata sandi untuk akun {akun?.email}.</p>
          </div>
          <div className="actions">
            <Link className="btn secondary" to={routeForRole(akun?.peran)}>Kembali</Link>
            <button className="secondary" onClick={onLogout}>Logout</button>
          </div>
        </div>
        <form onSubmit={submit} className="form">
          <label>
            Kata sandi lama
            <input type="password" value={lama} onChange={(e) => setLama(e.target.value)} required />
          </label>
          <label>
            Kata sandi baru
            <input type="password" value={baru} onChange={(e) => setBaru(e.target.value)} required minLength={6} />
          </label>
          {error && <div className="alert error" role="alert">{error}</div>}
          {msg && <div className="alert success">{msg}</div>}
          <button type="submit" disabled={loading}>{loading ? "Menyimpan..." : "Simpan"}</button>
        </form>
      </div>
    </div>
  );
}
