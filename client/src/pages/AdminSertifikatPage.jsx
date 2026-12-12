import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listSertifikatAdmin, adminAjukanSertifikat, adminListPendaftaran } from "../api";

export default function AdminSertifikatPage({ akun, onLogout }) {
  const [rows, setRows] = useState([]);
  const [pendaftaran, setPendaftaran] = useState([]);
  const [idPendaftaran, setIdPendaftaran] = useState("");
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);

  async function load() {
    const [s, p] = await Promise.all([listSertifikatAdmin(), adminListPendaftaran()]);
    setRows(s.data || []);
    setPendaftaran(p.data || []);
  }

  useEffect(() => {
    load().catch((e) => setError(e.message || "Gagal memuat data sertifikat"));
  }, []);

  async function handleAjukan(e) {
    e.preventDefault();
    setError("");
    setMsg("");
    setLoading(true);
    try {
      const res = await adminAjukanSertifikat(Number(idPendaftaran));
      setMsg(res.message || "Pengajuan berhasil dibuat");
      setIdPendaftaran("");
      await load();
    } catch (e2) {
      setError(e2.message || "Gagal membuat pengajuan");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page dashboard-page">
      <div className="dashboard-shell single">
        <main className="main-panel">
          <div className="topbar">
            <div>
              <p className="hero-eyebrow" style={{ color: "#4f7f93" }}>Admin</p>
              <h1>Sertifikat</h1>
              <p className="muted">Buat pengajuan manual dan pantau status persetujuan. Akun: {akun?.email}</p>
            </div>
            <div className="actions">
              <Link className="btn secondary" to="/admin">Kembali</Link>
              <button className="secondary" onClick={onLogout}>Logout</button>
            </div>
          </div>

          {error && <div className="alert error">{error}</div>}
          {msg && <div className="alert success">{msg}</div>}

          <div className="panel">
            <h2>Pengajuan Manual</h2>
            <p className="muted">Buat pengajuan untuk pendaftaran yang sudah lulus dan lunas.</p>
            <form onSubmit={handleAjukan} className="form" style={{ maxWidth: 720 }}>
              <label>
                Pendaftaran
                <select value={idPendaftaran} onChange={(e) => setIdPendaftaran(e.target.value)} required>
                  <option value="">Pilih pendaftaran</option>
                  {pendaftaran.map((p) => (
                    <option key={p.id_pendaftaran} value={p.id_pendaftaran}>
                      #{p.id_pendaftaran} - {p.nama_peserta} - {p.nama_kelas} ({p.status_pembayaran})
                    </option>
                  ))}
                </select>
              </label>
              <div className="actions">
                <button type="submit" disabled={loading || !idPendaftaran}>{loading ? "Menyimpan..." : "Buat Pengajuan"}</button>
              </div>
            </form>
          </div>

          <div className="panel">
            <h2>Daftar Pengajuan Sertifikat</h2>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Peserta</th>
                    <th>Kelas</th>
                    <th>Program</th>
                    <th>Status</th>
                    <th>Nomor</th>
                    <th>Alasan Penolakan</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.length === 0 && <tr><td colSpan="7" className="muted">Belum ada pengajuan.</td></tr>}
                  {rows.map((r) => (
                    <tr key={r.id_sertifikat}>
                      <td>{r.id_sertifikat}</td>
                      <td>{r.nama_peserta}<div className="muted" style={{ fontSize: 12 }}>{r.email}</div></td>
                      <td>{r.nama_kelas}</td>
                      <td>{r.nama_program}</td>
                      <td><span className="badge">{r.status_pengajuan}</span></td>
                      <td>{r.nomor_sertifikat || "-"}</td>
                      <td>{r.alasan_penolakan || "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
