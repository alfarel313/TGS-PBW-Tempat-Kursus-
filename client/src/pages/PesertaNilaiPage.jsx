import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listNilaiSaya } from "../api";

export default function PesertaNilaiPage({ akun, onLogout }) {
  const [rows, setRows] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    listNilaiSaya()
      .then((res) => setRows(res.data || []))
      .catch((e) => setError(e.message || "Gagal memuat nilai"));
  }, []);

  return (
    <div className="page dashboard-page">
      <div className="dashboard-shell single">
        <main className="main-panel">
          <div className="topbar">
            <div>
              <p className="hero-eyebrow" style={{ color: "#4f7f93" }}>Peserta</p>
              <h1>Nilai &amp; Kelulusan</h1>
              <p className="muted">Lihat hasil nilai akhir dan status kelulusan Anda. Akun: {akun?.email}</p>
            </div>
            <div className="actions">
              <Link className="btn secondary" to="/peserta">Kembali</Link>
              <button className="secondary" onClick={onLogout}>Logout</button>
            </div>
          </div>

          {error && <div className="alert error">{error}</div>}

          <div className="panel">
            <h2>Hasil Nilai Saya</h2>
            <p className="muted">Status kelulusan ditentukan berdasarkan nilai akhir dan nilai minimal program.</p>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Kelas</th>
                    <th>Program</th>
                    <th>Nilai Minimal</th>
                    <th>Nilai Akhir</th>
                    <th>Status Kelulusan</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.length === 0 && (
                    <tr><td colSpan="5" className="muted">Belum ada nilai.</td></tr>
                  )}
                  {rows.map((r) => (
                    <tr key={r.id_nilai}>
                      <td>{r.nama_kelas}</td>
                      <td>{r.nama_program}</td>
                      <td>{r.nilai_minimal}</td>
                      <td>{r.nilai_akhir}</td>
                      <td><span className="badge">{r.status_kelulusan}</span></td>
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
