import request from "supertest";
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
const { createApp } = require("../../server/app.js");
const { pool } = require("../../server/db.js");

const app = createApp();

async function login(email, kata_sandi) {
  return request(app).post("/api/auth/login").send({ email, kata_sandi });
}

describe("US-12 & US-13 Sertifikat", () => {
  let adminCookie;
  let pimpinanCookie;
  let instrukturCookie;
  let pesertaCookie;
  let peserta2Cookie;
  let kelasId;
  let pendaftaranLulusLunas;
  let pendaftaranBelumLunas;
  let pendaftaranTidakLulus;
  let sertifikatId;

  const pass = "password123";
  const emailIns = "slice8.ins@kursus.local";
  const emailP1 = "slice8.p1@kursus.local";
  const emailP2 = "slice8.p2@kursus.local";

  beforeAll(async () => {
    const admin = await login("admin@kursus.local", "password123");
    expect(admin.status).toBe(200);
    adminCookie = admin.headers["set-cookie"];

    const pimp = await login("pimpinan@kursus.local", "password123");
    expect(pimp.status).toBe(200);
    pimpinanCookie = pimp.headers["set-cookie"];

    const prog = await request(app)
      .post("/api/master/programs")
      .set("Cookie", adminCookie)
      .send({ nama_program: "Slice8 Program", deskripsi: "d", biaya: 100000, kuota: 20, nilai_minimal: 70 });
    expect(prog.status).toBe(200);
    const programId = prog.body.data.id_program;

    const ins = await request(app)
      .post("/api/master/instruktur")
      .set("Cookie", adminCookie)
      .send({ nama_lengkap: "Slice8 Instruktur", email: emailIns, no_hp: "08", kata_sandi: pass });
    expect(ins.status).toBe(200);
    const instrukturId = ins.body.data.id_instruktur;

    const kelas = await request(app)
      .post("/api/master/kelas")
      .set("Cookie", adminCookie)
      .send({ nama_kelas: "Slice8 Kelas", id_program: programId, id_instruktur: instrukturId, jadwal: "Jumat 09:00" });
    expect(kelas.status).toBe(200);
    kelasId = kelas.body.data.id_kelas;

    for (const [nama, email] of [["Slice8 Peserta 1", emailP1], ["Slice8 Peserta 2", emailP2]]) {
      const reg = await request(app).post("/api/auth/register").send({
        nama_lengkap: nama, email, no_hp: "081", alamat: "Alamat", kata_sandi: pass,
      });
      expect(reg.status).toBe(201);
    }

    const loginIns = await login(emailIns, pass);
    instrukturCookie = loginIns.headers["set-cookie"];
    const loginP1 = await login(emailP1, pass);
    pesertaCookie = loginP1.headers["set-cookie"];
    const loginP2 = await login(emailP2, pass);
    peserta2Cookie = loginP2.headers["set-cookie"];

    // pendaftaran 1: akan lulus & lunas
    const d1 = await request(app).post("/api/pendaftaran").set("Cookie", pesertaCookie).send({ id_kelas: kelasId });
    expect(d1.status).toBe(201);
    pendaftaranLulusLunas = d1.body.data.id_pendaftaran;

    // pendaftaran 2: akan tidak lulus
    const d2 = await request(app).post("/api/pendaftaran").set("Cookie", pesertaCookie).send({ id_kelas: kelasId }).catch(() => null);
    // peserta sama tidak bisa daftar kelas sama; buat pendaftaran kedua lewat admin dengan peserta2
    const d2b = await request(app).post("/api/pendaftaran").set("Cookie", peserta2Cookie).send({ id_kelas: kelasId });
    expect(d2b.status).toBe(201);
    pendaftaranTidakLulus = d2b.body.data.id_pendaftaran;

    // pendaftaran 3: lulus tapi belum lunas (peserta1 di kelas lain) - buat kelas kedua
    const kelas2 = await request(app)
      .post("/api/master/kelas")
      .set("Cookie", adminCookie)
      .send({ nama_kelas: "Slice8 Kelas 2", id_program: programId, id_instruktur: instrukturId, jadwal: "Sabtu 09:00" });
    expect(kelas2.status).toBe(200);
    const d3 = await request(app).post("/api/pendaftaran").set("Cookie", pesertaCookie).send({ id_kelas: kelas2.body.data.id_kelas });
    expect(d3.status).toBe(201);
    pendaftaranBelumLunas = d3.body.data.id_pendaftaran;

    // lunasi pendaftaran 1 dan 2 via tunai (p3 sengaja belum lunas)
    const tunai1 = await request(app)
      .post("/api/pembayaran/admin/tunai")
      .set("Cookie", adminCookie)
      .send({ id_pendaftaran: pendaftaranLulusLunas, jumlah: 100000 });
    expect(tunai1.status).toBe(200);
    const tunai2 = await request(app)
      .post("/api/pembayaran/admin/tunai")
      .set("Cookie", adminCookie)
      .send({ id_pendaftaran: pendaftaranTidakLulus, jumlah: 100000 });
    expect(tunai2.status).toBe(200);

    // nilai: p1 lulus, p2 tidak lulus (tapi lunas), p3 lulus tapi belum lunas
    const n1 = await request(app).post("/api/nilai/instruktur").set("Cookie", instrukturCookie)
      .send({ id_pendaftaran: pendaftaranLulusLunas, nilai_akhir: 80 });
    expect(n1.status).toBe(200);
    const n2 = await request(app).post("/api/nilai/instruktur").set("Cookie", instrukturCookie)
      .send({ id_pendaftaran: pendaftaranTidakLulus, nilai_akhir: 60 });
    expect(n2.status).toBe(200);
    const n3 = await request(app).post("/api/nilai/instruktur").set("Cookie", instrukturCookie)
      .send({ id_pendaftaran: pendaftaranBelumLunas, nilai_akhir: 90 });
    expect(n3.status).toBe(200);
  });

  afterAll(async () => {
    await pool.execute(`DELETE s FROM sertifikat s JOIN pendaftaran d ON d.id_pendaftaran=s.id_pendaftaran JOIN kelas k ON k.id_kelas=d.id_kelas WHERE k.nama_kelas LIKE 'Slice8 %'`).catch(() => {});
    await pool.execute(`DELETE n FROM nilai n JOIN pendaftaran d ON d.id_pendaftaran=n.id_pendaftaran JOIN kelas k ON k.id_kelas=d.id_kelas WHERE k.nama_kelas LIKE 'Slice8 %'`).catch(() => {});
    await pool.execute(`DELETE b FROM pembayaran b JOIN pendaftaran d ON d.id_pendaftaran=b.id_pendaftaran JOIN kelas k ON k.id_kelas=d.id_kelas WHERE k.nama_kelas LIKE 'Slice8 %'`).catch(() => {});
    await pool.execute(`DELETE d FROM pendaftaran d JOIN kelas k ON k.id_kelas=d.id_kelas WHERE k.nama_kelas LIKE 'Slice8 %'`).catch(() => {});
    await pool.execute(`DELETE FROM kelas WHERE nama_kelas LIKE 'Slice8 %'`).catch(() => {});
    await pool.execute(`DELETE i FROM instruktur i JOIN akun a ON a.id_akun=i.id_akun WHERE a.email = ?`, [emailIns]).catch(() => {});
    await pool.execute(`DELETE p FROM peserta p JOIN akun a ON a.id_akun=p.id_akun WHERE a.email IN (?, ?)`, [emailP1, emailP2]).catch(() => {});
    await pool.execute(`DELETE FROM akun WHERE email IN (?, ?, ?)`, [emailIns, emailP1, emailP2]).catch(() => {});
    await pool.execute(`DELETE FROM program_kursus WHERE nama_program LIKE 'Slice8 %'`).catch(() => {});
  });

  it("US-12: pengajuan ditolak jika belum lunas atau belum lulus, berhasil jika lulus dan lunas", async () => {
    const belumLunas = await request(app)
      .post("/api/sertifikat/saya")
      .set("Cookie", pesertaCookie)
      .send({ id_pendaftaran: pendaftaranBelumLunas });
    expect(belumLunas.status).toBe(400);
    expect(belumLunas.body.message).toMatch(/lunas/i);

    const tidakLulus = await request(app)
      .post("/api/sertifikat/saya")
      .set("Cookie", peserta2Cookie)
      .send({ id_pendaftaran: pendaftaranTidakLulus });
    expect(tidakLulus.status).toBe(400);
    expect(tidakLulus.body.message).toMatch(/lulus/i);

    const ok = await request(app)
      .post("/api/sertifikat/saya")
      .set("Cookie", pesertaCookie)
      .send({ id_pendaftaran: pendaftaranLulusLunas });
    expect(ok.status).toBe(201);
    expect(ok.body.data.status_pengajuan).toBe("Diajukan");
    expect(ok.body.data.id_pendaftaran).toBe(pendaftaranLulusLunas);
    sertifikatId = ok.body.data.id_sertifikat;
  });

  it("US-12: pimpinan melihat daftar pengajuan, setuju/tolak; penolakan wajib beralasan", async () => {
    const list = await request(app).get("/api/sertifikat/pimpinan").set("Cookie", pimpinanCookie);
    expect(list.status).toBe(200);
    const row = list.body.data.find((r) => r.id_sertifikat === sertifikatId);
    expect(row).toBeTruthy();
    expect(row.nama_peserta).toBe("Slice8 Peserta 1");
    expect(row.status_pengajuan).toBe("Diajukan");

    const tolakTanpaAlasan = await request(app)
      .post(`/api/sertifikat/pimpinan/${sertifikatId}/keputusan`)
      .set("Cookie", pimpinanCookie)
      .send({ status_pengajuan: "Ditolak" });
    expect(tolakTanpaAlasan.status).toBe(400);
    expect(tolakTanpaAlasan.body.message).toMatch(/alasan/i);

    // tolak dulu lalu buat pengajuan baru untuk alur setuju (pakai admin ajukan ulang? tidak bisa duplikat unik)
    // jadi kita setujui saja pengajuan yang ada
    const setuju = await request(app)
      .post(`/api/sertifikat/pimpinan/${sertifikatId}/keputusan`)
      .set("Cookie", pimpinanCookie)
      .send({ status_pengajuan: "Disetujui" });
    expect(setuju.status).toBe(200);
    expect(setuju.body.data.status_pengajuan).toBe("Disetujui");
    expect(setuju.body.data.nomor_sertifikat).toMatch(/^CERT-\d{4}-/);
  });

  it("US-12: admin bisa membuat pengajuan manual dan melihat status persetujuan", async () => {
    // pendaftaranTidakLulus sudah lunas dari setup; perbaiki nilai jadi lulus lalu admin ajukan manual
    const nilai = await request(app).post("/api/nilai/instruktur").set("Cookie", instrukturCookie)
      .send({ id_pendaftaran: pendaftaranTidakLulus, nilai_akhir: 75 });
    expect(nilai.status).toBe(200);

    const ajukan = await request(app)
      .post("/api/sertifikat/admin")
      .set("Cookie", adminCookie)
      .send({ id_pendaftaran: pendaftaranTidakLulus });
    expect(ajukan.status).toBe(201);
    expect(ajukan.body.data.status_pengajuan).toBe("Diajukan");

    const list = await request(app).get("/api/sertifikat/admin").set("Cookie", adminCookie);
    expect(list.status).toBe(200);
    const row = list.body.data.find((r) => r.id_pendaftaran === pendaftaranTidakLulus);
    expect(row).toBeTruthy();
    expect(row.status_pengajuan).toBe("Diajukan");
  });

  it("US-13: sertifikat hanya bisa diunduh setelah disetujui dan PDF memuat nomor, data peserta, program", async () => {
    const detail = await request(app).get("/api/sertifikat/saya").set("Cookie", pesertaCookie);
    const approved = detail.body.data.find((r) => r.id_sertifikat === sertifikatId);
    expect(approved.status_pengajuan).toBe("Disetujui");
    expect(approved.nomor_sertifikat).toMatch(/^CERT-\d{4}-/);

    const res = await request(app)
      .get(`/api/sertifikat/${sertifikatId}/unduh`)
      .set("Cookie", pesertaCookie)
      .buffer(true)
      .parse((res2, cb) => {
        const chunks = [];
        res2.on("data", (c) => chunks.push(c));
        res2.on("end", () => cb(null, Buffer.concat(chunks)));
      });
    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toMatch(/application\/pdf/);
    expect(res.headers["content-disposition"]).toMatch(/attachment/);
    expect(res.body.slice(0, 4).toString()).toBe("%PDF");
    // pdfkit stores text as hex glyph IDs in content stream; hex chars appear as ASCII bytes
    const raw = res.body.toString("latin1");
    const asHex = (s) => Buffer.from(s, "utf8").toString("hex");
    expect(raw).toContain(asHex("Slice8")); // nama peserta & program
    expect(raw).toContain(asHex(approved.nomor_sertifikat.slice(5))); // nomor (tahun-urutan)

    // yang belum disetujui (pendaftaranTidakLulus baru diajukan) tidak bisa diunduh
    const list = await request(app).get("/api/sertifikat/saya").set("Cookie", peserta2Cookie);
    const pending = list.body.data.find((r) => r.id_pendaftaran === pendaftaranTidakLulus);
    expect(pending).toBeTruthy();
    const blocked = await request(app)
      .get(`/api/sertifikat/${pending.id_sertifikat}/unduh`)
      .set("Cookie", peserta2Cookie);
    expect(blocked.status).toBe(400);
    expect(blocked.body.message).toMatch(/disetujui/i);

    // peserta lain tidak boleh unduh sertifikat orang lain
    const forbidden = await request(app)
      .get(`/api/sertifikat/${sertifikatId}/unduh`)
      .set("Cookie", peserta2Cookie);
    expect(forbidden.status).toBe(403);
  });
});
