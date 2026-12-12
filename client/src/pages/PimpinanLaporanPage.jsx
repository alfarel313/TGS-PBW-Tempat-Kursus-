import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getLaporan, getLaporanPdfUrl } from "../api";

const JENIS = [
  { key: "peserta", label: "Peserta" },
  { key: "kelas", label: "Kelas & Jadwal" },
  { key: "pembayaran", label: "Pembayaran" },
  { key: "nilai", label: "Nilai & Kelulusan" },
  { key: "sertifikat", label: "Sertifikat" },
];

export default function PimpinanLaporanPage({ akun, onLogout }) {
  const [jenis, setJenis] = useState("peserta");
  const [dari, setDari] = useState("");
  const [sampai, setSampai] = useState("");
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function load(j = jenis, d = dari, s = sampai) {
    setLoading(true);
    setError("");
    try {
      const res = await getLaporan(j, { dari: d, sampai: s });
      setReport(res);
    } catch (e) {
      setError(e.message || "Gagal memuat laporan");
      setReport(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load("peserta", "", ""); }, []);

  function onFilter(e) {
    e.preventDefault();
    load(jenis, dari, sampai);
  }

  function onJenisChange(e) {
    const j = e.target.value;
    setJenis(j);
    load(j, dari, sampai);
  }

  const pdfHref = getLaporanPdfUrl(jenis, { dari, sampai });

  return (
    <div className="page dashboard-page">
      <div className="dashboard-shell single">
        <main className="main-panel">
          <div className="topbar">
            <div>
              <p className="hero-eyebrow" style={{ color: "#4f7f93" }}>Pimpinan</p>
              <h1>Laporan & Dashboard</h1>
              <p className="muted">Lihat dan unduh laporan periode. Akun: {akun?.email}</p>
            </div>
            <div className="actions">
              <Link className="btn secondary" to="/pimpinan">Kembali</Link>
              <button className="secondary" onClick={onLogout}>Logout</button>
            </div>
          </div>

          {error && <div className="alert error">{error}</div>}

          <div className="panel">
            <h2>Filter Laporan</h2>
            <form className="form" onSubmit={onFilter}>
              <div className="form-grid">
                <label>Jenis laporan
                  <select value={jenis} onChange={onJenisChange}>
                    {JENIS.map((j) => <option key={j.key} value={j.key}>{j.label}</option>)}
                  </select>
                </label>
                <label>Dari tanggal
                  <input type="date" value={dari} onChange={(e) => setDari(e.target.value)} />
                </label>
                <label>Sampai tanggal
                  <input type="date" value={sampai} onChange={(e) => setSampai(e.target.value)} />
                </label>
              </div>
              <div className="actions" style={{ marginTop: 12 }}>
                <button type="submit" disabled={loading}>{loading ? "Memuat..." : "Tampilkan"}</button>
                <a className="btn secondary" href={pdfHref} target="_blank" rel="noreferrer">Unduh / Cetak PDF</a>
              </div>
            </form>
          </div>

          <div className="panel">
            <h2>{report ? report.title : "Laporan"}</h2>
            <p className="muted">
              {report ? ((report.periode?.dari || report.periode?.sampai) ? `Periode: ${report.periode.dari || "-"} s/d ${report.periode.sampai || "-"}` : "Periode: Semua") : "-"}
              {report ? ` | Total: ${report.rows?.length || 0}` : ""}
            </p>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    {(report?.labels || []).map((l) => <th key={l}>{l}</th>)}
                    {!report && <th>Data</th>}
                  </tr>
                </thead>
                <tbody>
                  {(!report || (report.rows || []).length === 0) && (
                    <tr><td colSpan={(report?.labels || [1]).length} className="muted">{loading ? "Memuat..." : "Tidak ada data."}</td></tr>
                  )}
                  {(report?.rows || []).map((row, idx) => (
                    <tr key={idx}>
                      {report.columns.map((c) => <td key={c}>{row[c] === null || row[c] === undefined || row[c] === "" ? "-" : String(row[c])}</td>)}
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
