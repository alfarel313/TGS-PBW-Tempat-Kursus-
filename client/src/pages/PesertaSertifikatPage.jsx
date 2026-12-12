import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listSertifikatSaya, ajukanSertifikat, listNilaiSaya, unduhSertifikatUrl } from "../api";

export default function PesertaSertifikatPage({ akun, onLogout }) {
  const [rows, setRows] = useState([]);
  const [nilai, setNilai] = useState([]);
  const [idPendaftaran, setIdPendaftaran] = useState("");
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);

  async function load() {
    const [s, n] = await Promise.all([listSertifikatSaya(), listNilaiSaya()]);
    setRows(s.data || []);
    setNilai(n.data || []);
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
      const res = await ajukanSertifikat(Number(idPendaftaran));
      setMsg(res.message || "Pengajuan berhasil");
      setIdPendaftaran("");
      await load();
    } catch (e2) {
      setError(e2.message || "Gagal mengajukan sertifikat");
    } finally {
      setLoading(false);
    }
  }

  const sudahDiajukan = new Set(rows.map((r) => r.id_pendaftaran));
  const eligible = nilai.filter((n) => n.status_kelulusan === "Lulus" && n.status_pembayaran === "Lunas" && !sudahDiajukan.has(n.id_pendaftaran));

  return (
    <div className="page dashboard-page">
      <div className="dashboard-shell single">
        <main className="main-panel">
          <div className="topbar">
            <div>
              <p className="hero-eyebrow" style={{ color: "#4f7f93" }}>Peserta</p>
              <h1>Sertifikat</h1>
              <p className="muted">Ajukan sertifikat untuk kelas yang sudah lulus dan lunas. Akun: {akun?.email}</p>
            </div>
            <div className="actions">
              <Link className="btn secondary" to="/peserta">Kembali</Link>
              <button className="secondary" onClick={onLogout}>Logout</button>
            </div>
          </div>

          {error && <div className="alert error">{error}</div>}
          {msg && <div className="alert success">{msg}</div>}

          <div className="panel">
            <h2>Ajukan Sertifikat</h2>
            <p className="muted">Hanya pendaftaran yang lulus dan lunas yang bisa diajukan.</p>
            <form onSubmit={handleAjukan} className="form" style={{ maxWidth: 640 }}>
              <label>
                Pendaftaran yang memenuhi syarat
                <select value={idPendaftaran} onChange={(e) => setIdPendaftaran(e.target.value)} required>
                  <option value="">Pilih pendaftaran</option>
                  {eligible.map((n) => (
                    <option key={n.id_pendaftaran} value={n.id_pendaftaran}>
                      #{n.id_pendaftaran} - {n.nama_kelas} ({n.nama_program}) - Nilai {n.nilai_akhir}
                    </option>
                  ))}
                </select>
              </label>
              {eligible.length === 0 && <p className="muted">Tidak ada pendaftaran yang memenuhi syarat saat ini.</p>}
              <div className="actions">
                <button type="submit" disabled={loading || !idPendaftaran}>{loading ? "Mengirim..." : "Ajukan Sertifikat"}</button>
              </div>
            </form>
          </div>

          <div className="panel">
            <h2>Status Pengajuan Saya</h2>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Kelas</th>
                    <th>Program</th>
                    <th>Nomor Sertifikat</th>
                    <th>Status</th>
                    <th>Alasan Penolakan</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.length === 0 && <tr><td colSpan="6" className="muted">Belum ada pengajuan sertifikat.</td></tr>}
                  {rows.map((r) => (
                    <tr key={r.id_sertifikat}>
                      <td>{r.nama_kelas}</td>
                      <td>{r.nama_program}</td>
                      <td>{r.nomor_sertifikat || "-"}</td>
                      <td><span className="badge">{r.status_pengajuan}</span></td>
                      <td>{r.alasan_penolakan || "-"}</td>
                      <td>
                        {r.status_pengajuan === "Disetujui" ? (
                          <a className="btn small" href={unduhSertifikatUrl(r.id_sertifikat)} target="_blank" rel="noreferrer">Unduh PDF</a>
                        ) : "-"}
                      </td>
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
