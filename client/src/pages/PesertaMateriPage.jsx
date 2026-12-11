import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listPendaftaranSaya, getMateriKelasPeserta } from "../api";

function fileUrl(filePath) {
  if (!filePath) return "#";
  const name = String(filePath).split("/").pop();
  return `/api/instruktur/materi/file/${name}`;
}

export default function PesertaMateriPage({ akun, onLogout }) {
  const [pendaftaran, setPendaftaran] = useState([]);
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState({ kelas: null, pertemuan: [], materi: [] });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    listPendaftaranSaya()
      .then((res) => setPendaftaran(res.data || []))
      .catch((e) => setError(e.message || "Gagal memuat pendaftaran"));
  }, []);

  async function openMateri(p) {
    setError("");
    setSelected(p);
    setLoading(true);
    try {
      const res = await getMateriKelasPeserta(p.id_kelas);
      setDetail(res.data || { kelas: null, pertemuan: [], materi: [] });
    } catch (e) {
      setDetail({ kelas: null, pertemuan: [], materi: [] });
      setError(e.message || "Gagal memuat materi");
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
              <p className="hero-eyebrow" style={{ color: "#4f7f93" }}>Peserta</p>
              <h1>Materi Kelas</h1>
              <p className="muted">Akses materi untuk kelas yang pendaftarannya sudah Aktif. Akun: {akun?.email}</p>
            </div>
            <div className="actions">
              <Link className="btn secondary" to="/peserta">Kembali</Link>
              <button className="secondary" onClick={onLogout}>Logout</button>
            </div>
          </div>

          {error && <div className="alert error">{error}</div>}

          <div className="panel">
            <h2>Kelas Saya</h2>
            <p className="muted">Pilih kelas. Materi hanya bisa dibuka jika status pendaftaran Anda Aktif.</p>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Kelas</th>
                    <th>Program</th>
                    <th>Status Pendaftaran</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {pendaftaran.length === 0 && <tr><td colSpan="4" className="muted">Belum ada pendaftaran.</td></tr>}
                  {pendaftaran.map((p) => (
                    <tr key={p.id_pendaftaran}>
                      <td>{p.nama_kelas}</td>
                      <td>{p.nama_program}</td>
                      <td><span className="badge">{p.status_pendaftaran}</span></td>
                      <td>
                        <button className="small" onClick={() => openMateri(p)} disabled={loading && selected?.id_kelas === p.id_kelas}>
                          {selected?.id_kelas === p.id_kelas && loading ? "Memuat..." : "Lihat Materi"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {selected && (
            <div className="panel">
              <h2>Materi: {selected.nama_kelas}</h2>
              {detail.pertemuan.length === 0 ? (
                <p className="muted">Belum ada pertemuan/materi untuk kelas ini.</p>
              ) : (
                detail.pertemuan.map((pt) => {
                  const items = detail.materi.filter((m) => m.id_pertemuan === pt.id_pertemuan);
                  return (
                    <div key={pt.id_pertemuan} style={{ marginBottom: 16, padding: 12, border: "1px solid #d8e8ec", borderRadius: 10, background: "#fbfefe" }}>
                      <div style={{ fontWeight: 700, color: "#023859", marginBottom: 6 }}>
                        {pt.judul_pertemuan} {pt.tanggal_pertemuan ? <span className="muted" style={{ fontWeight: 400 }}>({String(pt.tanggal_pertemuan).slice(0, 10)})</span> : null}
                      </div>
                      {items.length === 0 ? (
                        <div className="muted">Belum ada materi.</div>
                      ) : (
                        <ul style={{ margin: 0, paddingLeft: 18 }}>
                          {items.map((m) => (
                            <li key={m.id_materi} style={{ marginBottom: 6 }}>
                              <span style={{ fontWeight: 600 }}>{m.judul_materi}</span>{" "}
                              <span className="muted">({m.jenis_materi})</span>{" — "}
                              {m.jenis_materi === "Tautan" ? (
                                <a className="link" href={m.tautan} target="_blank" rel="noreferrer">Buka tautan</a>
                              ) : m.file_path ? (
                                <a className="link" href={fileUrl(m.file_path)} target="_blank" rel="noreferrer">Buka file</a>
                              ) : (
                                <span className="muted">File tidak tersedia</span>
                              )}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
