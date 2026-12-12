const { pool } = require("../db");

async function findByPendaftaran(idPendaftaran, db = pool) {
  const [rows] = await db.execute(
    `SELECT id_sertifikat, id_pendaftaran, nomor_sertifikat, status_pengajuan, alasan_penolakan, tanggal_pengajuan, tanggal_disetujui
     FROM sertifikat WHERE id_pendaftaran = ? LIMIT 1`,
    [idPendaftaran]
  );
  return rows[0] || null;
}

async function findById(id, db = pool) {
  const [rows] = await db.execute(
    `SELECT s.id_sertifikat, s.id_pendaftaran, s.nomor_sertifikat, s.status_pengajuan, s.alasan_penolakan, s.tanggal_pengajuan, s.tanggal_disetujui,
            d.id_peserta, d.status_pembayaran, d.status_pendaftaran,
            ps.nama_lengkap, ps.no_hp, ps.alamat, a.email,
            k.nama_kelas, k.jadwal,
            pr.nama_program, pr.deskripsi AS deskripsi_program, pr.nilai_minimal,
            n.nilai_akhir, n.status_kelulusan
     FROM sertifikat s
     JOIN pendaftaran d ON d.id_pendaftaran = s.id_pendaftaran
     JOIN peserta ps ON ps.id_peserta = d.id_peserta
     JOIN akun a ON a.id_akun = ps.id_akun
     JOIN kelas k ON k.id_kelas = d.id_kelas
     JOIN program_kursus pr ON pr.id_program = k.id_program
     LEFT JOIN nilai n ON n.id_pendaftaran = d.id_pendaftaran
     WHERE s.id_sertifikat = ? LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

async function listByPeserta(idPeserta, db = pool) {
  const [rows] = await db.execute(
    `SELECT s.id_sertifikat, s.id_pendaftaran, s.nomor_sertifikat, s.status_pengajuan, s.alasan_penolakan, s.tanggal_pengajuan, s.tanggal_disetujui,
            d.status_pembayaran, d.status_pendaftaran,
            k.nama_kelas, pr.nama_program, pr.nilai_minimal,
            n.nilai_akhir, n.status_kelulusan
     FROM sertifikat s
     JOIN pendaftaran d ON d.id_pendaftaran = s.id_pendaftaran
     JOIN kelas k ON k.id_kelas = d.id_kelas
     JOIN program_kursus pr ON pr.id_program = k.id_program
     LEFT JOIN nilai n ON n.id_pendaftaran = d.id_pendaftaran
     WHERE d.id_peserta = ?
     ORDER BY s.id_sertifikat DESC`,
    [idPeserta]
  );
  return rows;
}

async function listAll(db = pool) {
  const [rows] = await db.execute(
    `SELECT s.id_sertifikat, s.id_pendaftaran, s.nomor_sertifikat, s.status_pengajuan, s.alasan_penolakan, s.tanggal_pengajuan, s.tanggal_disetujui,
            d.status_pembayaran, d.status_pendaftaran,
            ps.nama_lengkap AS nama_peserta, a.email,
            k.nama_kelas, pr.nama_program,
            n.nilai_akhir, n.status_kelulusan
     FROM sertifikat s
     JOIN pendaftaran d ON d.id_pendaftaran = s.id_pendaftaran
     JOIN peserta ps ON ps.id_peserta = d.id_peserta
     JOIN akun a ON a.id_akun = ps.id_akun
     JOIN kelas k ON k.id_kelas = d.id_kelas
     JOIN program_kursus pr ON pr.id_program = k.id_program
     LEFT JOIN nilai n ON n.id_pendaftaran = d.id_pendaftaran
     ORDER BY s.id_sertifikat DESC`
  );
  return rows;
}

async function createPengajuan(idPendaftaran, db = pool) {
  const [result] = await db.execute(
    `INSERT INTO sertifikat (id_pendaftaran, status_pengajuan) VALUES (?, 'Diajukan')`,
    [idPendaftaran]
  );
  return result.insertId;
}

async function updateKeputusan(id, { status_pengajuan, alasan_penolakan, nomor_sertifikat, tanggal_disetujui }, db = pool) {
  await db.execute(
    `UPDATE sertifikat
     SET status_pengajuan = ?, alasan_penolakan = ?, nomor_sertifikat = ?, tanggal_disetujui = ?
     WHERE id_sertifikat = ?`,
    [status_pengajuan, alasan_penolakan || null, nomor_sertifikat || null, tanggal_disetujui || null, id]
  );
}

module.exports = {
  findByPendaftaran,
  findById,
  listByPeserta,
  listAll,
  createPengajuan,
  updateKeputusan,
};
