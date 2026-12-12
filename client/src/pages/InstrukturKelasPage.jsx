import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  listKelasInstruktur,
  listPertemuanKelasInstruktur,
  createPertemuan,
  updatePertemuan,
  deletePertemuan,
  createMateri,
  updateMateri,
  deleteMateri,
  listNilaiKelasInstruktur,
  simpanNilai,
} from "../api";

function fileUrl(filePath) {
  if (!filePath) return "#";
  const name = String(filePath).split("/").pop();
  return `/api/instruktur/materi/file/${name}`;
}

export default function InstrukturKelasPage({ akun, onLogout }) {
  const [kelas, setKelas] = useState([]);
  const [selected, setSelected] = useState(null);
  const [peserta, setPeserta] = useState([]);
  const [pertemuan, setPertemuan] = useState([]);
  const [materi, setMateri] = useState([]);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const [nilaiInput, setNilaiInput] = useState({});

  const [pForm, setPForm] = useState({ judul_pertemuan: "", tanggal_pertemuan: "" });
  const [editingPertemuan, setEditingPertemuan] = useState(null);

  const [mForm, setMForm] = useState({ id_pertemuan: "", judul_materi: "", jenis_materi: "Tautan", tautan: "" });
  const [mFile, setMFile] = useState(null);
  const [editingMateri, setEditingMateri] = useState(null);
  const [loading, setLoading] = useState(false);

  async function loadKelas() {
    const res = await listKelasInstruktur();
    setKelas(res.data || []);
  }

  async function loadDetail(idKelas) {
    const [nilaiRes, pt] = await Promise.all([
      listNilaiKelasInstruktur(idKelas),
      listPertemuanKelasInstruktur(idKelas),
    ]);
    const pesertaData = nilaiRes.data || [];
    setPeserta(pesertaData);
    setNilaiInput((prev) => {
      const next = { ...prev };
      for (const p of pesertaData) {
        if (next[p.id_pendaftaran] === undefined) {
          next[p.id_pendaftaran] = p.nilai_akhir ?? "";
        }
      }
      return next;
    });
    setPertemuan(pt.data?.pertemuan || []);
    setMateri(pt.data?.materi || []);
  }

  useEffect(() => {
    loadKelas().catch((e) => setError(e.message || "Gagal memuat kelas"));
  }, []);

  async function openKelas(k) {
    setSelected(k);
    setError("");
    setMsg("");
    setEditingPertemuan(null);
    setEditingMateri(null);
    setPForm({ judul_pertemuan: "", tanggal_pertemuan: "" });
    setMForm({ id_pertemuan: "", judul_materi: "", jenis_materi: "Tautan", tautan: "" });
    setMFile(null);
    setNilaiInput({});
    try {
      await loadDetail(k.id_kelas);
    } catch (e) {
      setError(e.message || "Gagal memuat detail kelas");
    }
  }

  async function refreshDetail() {
    if (selected) await loadDetail(selected.id_kelas);
  }

  async function submitPertemuan(e) {
    e.preventDefault();
    if (!selected) return;
    setError(""); setMsg(""); setLoading(true);
    try {
      if (editingPertemuan) {
        await updatePertemuan(editingPertemuan.id_pertemuan, pForm);
        setMsg("Pertemuan diperbarui.");
      } else {
        await createPertemuan(selected.id_kelas, pForm);
        setMsg("Pertemuan ditambahkan.");
      }
      setPForm({ judul_pertemuan: "", tanggal_pertemuan: "" });
      setEditingPertemuan(null);
      await refreshDetail();
    } catch (e2) {
      setError(e2.message || "Gagal menyimpan pertemuan");
    } finally {
      setLoading(false);
    }
  }

  function startEditPertemuan(p) {
    setEditingPertemuan(p);
    setPForm({
      judul_pertemuan: p.judul_pertemuan || "",
      tanggal_pertemuan: p.tanggal_pertemuan ? String(p.tanggal_pertemuan).slice(0, 10) : "",
    });
  }

  async function handleDeletePertemuan(p) {
    if (!window.confirm(`Hapus pertemuan "${p.judul_pertemuan}"? Materi di dalamnya juga akan terhapus.`)) return;
    setError(""); setMsg("");
    try {
      await deletePertemuan(p.id_pertemuan);
      setMsg("Pertemuan dihapus.");
      await refreshDetail();
    } catch (e) {
      setError(e.message || "Gagal menghapus pertemuan");
    }
  }

  async function submitMateri(e) {
    e.preventDefault();
    if (!selected) return;
    setError(""); setMsg("");
    if (!mForm.id_pertemuan) { setError("Pilih pertemuan terlebih dahulu"); return; }
    if (mForm.jenis_materi === "File" && !mFile && !editingMateri) { setError("Pilih file materi"); return; }
    setLoading(true);
    try {
      const payload = {
        judul_materi: mForm.judul_materi,
        jenis_materi: mForm.jenis_materi,
        tautan: mForm.tautan,
        file: mFile,
      };
      if (editingMateri) {
        await updateMateri(editingMateri.id_materi, payload);
        setMsg("Materi diperbarui.");
      } else {
        await createMateri(mForm.id_pertemuan, payload);
        setMsg("Materi ditambahkan.");
      }
      setMForm({ id_pertemuan: mForm.id_pertemuan, judul_materi: "", jenis_materi: "Tautan", tautan: "" });
      setMFile(null);
      setEditingMateri(null);
      e.target.reset();
      // restore controlled selects/inputs after reset
      await refreshDetail();
    } catch (e2) {
      setError(e2.message || "Gagal menyimpan materi");
    } finally {
      setLoading(false);
    }
  }

  function startEditMateri(m) {
    setEditingMateri(m);
    setMForm({
      id_pertemuan: String(m.id_pertemuan),
      judul_materi: m.judul_materi || "",
      jenis_materi: m.jenis_materi || "Tautan",
      tautan: m.tautan || "",
    });
    setMFile(null);
  }

  async function handleDeleteMateri(m) {
    if (!window.confirm(`Hapus materi "${m.judul_materi}"?`)) return;
    setError(""); setMsg("");
    try {
      await deleteMateri(m.id_materi);
      setMsg("Materi dihapus.");
      await refreshDetail();
    } catch (e) {
      setError(e.message || "Gagal menghapus materi");
    }
  }

  async function handleSimpanNilai(p) {
    setError(""); setMsg("");
    const nilai = nilaiInput[p.id_pendaftaran];
    try {
      const res = await simpanNilai({ id_pendaftaran: p.id_pendaftaran, nilai_akhir: nilai });
      setMsg(`Nilai ${p.nama_peserta} disimpan. Status: ${res.data.status_kelulusan}.`);
      await refreshDetail();
    } catch (e) {
      setError(e.message || "Gagal menyimpan nilai");
    }
  }

  return (
    <div className="page dashboard-page">
      <div className="dashboard-shell single">
        <main className="main-panel">
          <div className="topbar">
            <div>
              <p className="hero-eyebrow" style={{ color: "#4f7f93" }}>Instruktur</p>
              <h1>Kelas, Peserta & Materi</h1>
              <p className="muted">Kelola jadwal/pertemuan, materi, dan lihat peserta kelas yang Anda ajar. Akun: {akun?.email}</p>
            </div>
            <div className="actions">
              <Link className="btn secondary" to="/instruktur">Kembali</Link>
              <button className="secondary" onClick={onLogout}>Logout</button>
            </div>
          </div>

          {error && <div className="alert error">{error}</div>}
          {msg && <div className="alert success">{msg}</div>}

          <div className="panel">
            <h2>Jadwal Mengajar Saya</h2>
            <p className="muted">Pilih kelas untuk melihat peserta dan mengelola materi.</p>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Kelas</th>
                    <th>Program</th>
                    <th>Jadwal</th>
                    <th>Jumlah Pendaftar</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {kelas.length === 0 && <tr><td colSpan="5" className="muted">Belum ada kelas yang Anda ajar.</td></tr>}
                  {kelas.map((k) => (
                    <tr key={k.id_kelas} style={selected?.id_kelas === k.id_kelas ? { background: "#f4fbfc" } : undefined}>
                      <td>{k.nama_kelas}</td>
                      <td>{k.nama_program}</td>
                      <td>{k.jadwal || "-"}</td>
                      <td>{k.jumlah_pendaftar}</td>
                      <td>
                        <button className="small" onClick={() => openKelas(k)}>
                          {selected?.id_kelas === k.id_kelas ? "Dipilih" : "Kelola"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {selected && (
            <>
              <div className="panel">
                <h2>Peserta & Nilai: {selected.nama_kelas}</h2>
                <p className="muted">Input nilai akhir (0-100). Status kelulusan dihitung otomatis berdasarkan nilai minimal program.</p>
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Nama</th>
                        <th>Email</th>
                        <th>Status Daftar</th>
                        <th>Nilai Minimal</th>
                        <th>Nilai Akhir</th>
                        <th>Status Kelulusan</th>
                        <th>Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {peserta.length === 0 && <tr><td colSpan="7" className="muted">Belum ada peserta.</td></tr>}
                      {peserta.map((p) => (
                        <tr key={p.id_pendaftaran}>
                          <td>{p.nama_peserta}</td>
                          <td>{p.email}</td>
                          <td><span className="badge">{p.status_pendaftaran}</span></td>
                          <td>{p.nilai_minimal}</td>
                          <td>
                            <input
                              type="number"
                              min="0"
                              max="100"
                              step="0.01"
                              value={nilaiInput[p.id_pendaftaran] ?? ""}
                              onChange={(e) => setNilaiInput((prev) => ({ ...prev, [p.id_pendaftaran]: e.target.value }))}
                              style={{ width: 100 }}
                            />
                          </td>
                          <td>
                            {p.status_kelulusan ? <span className="badge">{p.status_kelulusan}</span> : <span className="muted">Belum dinilai</span>}
                          </td>
                          <td>
                            <button className="small" onClick={() => handleSimpanNilai(p)}>Simpan</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="panel">
                <h2>Pertemuan Kelas</h2>
                <form onSubmit={submitPertemuan} className="form" style={{ maxWidth: 640, marginBottom: 16 }}>
                  <div className="form-grid">
                    <label>Judul pertemuan<input value={pForm.judul_pertemuan} onChange={(e) => setPForm((f) => ({ ...f, judul_pertemuan: e.target.value }))} required /></label>
                    <label>Tanggal<input type="date" value={pForm.tanggal_pertemuan} onChange={(e) => setPForm((f) => ({ ...f, tanggal_pertemuan: e.target.value }))} /></label>
                  </div>
                  <div className="actions">
                    <button type="submit" disabled={loading}>{editingPertemuan ? "Simpan Perubahan" : "Tambah Pertemuan"}</button>
                    {editingPertemuan && <button type="button" className="secondary" onClick={() => { setEditingPertemuan(null); setPForm({ judul_pertemuan: "", tanggal_pertemuan: "" }); }}>Batal</button>}
                  </div>
                </form>
                <div className="table-wrap">
                  <table className="table">
                    <thead><tr><th>Judul</th><th>Tanggal</th><th>Aksi</th></tr></thead>
                    <tbody>
                      {pertemuan.length === 0 && <tr><td colSpan="3" className="muted">Belum ada pertemuan.</td></tr>}
                      {pertemuan.map((p) => (
                        <tr key={p.id_pertemuan}>
                          <td>{p.judul_pertemuan}</td>
                          <td>{p.tanggal_pertemuan ? String(p.tanggal_pertemuan).slice(0, 10) : "-"}</td>
                          <td className="row-actions">
                            <button className="small secondary" onClick={() => startEditPertemuan(p)}>Edit</button>
                            <button className="small danger" onClick={() => handleDeletePertemuan(p)}>Hapus</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="panel">
                <h2>Materi Kelas</h2>
                <p className="muted">Tambah materi ke pertemuan. Jenis: File (upload) atau Tautan.</p>
                <form onSubmit={submitMateri} className="form" style={{ maxWidth: 720, marginBottom: 16 }}>
                  <div className="form-grid">
                    <label>Pertemuan
                      <select value={mForm.id_pertemuan} onChange={(e) => setMForm((f) => ({ ...f, id_pertemuan: e.target.value }))} required>
                        <option value="">Pilih pertemuan</option>
                        {pertemuan.map((p) => <option key={p.id_pertemuan} value={p.id_pertemuan}>{p.judul_pertemuan}</option>)}
                      </select>
                    </label>
                    <label>Judul materi<input value={mForm.judul_materi} onChange={(e) => setMForm((f) => ({ ...f, judul_materi: e.target.value }))} required /></label>
                    <label>Jenis materi
                      <select value={mForm.jenis_materi} onChange={(e) => setMForm((f) => ({ ...f, jenis_materi: e.target.value }))}>
                        <option value="Tautan">Tautan</option>
                        <option value="File">File</option>
                      </select>
                    </label>
                    {mForm.jenis_materi === "Tautan" ? (
                      <label>Tautan<input value={mForm.tautan} onChange={(e) => setMForm((f) => ({ ...f, tautan: e.target.value }))} placeholder="https://..." required /></label>
                    ) : (
                      <label>File materi<input type="file" onChange={(e) => setMFile(e.target.files && e.target.files[0] ? e.target.files[0] : null)} /></label>
                    )}
                  </div>
                  {editingMateri && mForm.jenis_materi === "File" && !mFile && (
                    <p className="muted" style={{ marginTop: 8 }}>Kosongkan file jika tidak ingin mengganti file lama.</p>
                  )}
                  <div className="actions">
                    <button type="submit" disabled={loading}>{editingMateri ? "Simpan Perubahan Materi" : "Tambah Materi"}</button>
                    {editingMateri && <button type="button" className="secondary" onClick={() => { setEditingMateri(null); setMForm({ id_pertemuan: "", judul_materi: "", jenis_materi: "Tautan", tautan: "" }); setMFile(null); }}>Batal</button>}
                  </div>
                </form>

                <div className="table-wrap">
                  <table className="table">
                    <thead><tr><th>Pertemuan</th><th>Judul Materi</th><th>Jenis</th><th>Akses</th><th>Aksi</th></tr></thead>
                    <tbody>
                      {materi.length === 0 && <tr><td colSpan="5" className="muted">Belum ada materi.</td></tr>}
                      {materi.map((m) => (
                        <tr key={m.id_materi}>
                          <td>{m.judul_pertemuan}</td>
                          <td>{m.judul_materi}</td>
                          <td>{m.jenis_materi}</td>
                          <td>
                            {m.jenis_materi === "Tautan" ? (
                              <a className="link" href={m.tautan} target="_blank" rel="noreferrer">Buka tautan</a>
                            ) : m.file_path ? (
                              <a className="link" href={fileUrl(m.file_path)} target="_blank" rel="noreferrer">Buka file</a>
                            ) : "-"}
                          </td>
                          <td className="row-actions">
                            <button className="small secondary" onClick={() => startEditMateri(m)}>Edit</button>
                            <button className="small danger" onClick={() => handleDeleteMateri(m)}>Hapus</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
