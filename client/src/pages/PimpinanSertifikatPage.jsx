import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listSertifikatPimpinan, keputusanSertifikat } from "../api";

export default function PimpinanSertifikatPage({ akun, onLogout }) {
  const [rows, setRows] = useState([]);
  const [alasan, setAlasan] = useState({});
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");

  async function load() {
    const res = await listSertifikatPimpinan();
    setRows(res.data || []);
  }

  useEffect(() => {
    load().catch((e) => setError(e.message || "Gagal memuat data sertifikat"));
  }, []);

  async function handleKeputusan(id, status_pengajuan) {
    setError("");
    setMsg("");
    try {
      const body = { status_pengajuan };
      if (status_pengajuan === "Ditolak") body.alasan_penolakan = alasan[id] || "";
      const res = await keputusanSertifikat(id, body);
      setMsg(res.message || "Berhasil");
      await load();
    } catch (e) {
      setError(e.message || "Gagal menyimpan keputusan");
    }
  }

  return (
    <div className="page dashboard-page">
      <div className="dashboard-shell single">
        <main className="main-panel">
          <div className="topbar">
            <div>
              <p className="hero-eyebrow" style={{ color: "#4f7f93" }}>Pimpinan</p>
              <h1>Persetujuan Sertifikat</h1>
              <p className="muted">Setujui atau tolak pengajuan sertifikat. Akun: {akun?.email}</p>
            </div>
            <div className="actions">
              <Link className="btn secondary" to="/pimpinan">Kembali</Link>
              <button className="secondary" onClick={onLogout}>Logout</button>
            </div>
          </div>

          {error && <div className="alert error">{error}</div>}
          {msg && <div className="alert success">{msg}</div>}

          <div className="panel">
            <h2>Daftar Pengajuan</h2>
            <p className="muted">Penolakan wajib disertai alasan.</p>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Peserta</th>
                    <th>Kelas / Program</th>
                    <th>Nilai</th>
                    <th>Status</th>
                    <th>Alasan Penolakan</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.length === 0 && <tr><td colSpan="6" className="muted">Belum ada pengajuan.</td></tr>}
                  {rows.map((r) => (
                    <tr key={r.id_sertifikat}>
                      <td>{r.nama_peserta}<div className="muted" style={{ fontSize: 12 }}>{r.email}</div></td>
                      <td>{r.nama_kelas}<div className="muted" style={{ fontSize: 12 }}>{r.nama_program}</div></td>
                      <td>{r.nilai_akhir ?? "-"} ({r.status_kelulusan || "-"})</td>
                      <td><span className="badge">{r.status_pengajuan}</span>{r.nomor_sertifikat ? <div className="muted" style={{ fontSize: 12 }}>{r.nomor_sertifikat}</div> : null}</td>
                      <td>
                        {r.status_pengajuan === "Diajukan" ? (
                          <input
                            placeholder="Alasan penolakan (wajib jika ditolak)"
                            value={alasan[r.id_sertifikat] || ""}
                            onChange={(e) => setAlasan((a) => ({ ...a, [r.id_sertifikat]: e.target.value }))}
                          />
                        ) : (r.alasan_penolakan || "-")}
                      </td>
                      <td>
                        {r.status_pengajuan === "Diajukan" ? (
                          <div className="row-actions">
                            <button className="small" onClick={() => handleKeputusan(r.id_sertifikat, "Disetujui")}>Setujui</button>
                            <button className="small danger" onClick={() => handleKeputusan(r.id_sertifikat, "Ditolak")}>Tolak</button>
                          </div>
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
