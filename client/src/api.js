async function api(path, options = {}) {
  const res = await fetch(path, {
    credentials: "include",
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || "Terjadi kesalahan");
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

async function apiForm(path, formData) {
  const res = await fetch(path, {
    method: "POST",
    credentials: "include",
    body: formData,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || "Terjadi kesalahan");
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export function login(email, kata_sandi) {
  return api("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, kata_sandi }),
  });
}

export function logout() {
  return api("/api/auth/logout", { method: "POST" });
}

export function me() {
  return api("/api/auth/me");
}

export function changePassword(kata_sandi_lama, kata_sandi_baru) {
  return api("/api/auth/change-password", {
    method: "POST",
    body: JSON.stringify({ kata_sandi_lama, kata_sandi_baru }),
  });
}

export function getDashboard(peran) {
  const map = {
    Admin: "/api/dashboard/admin",
    Pimpinan: "/api/dashboard/pimpinan",
    Instruktur: "/api/dashboard/instruktur",
    Peserta: "/api/dashboard/peserta",
  };
  return api(map[peran]);
}

function crud(base) {
  return {
    list: () => api(base),
    create: (body) => api(base, { method: "POST", body: JSON.stringify(body) }),
    update: (id, body) => api(`${base}/${id}`, { method: "PUT", body: JSON.stringify(body) }),
    remove: (id) => api(`${base}/${id}`, { method: "DELETE" }),
  };
}

export const masterApi = {
  programs: crud("/api/master/programs"),
  instruktur: crud("/api/master/instruktur"),
  peserta: crud("/api/master/peserta"),
  kelas: crud("/api/master/kelas"),
};

export function register(body) {
  return api("/api/auth/register", { method: "POST", body: JSON.stringify(body) });
}

export function listKelasTersedia() {
  return api("/api/pendaftaran/kelas");
}

export function daftarKelas(id_kelas) {
  return api("/api/pendaftaran", { method: "POST", body: JSON.stringify({ id_kelas }) });
}

export function listPendaftaranSaya() {
  return api("/api/pendaftaran/saya");
}

export function listPembayaranSaya() {
  return api("/api/pembayaran/saya");
}

export function uploadBuktiTransfer({ id_pendaftaran, jumlah, file }) {
  const fd = new FormData();
  fd.append("id_pendaftaran", String(id_pendaftaran));
  fd.append("jumlah", String(jumlah));
  fd.append("bukti_transfer", file);
  return apiForm("/api/pembayaran/transfer", fd);
}

export function adminListPendingTransfer() {
  return api("/api/pembayaran/admin/pending");
}

export function adminListPendaftaran() {
  return api("/api/pembayaran/admin/pendaftaran");
}

export function adminVerifikasiTransfer(id, body) {
  return api(`/api/pembayaran/admin/${id}/verifikasi`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function adminCatatTunai(body) {
  return api("/api/pembayaran/admin/tunai", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

// Instruktur
export function listKelasInstruktur() {
  return api("/api/instruktur/kelas");
}

export function listPesertaKelasInstruktur(idKelas) {
  return api(`/api/instruktur/kelas/${idKelas}/peserta`);
}

export function listPertemuanKelasInstruktur(idKelas) {
  return api(`/api/instruktur/kelas/${idKelas}/pertemuan`);
}

export function createPertemuan(idKelas, body) {
  return api(`/api/instruktur/kelas/${idKelas}/pertemuan`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function updatePertemuan(id, body) {
  return api(`/api/instruktur/pertemuan/${id}`, {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

export function deletePertemuan(id) {
  return api(`/api/instruktur/pertemuan/${id}`, { method: "DELETE" });
}

export function createMateri(idPertemuan, { judul_materi, jenis_materi, tautan, file }) {
  const fd = new FormData();
  fd.append("judul_materi", judul_materi);
  fd.append("jenis_materi", jenis_materi);
  if (jenis_materi === "Tautan") fd.append("tautan", tautan || "");
  if (jenis_materi === "File" && file) fd.append("file", file);
  return apiForm(`/api/instruktur/pertemuan/${idPertemuan}/materi`, fd);
}

export function updateMateri(id, { judul_materi, jenis_materi, tautan, file }) {
  const fd = new FormData();
  fd.append("judul_materi", judul_materi);
  fd.append("jenis_materi", jenis_materi);
  if (jenis_materi === "Tautan") fd.append("tautan", tautan || "");
  if (jenis_materi === "File" && file) fd.append("file", file);
  return fetch(`/api/instruktur/materi/${id}`, {
    method: "PUT",
    credentials: "include",
    body: fd,
  }).then(async (res) => {
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.message || "Terjadi kesalahan");
      err.status = res.status;
      throw err;
    }
    return data;
  });
}

export function deleteMateri(id) {
  return api(`/api/instruktur/materi/${id}`, { method: "DELETE" });
}

// Peserta materi
export function getMateriKelasPeserta(idKelas) {
  return api(`/api/materi/kelas/${idKelas}`);
}

// Slice 5
export function adminDaftarkanPesertaManual(body) {
  return api("/api/pendaftaran/admin/manual", { method: "POST", body: JSON.stringify(body) });
}

export function getKartuPeserta(id) {
  return api(`/api/pendaftaran/${id}/kartu`);
}


// Nilai (Slice 7)
export function listNilaiKelasInstruktur(idKelas) {
  return api(`/api/nilai/instruktur/kelas/${idKelas}`);
}

export function simpanNilai(body) {
  return api('/api/nilai/instruktur', { method: 'POST', body: JSON.stringify(body) });
}

export function listNilaiSaya() {
  return api('/api/nilai/saya');
}

// Sertifikat (Slice 8)
export function listSertifikatSaya() {
  return api('/api/sertifikat/saya');
}

export function ajukanSertifikat(id_pendaftaran) {
  return api('/api/sertifikat/saya', { method: 'POST', body: JSON.stringify({ id_pendaftaran }) });
}

export function listSertifikatAdmin() {
  return api('/api/sertifikat/admin');
}

export function adminAjukanSertifikat(id_pendaftaran) {
  return api('/api/sertifikat/admin', { method: 'POST', body: JSON.stringify({ id_pendaftaran }) });
}

export function listSertifikatPimpinan() {
  return api('/api/sertifikat/pimpinan');
}

export function keputusanSertifikat(id, body) {
  return api(`/api/sertifikat/pimpinan/${id}/keputusan`, { method: 'POST', body: JSON.stringify(body) });
}

export function unduhSertifikatUrl(id) {
  return `/api/sertifikat/${id}/unduh`;
}

export function adminResetPasswordAkun(idAkun, kata_sandi_baru) {
  return api('/api/master/akun/' + idAkun + '/reset-password', { method: 'POST', body: JSON.stringify({ kata_sandi_baru }) });
}

export function getLaporan(jenis, { dari = '', sampai = '' } = {}) {
  const params = new URLSearchParams();
  if (dari) params.set('dari', dari);
  if (sampai) params.set('sampai', sampai);
  const q = params.toString();
  return api('/api/laporan/' + jenis + (q ? '?' + q : ''));
}

export function getLaporanPdfUrl(jenis, { dari = '', sampai = '' } = {}) {
  const params = new URLSearchParams();
  if (dari) params.set('dari', dari);
  if (sampai) params.set('sampai', sampai);
  const q = params.toString();
  return '/api/laporan/' + jenis + '/pdf' + (q ? '?' + q : '');
}
