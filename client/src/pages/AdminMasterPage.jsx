import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { adminResetPasswordAkun, masterApi } from "../api";

const TABS = [
  { key: "programs", label: "Program" },
  { key: "instruktur", label: "Instruktur" },
  { key: "kelas", label: "Kelas" },
  { key: "peserta", label: "Peserta" },
];

const empty = {
  programs: { nama_program: "", deskripsi: "", biaya: "", kuota: "", nilai_minimal: "" },
  instruktur: { nama_lengkap: "", email: "", no_hp: "", kata_sandi: "" },
  kelas: { nama_kelas: "", id_program: "", id_instruktur: "", jadwal: "" },
  peserta: { nama_lengkap: "", email: "", no_hp: "", alamat: "", kata_sandi: "" },
};

export default function AdminMasterPage({ akun, onLogout }) {
  const [tab, setTab] = useState("programs");
  const [items, setItems] = useState({ programs: [], instruktur: [], kelas: [], peserta: [] });
  const [form, setForm] = useState(empty.programs);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);

  async function loadAll() {
    const [p, i, k, s] = await Promise.all([
      masterApi.programs.list(),
      masterApi.instruktur.list(),
      masterApi.kelas.list(),
      masterApi.peserta.list(),
    ]);
    setItems({ programs: p.data, instruktur: i.data, kelas: k.data, peserta: s.data });
  }

  useEffect(() => {
    loadAll().catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    setForm(empty[tab]);
    setEditingId(null);
    setError("");
    setMsg("");
  }, [tab]);

  function onChange(e) {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  }

  function startEdit(item) {
    setMsg("");
    setError("");
    if (tab === "programs") {
      setEditingId(item.id_program);
      setForm({ nama_program: item.nama_program, deskripsi: item.deskripsi || "", biaya: item.biaya, kuota: item.kuota, nilai_minimal: item.nilai_minimal });
    } else if (tab === "instruktur") {
      setEditingId(item.id_instruktur);
      setForm({ nama_lengkap: item.nama_lengkap, email: item.email, no_hp: item.no_hp || "", kata_sandi: "" });
    } else if (tab === "kelas") {
      setEditingId(item.id_kelas);
      setForm({ nama_kelas: item.nama_kelas, id_program: item.id_program, id_instruktur: item.id_instruktur, jadwal: item.jadwal || "" });
    } else {
      setEditingId(item.id_peserta);
      setForm({ nama_lengkap: item.nama_lengkap, email: item.email, no_hp: item.no_hp || "", alamat: item.alamat || "", kata_sandi: "" });
    }
  }

  async function submit(e) {
    e.preventDefault();
    setError("");
    setMsg("");
    setLoading(true);
    try {
      const api = masterApi[tab];
      const payload = { ...form };
      if ((tab === "instruktur" || tab === "peserta") && editingId && !payload.kata_sandi) {
        delete payload.kata_sandi;
      }
      if (editingId) {
        await api.update(editingId, payload);
        setMsg("Data berhasil diperbarui.");
      } else {
        await api.create(payload);
        setMsg("Data berhasil ditambahkan.");
      }
      setForm(empty[tab]);
      setEditingId(null);
      await loadAll();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function remove(item) {
    setError("");
    setMsg("");
    const id = item.id_program || item.id_instruktur || item.id_kelas || item.id_peserta;
    if (!window.confirm("Hapus data ini?")) return;
    try {
      await masterApi[tab].remove(id);
      setMsg("Data berhasil dihapus.");
      if (editingId === id) { setEditingId(null); setForm(empty[tab]); }
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function resetPassword(item) {
    setError("");
    setMsg("");
    const kataSandiBaru = window.prompt(`Masukkan kata sandi baru untuk ${item.email}:`);
    if (kataSandiBaru === null) return;
    try {
      const res = await adminResetPasswordAkun(item.id_akun, kataSandiBaru);
      setMsg(res.message || "Kata sandi berhasil diatur ulang.");
    } catch (err) {
      setError(err.message);
    }
  }

  function renderForm() {
    if (tab === "programs") {
      return (
        <div className="form-grid">
          <label>Nama program<input name="nama_program" value={form.nama_program} onChange={onChange} required /></label>
          <label>Biaya<input name="biaya" type="number" min="0" value={form.biaya} onChange={onChange} required /></label>
          <label>Kuota<input name="kuota" type="number" min="0" value={form.kuota} onChange={onChange} required /></label>
          <label>Nilai minimal<input name="nilai_minimal" type="number" min="0" value={form.nilai_minimal} onChange={onChange} required /></label>
          <label className="full">Deskripsi<input name="deskripsi" value={form.deskripsi} onChange={onChange} /></label>
        </div>
      );
    }
    if (tab === "instruktur") {
      return (
        <div className="form-grid">
          <label>Nama lengkap<input name="nama_lengkap" value={form.nama_lengkap} onChange={onChange} required /></label>
          <label>Email<input name="email" type="email" value={form.email} onChange={onChange} required /></label>
          <label>No HP<input name="no_hp" value={form.no_hp} onChange={onChange} /></label>
          <label>Kata sandi {editingId ? "(kosongkan jika tidak diubah)" : ""}<input name="kata_sandi" type="password" value={form.kata_sandi} onChange={onChange} required={!editingId} minLength={6} /></label>
        </div>
      );
    }
    if (tab === "kelas") {
      return (
        <div className="form-grid">
          <label>Nama kelas<input name="nama_kelas" value={form.nama_kelas} onChange={onChange} required /></label>
          <label>Jadwal<input name="jadwal" value={form.jadwal} onChange={onChange} placeholder="Contoh: Senin 09:00" /></label>
          <label>Program
            <select name="id_program" value={form.id_program} onChange={onChange} required>
              <option value="">Pilih program</option>
              {items.programs.map((p) => <option key={p.id_program} value={p.id_program}>{p.nama_program}</option>)}
            </select>
          </label>
          <label>Instruktur
            <select name="id_instruktur" value={form.id_instruktur} onChange={onChange} required>
              <option value="">Pilih instruktur</option>
              {items.instruktur.map((i) => <option key={i.id_instruktur} value={i.id_instruktur}>{i.nama_lengkap}</option>)}
            </select>
          </label>
        </div>
      );
    }
    return (
      <div className="form-grid">
        <label>Nama lengkap<input name="nama_lengkap" value={form.nama_lengkap} onChange={onChange} required /></label>
        <label>Email<input name="email" type="email" value={form.email} onChange={onChange} required /></label>
        <label>No HP<input name="no_hp" value={form.no_hp} onChange={onChange} /></label>
        <label>Kata sandi {editingId ? "(kosongkan jika tidak diubah)" : ""}<input name="kata_sandi" type="password" value={form.kata_sandi} onChange={onChange} required={!editingId} minLength={6} /></label>
        <label className="full">Alamat<input name="alamat" value={form.alamat} onChange={onChange} /></label>
      </div>
    );
  }

  function renderTable() {
    const list = items[tab];
    if (!list.length) return <p className="muted">Belum ada data.</p>;
    if (tab === "programs") {
      return <table className="table"><thead><tr><th>Nama</th><th>Biaya</th><th>Kuota</th><th>Nilai min</th><th>Deskripsi</th><th>Aksi</th></tr></thead><tbody>
        {list.map((p) => <tr key={p.id_program}><td>{p.nama_program}</td><td>{p.biaya}</td><td>{p.kuota}</td><td>{p.nilai_minimal}</td><td>{p.deskripsi || "-"}</td><td className="row-actions"><button className="small secondary" onClick={() => startEdit(p)}>Edit</button><button className="small danger" onClick={() => remove(p)}>Hapus</button></td></tr>)}
      </tbody></table>;
    }
    if (tab === "instruktur") {
      return <table className="table"><thead><tr><th>Nama</th><th>Email</th><th>No HP</th><th>Aksi</th></tr></thead><tbody>
        {list.map((i) => <tr key={i.id_instruktur}><td>{i.nama_lengkap}</td><td>{i.email}</td><td>{i.no_hp || "-"}</td><td className="row-actions"><button className="small secondary" onClick={() => startEdit(i)}>Edit</button><button className="small" onClick={() => resetPassword(i)}>Reset Sandi</button><button className="small danger" onClick={() => remove(i)}>Hapus</button></td></tr>)}
      </tbody></table>;
    }
    if (tab === "kelas") {
      return <table className="table"><thead><tr><th>Nama kelas</th><th>Program</th><th>Instruktur</th><th>Jadwal</th><th>Aksi</th></tr></thead><tbody>
        {list.map((k) => <tr key={k.id_kelas}><td>{k.nama_kelas}</td><td>{k.nama_program}</td><td>{k.nama_instruktur}</td><td>{k.jadwal || "-"}</td><td className="row-actions"><button className="small secondary" onClick={() => startEdit(k)}>Edit</button><button className="small danger" onClick={() => remove(k)}>Hapus</button></td></tr>)}
      </tbody></table>;
    }
    return <table className="table"><thead><tr><th>Nama</th><th>Email</th><th>No HP</th><th>Alamat</th><th>Aksi</th></tr></thead><tbody>
      {list.map((p) => <tr key={p.id_peserta}><td>{p.nama_lengkap}</td><td>{p.email}</td><td>{p.no_hp || "-"}</td><td>{p.alamat || "-"}</td><td className="row-actions"><button className="small secondary" onClick={() => startEdit(p)}>Edit</button><button className="small" onClick={() => resetPassword(p)}>Reset Sandi</button><button className="small danger" onClick={() => remove(p)}>Hapus</button></td></tr>)}
    </tbody></table>;
  }

  return (
    <div className="page">
      <div className="card wide">
        <div className="topbar page-header">
          <div>
            <p className="page-eyebrow">Admin</p>
            <h1>Kelola Data Master</h1>
            <p className="page-sub">Kelola program, instruktur, kelas, dan data peserta. Admin: {akun?.email}</p>
          </div>
          <div className="actions">
            <Link className="btn secondary" to="/admin">Kembali</Link>
            <button className="secondary" onClick={onLogout}>Logout</button>
          </div>
        </div>

        <div className="tabs">
          {TABS.map((t) => (
            <button key={t.key} className={tab === t.key ? "tab active" : "tab"} onClick={() => setTab(t.key)}>{t.label}</button>
          ))}
        </div>

        {error && <div className="alert error">{error}</div>}
        {msg && <div className="alert success">{msg}</div>}

        <div className="panel">
          <h2>{editingId ? "Edit" : "Tambah"} {TABS.find((t) => t.key === tab).label}</h2>
          <form onSubmit={submit} className="form">
            {renderForm()}
            <div className="actions">
              <button type="submit" disabled={loading}>{loading ? "Menyimpan..." : (editingId ? "Simpan perubahan" : "Tambah")}</button>
              {editingId && <button type="button" className="secondary" onClick={() => { setEditingId(null); setForm(empty[tab]); }}>Batal</button>}
            </div>
          </form>
        </div>

        <div className="panel">
          <h2>Daftar {TABS.find((t) => t.key === tab).label}</h2>
          <div className="table-wrap">{renderTable()}</div>
        </div>
      </div>
    </div>
  );
}