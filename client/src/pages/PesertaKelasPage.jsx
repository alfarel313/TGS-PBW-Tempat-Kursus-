import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listKelasTersedia, daftarKelas, listPendaftaranSaya, getKartuPeserta } from "../api";

export default function PesertaKelasPage({ akun, onLogout }) {
  const [kelas, setKelas] = useState([]);
  const [pendaftaran, setPendaftaran] = useState([]);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const [loadingId, setLoadingId] = useState(null);
  const [kartu, setKartu] = useState(null);
  const [kartuLoadingId, setKartuLoadingId] = useState(null);

  async function load() {
    const [k, p] = await Promise.all([listKelasTersedia(), listPendaftaranSaya()]);
    setKelas(k.data || []);
    setPendaftaran(p.data || []);
  }

  useEffect(() => {
    load().catch((e) => setError(e.message || "Gagal memuat data"));
  }, []);

  async function handleDaftar(idKelas) {
    setError("");
    setMsg("");
    setLoadingId(idKelas);
    try {
      const res = await daftarKelas(idKelas);
      setMsg(`Berhasil mendaftar: ${res.data.nama_kelas}. Status: ${res.data.status_pendaftaran}.`);
      await load();
    } catch (e) {
      setError(e.message || "Gagal mendaftar");
    } finally {
      setLoadingId(null);
    }
  }

  async function handleKartu(idPendaftaran) {
    setError("");
    setMsg("");
    setKartuLoadingId(idPendaftaran);
    try {
      const res = await getKartuPeserta(idPendaftaran);
      setKartu(res);
      if (!res.eligible) {
        setMsg(res.message || "Kartu peserta belum dapat dicetak.");
      } else {
        setMsg("Kartu peserta siap dicetak.");
      }
    } catch (e) {
      setError(e.message || "Gagal memuat kartu peserta");
    } finally {
      setKartuLoadingId(null);
    }
  }

  function printKartu() {
    window.print();
  }

  const sudahDaftar = new Set(pendaftaran.map((p) => p.id_kelas));

  return (
    <div className="page dashboard-page">
      <div className="dashboard-shell single">
        <main className="main-panel">
          <div className="topbar">
            <div>
              <p className="hero-eyebrow" style={{ color: "#4f7f93" }}>Peserta</p>
              <h1>Kelas & Pendaftaran</h1>
              <p className="muted">Lihat kelas tersedia lalu daftar. Akun: {akun?.email}</p>
            </div>
            <div className="actions">
              <Link className="btn secondary" to="/peserta">Kembali</Link>
              <button className="secondary" onClick={onLogout}>Logout</button>
            </div>
          </div>

          {error && <div className="alert error">{error}</div>}
          {msg && <div className="alert success">{msg}</div>}

          <div className="panel">
            <h2>Daftar Kelas Tersedia</h2>
            <p className="muted">Pilih kelas, lalu klik Daftar. Status pendaftaran awal: Menunggu.</p>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Kelas</th>
                    <th>Program</th>
                    <th>Instruktur</th>
                    <th>Jadwal</th>
                    <th>Kuota</th>
                    <th>Pendaftar</th>
                    <th>Biaya</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {kelas.length === 0 && (
                    <tr><td colSpan="8" className="muted">Belum ada kelas tersedia.</td></tr>
                  )}
                  {kelas.map((k) => {
                    const penuh = Number(k.jumlah_pendaftar) >= Number(k.kuota);
                    const terdaftar = sudahDaftar.has(k.id_kelas);
                    return (
                      <tr key={k.id_kelas}>
                        <td>{k.nama_kelas}</td>
                        <td>{k.nama_program}</td>
                        <td>{k.nama_instruktur}</td>
                        <td>{k.jadwal || "-"}</td>
                        <td>{k.kuota}</td>
                        <td>{k.jumlah_pendaftar}</td>
                        <td>Rp {Number(k.biaya || 0).toLocaleString("id-ID")}</td>
                        <td>
                          {terdaftar ? (
                            <span className="badge">Sudah terdaftar</span>
                          ) : (
                            <button
                              className="small"
                              disabled={penuh || loadingId === k.id_kelas}
                              onClick={() => handleDaftar(k.id_kelas)}
                            >
                              {loadingId === k.id_kelas ? "Memproses..." : penuh ? "Kuota penuh" : "Daftar"}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="panel">
            <h2>Pendaftaran Saya</h2>
            <p className="muted">Riwayat pendaftaran kelas Anda. Kartu peserta hanya bisa dicetak jika status pendaftaran Aktif.</p>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Kelas</th>
                    <th>Program</th>
                    <th>Jadwal</th>
                    <th>Total Tagihan</th>
                    <th>Status Pendaftaran</th>
                    <th>Status Pembayaran</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {pendaftaran.length === 0 && (
                    <tr><td colSpan="7" className="muted">Belum ada pendaftaran.</td></tr>
                  )}
                  {pendaftaran.map((p) => (
                    <tr key={p.id_pendaftaran}>
                      <td>{p.nama_kelas}</td>
                      <td>{p.nama_program}</td>
                      <td>{p.jadwal || "-"}</td>
                      <td>Rp {Number(p.total_tagihan || 0).toLocaleString("id-ID")}</td>
                      <td><span className="badge">{p.status_pendaftaran}</span></td>
                      <td><span className="badge">{p.status_pembayaran}</span></td>
                      <td>
                        <button className="small secondary" onClick={() => handleKartu(p.id_pendaftaran)} disabled={kartuLoadingId === p.id_pendaftaran}>
                          {kartuLoadingId === p.id_pendaftaran ? "Memuat..." : "Lihat Kartu"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {kartu && (
            <div className="panel print-area">
              <div className="topbar" style={{ marginBottom: 12 }}>
                <div>
                  <h2>Kartu Peserta</h2>
                  <p className="muted">
                    {kartu.eligible
                      ? "Pendaftaran aktif. Kartu ini dapat dicetak sebagai bukti keanggotaan."
                      : "Kartu belum dapat dicetak karena pendaftaran belum aktif."}
                  </p>
                </div>
                {kartu.eligible && (
                  <div className="actions no-print">
                    <button className="small" onClick={printKartu}>Cetak Kartu</button>
                  </div>
                )}
              </div>

              {!kartu.eligible && (
                <div className="alert error">
                  Status pendaftaran: <strong>{kartu.status_pendaftaran}</strong>. Kartu peserta hanya tersedia untuk pendaftaran berstatus <strong>Aktif</strong>.
                </div>
              )}

              <div className="id-card">
                <div className="id-card-header">
                  <div>
                    <div className="id-card-title">KARTU PESERTA KURSUS</div>
                    <div className="id-card-sub">Sistem Informasi Kursus</div>
                  </div>
                  <div className="id-card-badge">{kartu.eligible ? "AKTIF" : kartu.status_pendaftaran}</div>
                </div>
                <div className="id-card-body">
                  <div className="id-card-row"><span className="id-card-label">Nama Peserta</span><span className="id-card-value">{kartu.data.nama_lengkap}</span></div>
                  <div className="id-card-row"><span className="id-card-label">Email</span><span className="id-card-value">{kartu.data.email}</span></div>
                  <div className="id-card-row"><span className="id-card-label">No. HP</span><span className="id-card-value">{kartu.data.no_hp || "-"}</span></div>
                  <div className="id-card-row"><span className="id-card-label">Program</span><span className="id-card-value">{kartu.data.nama_program}</span></div>
                  <div className="id-card-row"><span className="id-card-label">Kelas</span><span className="id-card-value">{kartu.data.nama_kelas}</span></div>
                  <div className="id-card-row"><span className="id-card-label">Jadwal</span><span className="id-card-value">{kartu.data.jadwal || "-"}</span></div>
                  <div className="id-card-row"><span className="id-card-label">No. Pendaftaran</span><span className="id-card-value">#{kartu.data.id_pendaftaran}</span></div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
