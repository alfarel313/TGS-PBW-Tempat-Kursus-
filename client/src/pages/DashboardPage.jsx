import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { masterApi } from "../api";

const roleDesc = {
  Admin: "Kelola data master, verifikasi pembayaran, dan pantau operasional kursus.",
  Instruktur: "Pantau jadwal mengajar, peserta kelas, materi, dan nilai.",
  Peserta: "Lihat kelas, pendaftaran, materi, nilai, dan sertifikat Anda.",
  Pimpinan: "Pantau laporan, dashboard, dan persetujuan sertifikat.",
};

export default function DashboardPage({ akun, peran, onLogout, loadDashboard }) {
  const [info, setInfo] = useState(null);
  const [error, setError] = useState("");
  const [counts, setCounts] = useState(null);

  useEffect(() => {
    loadDashboard()
      .then(setInfo)
      .catch((e) => setError(e.message || "Gagal memuat dashboard"));
  }, [loadDashboard]);

  useEffect(() => {
    if (peran !== "Admin") return;
    Promise.all([
      masterApi.programs.list(),
      masterApi.instruktur.list(),
      masterApi.kelas.list(),
      masterApi.peserta.list(),
    ])
      .then(([p, i, k, s]) => {
        setCounts({
          programs: p.data.length,
          instruktur: i.data.length,
          kelas: k.data.length,
          peserta: s.data.length,
        });
      })
      .catch(() => {});
  }, [peran]);

  const quickLinks =
    peran === "Admin"
      ? [
          { to: "/admin/master", title: "Data Master", desc: "Kelola program, instruktur, kelas, dan peserta." },
          { to: "/admin/pembayaran", title: "Pembayaran", desc: "Verifikasi transfer, tolak dengan alasan, dan catat pembayaran tunai." },
          { to: "/admin/sertifikat", title: "Sertifikat", desc: "Buat pengajuan manual dan pantau status persetujuan sertifikat." },
          { to: "/ganti-kata-sandi", title: "Keamanan Akun", desc: "Perbarui kata sandi akun Anda." },
        ]
      : peran === "Peserta"
      ? [
          { to: "/peserta/kelas", title: "Kelas & Pendaftaran", desc: "Lihat kelas tersedia, daftar kelas, dan pantau pendaftaran Anda." },
          { to: "/peserta/pembayaran", title: "Pembayaran", desc: "Kirim bukti transfer dan pantau status pembayaran Anda." },
          { to: "/peserta/materi", title: "Materi Kelas", desc: "Buka materi pertemuan untuk kelas yang sudah aktif." },
          { to: "/peserta/nilai", title: "Nilai & Kelulusan", desc: "Lihat nilai akhir dan status kelulusan Anda." },
          { to: "/peserta/sertifikat", title: "Sertifikat", desc: "Ajukan dan unduh sertifikat yang sudah disetujui." },
          { to: "/ganti-kata-sandi", title: "Keamanan Akun", desc: "Perbarui kata sandi akun Anda." },
        ]
      : peran === "Instruktur"
      ? [
          { to: "/instruktur/kelas", title: "Kelas & Materi", desc: "Lihat jadwal, peserta kelas, dan kelola pertemuan serta materi." },
          { to: "/ganti-kata-sandi", title: "Keamanan Akun", desc: "Perbarui kata sandi akun Anda." },
        ]
      : [
          { to: "/pimpinan/laporan", title: "Laporan & Dashboard", desc: "Lihat ringkasan dan unduh laporan PDF per periode." },
          { to: "/pimpinan/sertifikat", title: "Persetujuan Sertifikat", desc: "Tinjau, setujui, atau tolak pengajuan sertifikat." },
          { to: "/ganti-kata-sandi", title: "Keamanan Akun", desc: "Perbarui kata sandi akun Anda." },
        ];

  return (
    <div className="page dashboard-page">
      <div className="dashboard-shell">
        <aside className="side-panel">
          <div className="side-brand">
            <div className="side-brand-mark">SI</div>
            <div>
              <div className="side-brand-title">Kursus</div>
              <div className="side-brand-sub">Sistem Informasi</div>
            </div>
          </div>

          <div className="side-nav">
            <div className="side-nav-label">Menu</div>
            <Link className="side-link active" to={peran === "Admin" ? "/admin" : `/${peran.toLowerCase()}`}>Dashboard</Link>
            {peran === "Admin" && <Link className="side-link" to="/admin/master">Data Master</Link>}
            {peran === "Admin" && <Link className="side-link" to="/admin/pembayaran">Pembayaran</Link>}
            {peran === "Admin" && <Link className="side-link" to="/admin/sertifikat">Sertifikat</Link>}
            {peran === "Instruktur" && <Link className="side-link" to="/instruktur/kelas">Kelas & Materi</Link>}
            {peran === "Peserta" && <Link className="side-link" to="/peserta/kelas">Kelas & Pendaftaran</Link>}
            {peran === "Peserta" && <Link className="side-link" to="/peserta/pembayaran">Pembayaran</Link>}
            {peran === "Peserta" && <Link className="side-link" to="/peserta/materi">Materi Kelas</Link>}
            {peran === "Peserta" && <Link className="side-link" to="/peserta/nilai">Nilai & Kelulusan</Link>}
            {peran === "Peserta" && <Link className="side-link" to="/peserta/sertifikat">Sertifikat</Link>}
            {peran === "Pimpinan" && <Link className="side-link" to="/pimpinan/laporan">Laporan</Link>}
            {peran === "Pimpinan" && <Link className="side-link" to="/pimpinan/sertifikat">Sertifikat</Link>}
            <Link className="side-link" to="/ganti-kata-sandi">Ganti Kata Sandi</Link>
          </div>

          <div className="side-user">
            <div className="side-user-name">{akun?.email}</div>
            <div className="side-user-role">{akun?.peran}</div>
            <button className="secondary side-logout" onClick={onLogout}>Logout</button>
          </div>
        </aside>

        <main className="main-panel">
          <div className="hero-banner">
            <div>
              <p className="hero-eyebrow">Dashboard {peran}</p>
              <h1>Selamat datang, {peran}</h1>
              <p className="hero-sub">{roleDesc[peran] || "Kelola aktivitas Anda di sistem kursus."}</p>
            </div>
            <div className="hero-badge">
              <span className="hero-badge-label">Sesi aktif</span>
              <span className="hero-badge-value">{info?.area || peran.toLowerCase()}</span>
            </div>
          </div>

          {error && <div className="alert error">{error}</div>}
          {info && <div className="alert success">{info.message}</div>}

          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-label">Peran</div>
              <div className="stat-value">{peran}</div>
              <div className="stat-note">Akses sesuai hak peran</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Status</div>
              <div className="stat-value">Aktif</div>
              <div className="stat-note">Sesi login tersimpan aman</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Akun</div>
              <div className="stat-value stat-value-small">{akun?.email}</div>
              <div className="stat-note">Email terverifikasi di sistem</div>
            </div>
          </div>

          {peran === "Admin" && (
            <>
              <div className="section-head">
                <div>
                  <h2>Ringkasan Data Master</h2>
                  <p className="muted">Jumlah data yang sudah terdaftar di sistem.</p>
                </div>
                <Link className="btn" to="/admin/master">Buka Data Master</Link>
              </div>
              <div className="stats-grid stats-grid-4">
                <div className="stat-card accent">
                  <div className="stat-label">Program</div>
                  <div className="stat-value">{counts ? counts.programs : "-"}</div>
                  <div className="stat-note">Program kursus</div>
                </div>
                <div className="stat-card accent">
                  <div className="stat-label">Instruktur</div>
                  <div className="stat-value">{counts ? counts.instruktur : "-"}</div>
                  <div className="stat-note">Pengajar terdaftar</div>
                </div>
                <div className="stat-card accent">
                  <div className="stat-label">Kelas</div>
                  <div className="stat-value">{counts ? counts.kelas : "-"}</div>
                  <div className="stat-note">Kelas aktif/tersedia</div>
                </div>
                <div className="stat-card accent">
                  <div className="stat-label">Peserta</div>
                  <div className="stat-value">{counts ? counts.peserta : "-"}</div>
                  <div className="stat-note">Akun peserta</div>
                </div>
              </div>
            </>
          )}

          {peran === "Pimpinan" && info?.summary && (
            <>
              <div className="section-head">
                <div>
                  <h2>Ringkasan Operasional</h2>
                  <p className="muted">Ringkasan peserta, pendaftaran, pembayaran, dan nilai.</p>
                </div>
                <Link className="btn" to="/pimpinan/laporan">Buka Laporan</Link>
              </div>
              <div className="stats-grid stats-grid-4">
                <div className="stat-card accent">
                  <div className="stat-label">Peserta</div>
                  <div className="stat-value">{info.summary.peserta?.total ?? "-"}</div>
                  <div className="stat-note">Total peserta</div>
                </div>
                <div className="stat-card accent">
                  <div className="stat-label">Pendaftaran</div>
                  <div className="stat-value">{info.summary.pendaftaran?.total ?? "-"}</div>
                  <div className="stat-note">Aktif: {info.summary.pendaftaran?.aktif ?? 0} | Menunggu: {info.summary.pendaftaran?.menunggu ?? 0}</div>
                </div>
                <div className="stat-card accent">
                  <div className="stat-label">Pembayaran</div>
                  <div className="stat-value">{info.summary.pembayaran?.lunas ?? "-"}</div>
                  <div className="stat-note">Lunas (belum lunas: {info.summary.pembayaran?.belum_lunas ?? 0})</div>
                </div>
                <div className="stat-card accent">
                  <div className="stat-label">Nilai / Lulus</div>
                  <div className="stat-value">{info.summary.nilai?.lulus ?? "-"}</div>
                  <div className="stat-note">Lulus dari {info.summary.nilai?.total ?? 0} nilai</div>
                </div>
              </div>
            </>
          )}

          <div className="section-head">
            <div>
              <h2>Akses Cepat</h2>
              <p className="muted">Pintasan ke fitur yang tersedia untuk peran Anda.</p>
            </div>
          </div>
          <div className="quick-grid">
            {quickLinks.map((q) => (
              <Link key={q.to} to={q.to} className="quick-card">
                <div className="quick-card-title">{q.title}</div>
                <div className="quick-card-desc">{q.desc}</div>
                <div className="quick-card-cta">Buka &rarr;</div>
              </Link>
            ))}
            <div className="quick-card info">
              <div className="quick-card-title">Info Akses</div>
              <div className="quick-card-desc">
                Area ini khusus untuk peran <strong>{peran}</strong>. Mencoba membuka halaman peran lain akan ditolak.
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
