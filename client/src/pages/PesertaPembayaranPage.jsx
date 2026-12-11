import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listPendaftaranSaya, listPembayaranSaya, uploadBuktiTransfer } from "../api";

function formatRp(n) {
  return `Rp ${Number(n || 0).toLocaleString("id-ID")}`;
}

export default function PesertaPembayaranPage({ akun, onLogout }) {
  const [pendaftaran, setPendaftaran] = useState([]);
  const [pembayaran, setPembayaran] = useState([]);
  const [form, setForm] = useState({ id_pendaftaran: "", jumlah: "" });
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);

  async function load() {
    const [pd, pb] = await Promise.all([listPendaftaranSaya(), listPembayaranSaya()]);
    setPendaftaran(pd.data || []);
    setPembayaran(pb.data || []);
  }

  useEffect(() => {
    load().catch((e) => setError(e.message || "Gagal memuat data"));
  }, []);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setMsg("");
    if (!file) {
      setError("Pilih file bukti transfer (jpg/png/pdf, maks 2 MB)");
      return;
    }
    setLoading(true);
    try {
      const res = await uploadBuktiTransfer({
        id_pendaftaran: form.id_pendaftaran,
        jumlah: form.jumlah,
        file,
      });
      setMsg(res.message || "Bukti transfer berhasil dikirim");
      setForm({ id_pendaftaran: "", jumlah: "" });
      setFile(null);
      e.target.reset();
      await load();
    } catch (err) {
      setError(err.message || "Gagal mengirim bukti transfer");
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
              <p className="hero-eyebrow" style={{ color: "#4f7f93" }}>Peserta</p>
              <h1>Pembayaran</h1>
              <p className="muted">Kirim bukti transfer dan pantau status pembayaran Anda. Akun: {akun?.email}</p>
            </div>
            <div className="actions">
              <Link className="btn secondary" to="/peserta">Kembali</Link>
              <button className="secondary" onClick={onLogout}>Logout</button>
            </div>
          </div>

          {error && <div className="alert error">{error}</div>}
          {msg && <div className="alert success">{msg}</div>}

          <div className="panel">
            <h2>Kirim Bukti Transfer</h2>
            <p className="muted">Pilih pendaftaran yang belum lunas, isi jumlah, lalu unggah bukti (jpg/png/pdf, maks 2 MB). Jika ditolak, Anda bisa unggah ulang.</p>
            <form onSubmit={submit} className="form" style={{ maxWidth: 560 }}>
              <label>
                Pendaftaran
                <select
                  value={form.id_pendaftaran}
                  onChange={(e) => {
                    const id = e.target.value;
                    const p = pendaftaranBelumLunas.find((x) => String(x.id_pendaftaran) === String(id));
                    setForm((f) => ({
                      ...f,
                      id_pendaftaran: id,
                      jumlah: p ? String(p.total_tagihan) : f.jumlah,
                    }));
                  }}
                  required
                >
                  <option value="">Pilih pendaftaran</option>
                  {pendaftaranBelumLunas.map((p) => (
                    <option key={p.id_pendaftaran} value={p.id_pendaftaran}>
                      #{p.id_pendaftaran} - {p.nama_kelas} ({formatRp(p.total_tagihan)})
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Jumlah (Rp)
                <input
                  type="number"
                  min="1"
                  value={form.jumlah}
                  onChange={(e) => setForm((f) => ({ ...f, jumlah: e.target.value }))}
                  required
                />
              </label>
              <label>
                Bukti transfer (jpg/png/pdf)
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                  onChange={(e) => setFile(e.target.files && e.target.files[0] ? e.target.files[0] : null)}
                  required
                />
              </label>
              <div className="actions">
                <button type="submit" disabled={loading}>{loading ? "Mengirim..." : "Kirim Bukti Transfer"}</button>
              </div>
            </form>
            {pendaftaranBelumLunas.length === 0 && (
              <p className="muted" style={{ marginTop: 12 }}>Tidak ada pendaftaran yang perlu dibayar (semua lunas atau belum ada pendaftaran).</p>
            )}
          </div>

          <div className="panel">
            <h2>Riwayat & Status Pembayaran</h2>
            <p className="muted">Status verifikasi dan alasan penolakan (jika ada) ditampilkan di sini.</p>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Kelas</th>
                    <th>Jumlah</th>
                    <th>Metode</th>
                    <th>Status Verifikasi</th>
                    <th>Alasan Penolakan</th>
                    <th>Bukti</th>
                    <th>Tanggal</th>
                  </tr>
                </thead>
                <tbody>
                  {pembayaran.length === 0 && (
                    <tr><td colSpan="7" className="muted">Belum ada riwayat pembayaran.</td></tr>
                  )}
                  {pembayaran.map((b) => (
                    <tr key={b.id_pembayaran}>
                      <td>
                        <div>{b.nama_kelas}</div>
                        <div className="muted" style={{ fontSize: 12 }}>{b.nama_program}</div>
                      </td>
                      <td>{formatRp(b.jumlah)}</td>
                      <td>{b.metode}</td>
                      <td><span className={`badge ${b.status_verifikasi === "Ditolak" ? "badge-danger" : b.status_verifikasi === "Diterima" ? "badge-ok" : ""}`}>{b.status_verifikasi}</span></td>
                      <td>{b.alasan_penolakan || "-"}</td>
                      <td>
                        {b.bukti_transfer ? (
                          <a className="link" href={`/api/pembayaran/bukti/${b.bukti_transfer.split("/").pop()}`} target="_blank" rel="noreferrer">Lihat</a>
                        ) : "-"}
                      </td>
                      <td>{b.tanggal_bayar ? new Date(b.tanggal_bayar).toLocaleString("id-ID") : "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="panel">
            <h2>Status Pendaftaran Saya</h2>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Kelas</th>
                    <th>Total Tagihan</th>
                    <th>Status Pembayaran</th>
                    <th>Status Pendaftaran</th>
                  </tr>
                </thead>
                <tbody>
                  {pendaftaran.length === 0 && <tr><td colSpan="4" className="muted">Belum ada pendaftaran.</td></tr>}
                  {pendaftaran.map((p) => (
                    <tr key={p.id_pendaftaran}>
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
