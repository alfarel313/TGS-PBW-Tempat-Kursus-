import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  adminListPendingTransfer,
  adminListPendaftaran,
  adminVerifikasiTransfer,
  adminCatatTunai,
  adminDaftarkanPesertaManual,
  masterApi,
} from "../api";

function formatRp(n) {
  return `Rp ${Number(n || 0).toLocaleString("id-ID")}`;
}

export default function AdminPembayaranPage({ akun, onLogout }) {
  const [pending, setPending] = useState([]);
  const [pendaftaran, setPendaftaran] = useState([]);
  const [pesertaList, setPesertaList] = useState([]);
  const [kelasList, setKelasList] = useState([]);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const [alasan, setAlasan] = useState({});
  const [tunai, setTunai] = useState({ id_pendaftaran: "", jumlah: "" });
  const [manual, setManual] = useState({ id_peserta: "", id_kelas: "" });
  const [loading, setLoading] = useState(false);

  async function load() {
    const [p, d, ps, k] = await Promise.all([
      adminListPendingTransfer(),
      adminListPendaftaran(),
      masterApi.peserta.list(),
      masterApi.kelas.list(),
    ]);
    setPending(p.data || []);
    setPendaftaran(d.data || []);
    setPesertaList(ps.data || []);
    setKelasList(k.data || []);
  }

  useEffect(() => {
    load().catch((e) => setError(e.message || "Gagal memuat data"));
  }, []);

  async function handleVerifikasi(id, status_verifikasi) {
    setError("");
    setMsg("");
    try {
      const body = { status_verifikasi };
      if (status_verifikasi === "Ditolak") {
        body.alasan_penolakan = alasan[id] || "";
      }
      const res = await adminVerifikasiTransfer(id, body);
      setMsg(res.message || "Berhasil");
      await load();
    } catch (e) {
      setError(e.message || "Gagal memproses verifikasi");
    }
  }

  async function handleTunai(e) {
    e.preventDefault();
    setError("");
    setMsg("");
    setLoading(true);
    try {
      const res = await adminCatatTunai({
        id_pendaftaran: Number(tunai.id_pendaftaran),
        jumlah: Number(tunai.jumlah),
      });
      setMsg(res.message || "Pembayaran tunai dicatat");
      setTunai({ id_pendaftaran: "", jumlah: "" });
      await load();
    } catch (e2) {
      setError(e2.message || "Gagal mencatat pembayaran tunai");
    } finally {
      setLoading(false);
    }
  }

  async function handleManual(e) {
    e.preventDefault();
    setError("");
    setMsg("");
    setLoading(true);
    try {
      const res = await adminDaftarkanPesertaManual({
        id_peserta: Number(manual.id_peserta),
        id_kelas: Number(manual.id_kelas),
      });
      setMsg(res.message || "Peserta berhasil didaftarkan");
      setManual({ id_peserta: "", id_kelas: "" });
      await load();
    } catch (e2) {
      setError(e2.message || "Gagal mendaftarkan peserta");
    } finally {
      setLoading(false);
    }
  }

  const pendaftaranBelumLunas = pendaftaran.filter((p) => p.status_pembayaran !== "Lunas");

  return (
    <div className="page dashboard-page">
      <div className="dashboard-shell single">
        <main className="main-panel">
          <div className="topbar">
            <div>
              <p className="hero-eyebrow" style={{ color: "#4f7f93" }}>Admin</p>
              <h1>Verifikasi Pembayaran</h1>
              <p className="muted">Verifikasi transfer, tolak dengan alasan, atau catat pembayaran tunai. Akun: {akun?.email}</p>
            </div>
            <div className="actions">
              <Link className="btn secondary" to="/admin">Kembali</Link>
              <button className="secondary" onClick={onLogout}>Logout</button>
            </div>
          </div>

          {error && <div className="alert error">{error}</div>}
          {msg && <div className="alert success">{msg}</div>}

          <div className="panel">
            <h2>Transfer Menunggu Verifikasi</h2>
            <p className="muted">Periksa bukti transfer, lalu terima atau tolak. Penolakan wajib disertai alasan.</p>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Peserta</th>
                    <th>Kelas</th>
                    <th>Jumlah</th>
                    <th>Total Tagihan</th>
                    <th>Bukti</th>
                    <th>Tanggal</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {pending.length === 0 && (
                    <tr><td colSpan="7" className="muted">Tidak ada transfer menunggu verifikasi.</td></tr>
                  )}
                  {pending.map((b) => (
                    <tr key={b.id_pembayaran}>
                      <td>
                        <div>{b.nama_peserta}</div>
                        <div className="muted" style={{ fontSize: 12 }}>{b.email}</div>
                      </td>
                      <td>
                        <div>{b.nama_kelas}</div>
                        <div className="muted" style={{ fontSize: 12 }}>{b.nama_program}</div>
                      </td>
                      <td>{formatRp(b.jumlah)}</td>
                      <td>{formatRp(b.total_tagihan)}</td>
                      <td>
                        {b.bukti_transfer ? (
                          <a className="link" href={`/api/pembayaran/bukti/${b.bukti_transfer.split("/").pop()}`} target="_blank" rel="noreferrer">Lihat bukti</a>
                        ) : "-"}
                      </td>
                      <td>{b.tanggal_bayar ? new Date(b.tanggal_bayar).toLocaleString("id-ID") : "-"}</td>
                      <td>
                        <div style={{ display: "grid", gap: 8, minWidth: 220 }}>
                          <div className="row-actions">
                            <button className="small" onClick={() => handleVerifikasi(b.id_pembayaran, "Diterima")}>Terima</button>
                            <button className="small danger" onClick={() => handleVerifikasi(b.id_pembayaran, "Ditolak")}>Tolak</button>
                          </div>
                          <input
                            placeholder="Alasan penolakan (wajib jika ditolak)"
                            value={alasan[b.id_pembayaran] || ""}
                            onChange={(e) => setAlasan((a) => ({ ...a, [b.id_pembayaran]: e.target.value }))}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="panel">
            <h2>Catat Pembayaran Tunai</h2>
            <p className="muted">Catat pembayaran tunai untuk pendaftaran yang belum lunas. Pembayaran tunai langsung tercatat sebagai diterima.</p>
            <form onSubmit={handleTunai} className="form" style={{ maxWidth: 520 }}>
              <label>
                Pendaftaran
                <select
                  value={tunai.id_pendaftaran}
                  onChange={(e) => {
                    const id = e.target.value;
                    const p = pendaftaranBelumLunas.find((x) => String(x.id_pendaftaran) === String(id));
                    setTunai((t) => ({
                      ...t,
                      id_pendaftaran: id,
                      jumlah: p ? String(p.total_tagihan) : t.jumlah,
                    }));
                  }}
                  required
                >
                  <option value="">Pilih pendaftaran</option>
                  {pendaftaranBelumLunas.map((p) => (
                    <option key={p.id_pendaftaran} value={p.id_pendaftaran}>
                      #{p.id_pendaftaran} - {p.nama_peserta} - {p.nama_kelas} ({formatRp(p.total_tagihan)}, {p.status_pembayaran})
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Jumlah (Rp)
                <input
                  type="number"
                  min="1"
                  value={tunai.jumlah}
                  onChange={(e) => setTunai((t) => ({ ...t, jumlah: e.target.value }))}
                  required
                />
              </label>
              <div className="actions">
                <button type="submit" disabled={loading}>{loading ? "Menyimpan..." : "Catat Tunai"}</button>
              </div>
            </form>
          </div>

          <div className="panel">
            <h2>Daftarkan Peserta Manual</h2>
            <p className="muted">Untuk peserta yang datang langsung. Pendaftaran dibuat berstatus Menunggu (belum lunas) dan muncul di daftar pendaftaran.</p>
            <form onSubmit={handleManual} className="form" style={{ maxWidth: 640 }}>
              <div className="form-grid">
                <label>Peserta
                  <select value={manual.id_peserta} onChange={(e) => setManual((m) => ({ ...m, id_peserta: e.target.value }))} required>
                    <option value="">Pilih peserta</option>
                    {pesertaList.map((p) => (
                      <option key={p.id_peserta} value={p.id_peserta}>{p.nama_lengkap} ({p.email})</option>
                    ))}
                  </select>
                </label>
                <label>Kelas
                  <select value={manual.id_kelas} onChange={(e) => setManual((m) => ({ ...m, id_kelas: e.target.value }))} required>
                    <option value="">Pilih kelas</option>
                    {kelasList.map((k) => (
                      <option key={k.id_kelas} value={k.id_kelas}>{k.nama_kelas} - {k.nama_program}</option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="actions">
                <button type="submit" disabled={loading}>{loading ? "Menyimpan..." : "Daftarkan Peserta"}</button>
              </div>
            </form>
          </div>

          <div className="panel">
            <h2>Daftar Pendaftaran (Ringkas)</h2>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Peserta</th>
                    <th>Kelas</th>
                    <th>Total Tagihan</th>
                    <th>Status Pembayaran</th>
                    <th>Status Pendaftaran</th>
                  </tr>
                </thead>
                <tbody>
                  {pendaftaran.length === 0 && <tr><td colSpan="6" className="muted">Belum ada pendaftaran.</td></tr>}
                  {pendaftaran.map((p) => (
                    <tr key={p.id_pendaftaran}>
                      <td>{p.id_pendaftaran}</td>
                      <td>{p.nama_peserta}</td>
                      <td>{p.nama_kelas}</td>
                      <td>{formatRp(p.total_tagihan)}</td>
                      <td><span className="badge">{p.status_pembayaran}</span></td>
                      <td><span className="badge">{p.status_pendaftaran}</span></td>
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
