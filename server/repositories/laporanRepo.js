const { pool } = require("../db");

async function getSummary() {
  const [[peserta]] = await pool.execute("SELECT COUNT(*) AS total FROM peserta");
  const [[pendaftaran]] = await pool.execute(
    "SELECT COUNT(*) AS total, SUM(status_pendaftaran='Aktif') AS aktif, SUM(status_pendaftaran='Menunggu') AS menunggu FROM pendaftaran"
  );
  const [[pembayaran]] = await pool.execute(
    "SELECT COUNT(*) AS total, COALESCE(SUM(CASE WHEN status_verifikasi='Diterima' THEN jumlah ELSE 0 END),0) AS total_diterima FROM pembayaran"
  );
  const [[pembayaranLunas]] = await pool.execute(
    "SELECT SUM(status_pembayaran='Lunas') AS lunas, SUM(status_pembayaran='BelumLunas') AS belum_lunas FROM pendaftaran"
  );
  const [[nilai]] = await pool.execute(
    "SELECT COUNT(*) AS total, SUM(status_kelulusan='Lulus') AS lulus, SUM(status_kelulusan='TidakLulus') AS tidak_lulus FROM nilai"
  );
  return {
    peserta: { total: Number(peserta.total || 0) },
    pendaftaran: { total: Number(pendaftaran.total || 0), aktif: Number(pendaftaran.aktif || 0), menunggu: Number(pendaftaran.menunggu || 0) },
    pembayaran: {
      total: Number(pembayaran.total || 0),
      lunas: Number(pembayaranLunas.lunas || 0),
      belum_lunas: Number(pembayaranLunas.belum_lunas || 0),
      total_diterima: Number(pembayaran.total_diterima || 0),
    },
    nilai: { total: Number(nilai.total || 0), lulus: Number(nilai.lulus || 0), tidak_lulus: Number(nilai.tidak_lulus || 0) },
  };
}

function periodWhere(column, dari, sampai, params) {
  let sql = "";
  if (dari) {
    sql += ` AND DATE(${column}) >= ?`;
    params.push(dari);
  }
  if (sampai) {
    sql += ` AND DATE(${column}) <= ?`;
    params.push(sampai);
  }
  return sql;
}

async function reportPeserta({ dari, sampai }) {
  const params = [];
  let sql = `SELECT p.id_peserta, p.nama_lengkap, a.email, p.no_hp, p.alamat, DATE_FORMAT(a.created_at,'%Y-%m-%d') AS tanggal_daftar_akun
             FROM peserta p JOIN akun a ON a.id_akun=p.id_akun WHERE 1=1`;
  sql += periodWhere("a.created_at", dari, sampai, params);
  sql += " ORDER BY p.id_peserta DESC";
  const [rows] = await pool.execute(sql, params);
  return rows;
}

async function reportKelas({ dari, sampai }) {
  const params = [];
  let sql = `SELECT k.id_kelas, k.nama_kelas, k.jadwal, pr.nama_program, i.nama_lengkap AS nama_instruktur,
                    COUNT(d.id_pendaftaran) AS jumlah_pendaftar
             FROM kelas k
             JOIN program_kursus pr ON pr.id_program=k.id_program
             JOIN instruktur i ON i.id_instruktur=k.id_instruktur
             LEFT JOIN pendaftaran d ON d.id_kelas=k.id_kelas
             WHERE 1=1`;
  if (dari) { sql += " AND EXISTS (SELECT 1 FROM pendaftaran d2 WHERE d2.id_kelas=k.id_kelas AND DATE(d2.tanggal_daftar) >= ?)"; params.push(dari); }
  if (sampai) { sql += " AND EXISTS (SELECT 1 FROM pendaftaran d3 WHERE d3.id_kelas=k.id_kelas AND DATE(d3.tanggal_daftar) <= ?)"; params.push(sampai); }
  sql += " GROUP BY k.id_kelas, k.nama_kelas, k.jadwal, pr.nama_program, i.nama_lengkap ORDER BY k.id_kelas DESC";
  const [rows] = await pool.execute(sql, params);
  return rows;
}

async function reportPembayaran({ dari, sampai }) {
  const params = [];
  let sql = `SELECT b.id_pembayaran, DATE_FORMAT(b.tanggal_bayar,'%Y-%m-%d') AS tanggal_bayar, b.metode, b.jumlah, b.status_verifikasi,
                    d.id_pendaftaran, d.status_pembayaran, d.total_tagihan,
                    ps.nama_lengkap AS nama_peserta, k.nama_kelas, pr.nama_program
             FROM pembayaran b
             JOIN pendaftaran d ON d.id_pendaftaran=b.id_pendaftaran
             JOIN peserta ps ON ps.id_peserta=d.id_peserta
             JOIN kelas k ON k.id_kelas=d.id_kelas
             JOIN program_kursus pr ON pr.id_program=k.id_program
             WHERE 1=1`;
  sql += periodWhere("b.tanggal_bayar", dari, sampai, params);
  sql += " ORDER BY b.id_pembayaran DESC";
  const [rows] = await pool.execute(sql, params);
  return rows;
}

async function reportNilai({ dari, sampai }) {
  const params = [];
  let sql = `SELECT n.id_nilai, n.nilai_akhir, n.status_kelulusan,
                    ps.nama_lengkap AS nama_peserta, k.nama_kelas, pr.nama_program, pr.nilai_minimal,
                    d.status_pembayaran, DATE_FORMAT(d.tanggal_daftar,'%Y-%m-%d') AS tanggal_daftar
             FROM nilai n
             JOIN pendaftaran d ON d.id_pendaftaran=n.id_pendaftaran
             JOIN peserta ps ON ps.id_peserta=d.id_peserta
             JOIN kelas k ON k.id_kelas=d.id_kelas
             JOIN program_kursus pr ON pr.id_program=k.id_program
             WHERE 1=1`;
  sql += periodWhere("d.tanggal_daftar", dari, sampai, params);
  sql += " ORDER BY n.id_nilai DESC";
  const [rows] = await pool.execute(sql, params);
  return rows;
}

async function reportSertifikat({ dari, sampai }) {
  const params = [];
  let sql = `SELECT s.id_sertifikat, s.nomor_sertifikat, s.status_pengajuan,
                    DATE_FORMAT(s.tanggal_pengajuan,'%Y-%m-%d') AS tanggal_pengajuan,
                    DATE_FORMAT(s.tanggal_disetujui,'%Y-%m-%d') AS tanggal_disetujui,
                    s.alasan_penolakan,
                    ps.nama_lengkap AS nama_peserta, k.nama_kelas, pr.nama_program
             FROM sertifikat s
             JOIN pendaftaran d ON d.id_pendaftaran=s.id_pendaftaran
             JOIN peserta ps ON ps.id_peserta=d.id_peserta
             JOIN kelas k ON k.id_kelas=d.id_kelas
             JOIN program_kursus pr ON pr.id_program=k.id_program
             WHERE 1=1`;
  sql += periodWhere("s.tanggal_pengajuan", dari, sampai, params);
  sql += " ORDER BY s.id_sertifikat DESC";
  const [rows] = await pool.execute(sql, params);
  return rows;
}

module.exports = { getSummary, reportPeserta, reportKelas, reportPembayaran, reportNilai, reportSertifikat };
