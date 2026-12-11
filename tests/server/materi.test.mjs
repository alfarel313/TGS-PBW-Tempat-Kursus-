import request from "supertest";
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createRequire } from "module";
import path from "path";
import fs from "fs";

const require = createRequire(import.meta.url);
const { createApp } = require("../../server/app.js");
const { pool } = require("../../server/db.js");

const app = createApp();

async function login(email, kata_sandi) {
  return request(app).post("/api/auth/login").send({ email, kata_sandi });
}

describe("US-8 & US-9 Instruktur kelas, pertemuan, materi", () => {
  let adminCookie;
  let instruktur1Cookie;
  let instruktur2Cookie;
  let pesertaAktifCookie;
  let pesertaLainCookie;
  let kelas1Id;
  let kelas2Id;
  let pendaftaranAktifId;

  const pass = "password123";
  const emailIns1 = "slice6.ins1@kursus.local";
  const emailIns2 = "slice6.ins2@kursus.local";
  const emailPesertaAktif = "slice6.aktif@kursus.local";
  const emailPesertaLain = "slice6.lain@kursus.local";

  beforeAll(async () => {
    const admin = await login("admin@kursus.local", "password123");
    expect(admin.status).toBe(200);
    adminCookie = admin.headers["set-cookie"];

    const prog = await request(app)
      .post("/api/master/programs")
      .set("Cookie", adminCookie)
      .send({ nama_program: "Slice6 Program", deskripsi: "d", biaya: 100000, kuota: 10, nilai_minimal: 70 });
    expect(prog.status).toBe(200);
    const programId = prog.body.data.id_program;

    const ins1 = await request(app)
      .post("/api/master/instruktur")
      .set("Cookie", adminCookie)
      .send({ nama_lengkap: "Slice6 Instruktur 1", email: emailIns1, no_hp: "08", kata_sandi: pass });
    expect(ins1.status).toBe(200);
    const ins1Id = ins1.body.data.id_instruktur;

    const ins2 = await request(app)
      .post("/api/master/instruktur")
      .set("Cookie", adminCookie)
      .send({ nama_lengkap: "Slice6 Instruktur 2", email: emailIns2, no_hp: "08", kata_sandi: pass });
    expect(ins2.status).toBe(200);
    const ins2Id = ins2.body.data.id_instruktur;

    const k1 = await request(app)
      .post("/api/master/kelas")
      .set("Cookie", adminCookie)
      .send({ nama_kelas: "Slice6 Kelas 1", id_program: programId, id_instruktur: ins1Id, jadwal: "Senin 09:00" });
    expect(k1.status).toBe(200);
    kelas1Id = k1.body.data.id_kelas;

    const k2 = await request(app)
      .post("/api/master/kelas")
      .set("Cookie", adminCookie)
      .send({ nama_kelas: "Slice6 Kelas 2", id_program: programId, id_instruktur: ins2Id, jadwal: "Selasa 09:00" });
    expect(k2.status).toBe(200);
    kelas2Id = k2.body.data.id_kelas;

    const regAktif = await request(app).post("/api/auth/register").send({
      nama_lengkap: "Slice6 Peserta Aktif",
      email: emailPesertaAktif,
      no_hp: "081",
      alamat: "Alamat",
      kata_sandi: pass,
    });
    expect(regAktif.status).toBe(201);
    const regLain = await request(app).post("/api/auth/register").send({
      nama_lengkap: "Slice6 Peserta Lain",
      email: emailPesertaLain,
      no_hp: "082",
      alamat: "Alamat",
      kata_sandi: pass,
    });
    expect(regLain.status).toBe(201);

    const loginIns1 = await login(emailIns1, pass);
    instruktur1Cookie = loginIns1.headers["set-cookie"];
    const loginIns2 = await login(emailIns2, pass);
    instruktur2Cookie = loginIns2.headers["set-cookie"];
    const loginAktif = await login(emailPesertaAktif, pass);
    pesertaAktifCookie = loginAktif.headers["set-cookie"];
    const loginLain = await login(emailPesertaLain, pass);
    pesertaLainCookie = loginLain.headers["set-cookie"];

    const daftar = await request(app).post("/api/pendaftaran").set("Cookie", pesertaAktifCookie).send({ id_kelas: kelas1Id });
    expect(daftar.status).toBe(201);
    pendaftaranAktifId = daftar.body.data.id_pendaftaran;

    const tunai = await request(app)
      .post("/api/pembayaran/admin/tunai")
      .set("Cookie", adminCookie)
      .send({ id_pendaftaran: pendaftaranAktifId, jumlah: 100000 });
    expect(tunai.status).toBe(200);
  });

  afterAll(async () => {
    const [files] = await pool
      .execute(
        `SELECT m.file_path FROM materi m
         JOIN pertemuan p ON p.id_pertemuan = m.id_pertemuan
         JOIN kelas k ON k.id_kelas = p.id_kelas
         WHERE k.nama_kelas LIKE 'Slice6 %' AND m.file_path IS NOT NULL`
      )
      .catch(() => [[]]);
    for (const r of files || []) {
      if (r.file_path) {
        const fp = path.join(process.cwd(), r.file_path);
        if (fs.existsSync(fp)) fs.unlinkSync(fp);
      }
    }

    await pool.execute(`DELETE m FROM materi m JOIN pertemuan p ON p.id_pertemuan=m.id_pertemuan JOIN kelas k ON k.id_kelas=p.id_kelas WHERE k.nama_kelas LIKE 'Slice6 %'`).catch(() => {});
    await pool.execute(`DELETE p FROM pertemuan p JOIN kelas k ON k.id_kelas=p.id_kelas WHERE k.nama_kelas LIKE 'Slice6 %'`).catch(() => {});
    await pool.execute(`DELETE b FROM pembayaran b JOIN pendaftaran d ON d.id_pendaftaran=b.id_pendaftaran JOIN kelas k ON k.id_kelas=d.id_kelas WHERE k.nama_kelas LIKE 'Slice6 %'`).catch(() => {});
    await pool.execute(`DELETE d FROM pendaftaran d JOIN kelas k ON k.id_kelas=d.id_kelas WHERE k.nama_kelas LIKE 'Slice6 %'`).catch(() => {});
    await pool.execute(`DELETE FROM kelas WHERE nama_kelas LIKE 'Slice6 %'`).catch(() => {});
    await pool.execute(`DELETE i FROM instruktur i JOIN akun a ON a.id_akun=i.id_akun WHERE a.email IN (?, ?)`, [emailIns1, emailIns2]).catch(() => {});
    await pool.execute(`DELETE p FROM peserta p JOIN akun a ON a.id_akun=p.id_akun WHERE a.email IN (?, ?)`, [emailPesertaAktif, emailPesertaLain]).catch(() => {});
    await pool.execute(`DELETE FROM akun WHERE email IN (?, ?, ?, ?)`, [emailIns1, emailIns2, emailPesertaAktif, emailPesertaLain]).catch(() => {});
    await pool.execute(`DELETE FROM program_kursus WHERE nama_program LIKE 'Slice6 %'`).catch(() => {});
  });

  it("US-8: instruktur hanya melihat jadwal dan peserta kelas yang ia ajar", async () => {
    const myKelas = await request(app).get("/api/instruktur/kelas").set("Cookie", instruktur1Cookie);
    expect(myKelas.status).toBe(200);
    const ids = myKelas.body.data.map((k) => k.id_kelas);
    expect(ids).toContain(kelas1Id);
    expect(ids).not.toContain(kelas2Id);
    const mine = myKelas.body.data.find((k) => k.id_kelas === kelas1Id);
    expect(mine.jadwal).toBe("Senin 09:00");

    const pesertaRes = await request(app).get(`/api/instruktur/kelas/${kelas1Id}/peserta`).set("Cookie", instruktur1Cookie);
    expect(pesertaRes.status).toBe(200);
    expect(pesertaRes.body.data.some((p) => p.nama_peserta === "Slice6 Peserta Aktif")).toBe(true);

    const forbidden = await request(app).get(`/api/instruktur/kelas/${kelas2Id}/peserta`).set("Cookie", instruktur1Cookie);
    expect(forbidden.status).toBe(403);
  });

  it("US-9: instruktur bisa tambah, ubah, hapus pertemuan dan materi (file atau tautan)", async () => {
    const p1 = await request(app)
      .post(`/api/instruktur/kelas/${kelas1Id}/pertemuan`)
      .set("Cookie", instruktur1Cookie)
      .send({ judul_pertemuan: "Pertemuan 1", tanggal_pertemuan: "2026-12-01" });
    expect(p1.status).toBe(200);
    const pertemuanId = p1.body.data.id_pertemuan;

    const p1u = await request(app)
      .put(`/api/instruktur/pertemuan/${pertemuanId}`)
      .set("Cookie", instruktur1Cookie)
      .send({ judul_pertemuan: "Pertemuan 1 Updated", tanggal_pertemuan: "2026-12-02" });
    expect(p1u.status).toBe(200);
    expect(p1u.body.data.judul_pertemuan).toBe("Pertemuan 1 Updated");

    const mLink = await request(app)
      .post(`/api/instruktur/pertemuan/${pertemuanId}/materi`)
      .set("Cookie", instruktur1Cookie)
      .field("judul_materi", "Materi Link")
      .field("jenis_materi", "Tautan")
      .field("tautan", "https://example.com/materi");
    expect(mLink.status).toBe(200);
    expect(mLink.body.data.jenis_materi).toBe("Tautan");
    const materiLinkId = mLink.body.data.id_materi;

    const mLinkU = await request(app)
      .put(`/api/instruktur/materi/${materiLinkId}`)
      .set("Cookie", instruktur1Cookie)
      .field("judul_materi", "Materi Link Updated")
      .field("jenis_materi", "Tautan")
      .field("tautan", "https://example.com/baru");
    expect(mLinkU.status).toBe(200);
    expect(mLinkU.body.data.judul_materi).toBe("Materi Link Updated");

    const mFile = await request(app)
      .post(`/api/instruktur/pertemuan/${pertemuanId}/materi`)
      .set("Cookie", instruktur1Cookie)
      .field("judul_materi", "Materi File")
      .field("jenis_materi", "File")
      .attach("file", Buffer.from("hello materi", "utf-8"), { filename: "materi.txt", contentType: "text/plain" });
    expect(mFile.status).toBe(200);
    expect(mFile.body.data.jenis_materi).toBe("File");
    expect(mFile.body.data.file_path).toMatch(/uploads\/materi\//);
    const materiFileId = mFile.body.data.id_materi;

    const mFileU = await request(app)
      .put(`/api/instruktur/materi/${materiFileId}`)
      .set("Cookie", instruktur1Cookie)
      .field("judul_materi", "Materi File Updated")
      .field("jenis_materi", "File");
    expect(mFileU.status).toBe(200);
    expect(mFileU.body.data.file_path).toBe(mFile.body.data.file_path);

    const list = await request(app).get(`/api/instruktur/kelas/${kelas1Id}/pertemuan`).set("Cookie", instruktur1Cookie);
    expect(list.status).toBe(200);
    expect(list.body.data.pertemuan.some((x) => x.id_pertemuan === pertemuanId)).toBe(true);
    expect(list.body.data.materi.some((x) => x.id_materi === materiLinkId)).toBe(true);
    expect(list.body.data.materi.some((x) => x.id_materi === materiFileId)).toBe(true);

    const delM = await request(app).delete(`/api/instruktur/materi/${materiLinkId}`).set("Cookie", instruktur1Cookie);
    expect(delM.status).toBe(200);

    const delP = await request(app).delete(`/api/instruktur/pertemuan/${pertemuanId}`).set("Cookie", instruktur1Cookie);
    expect(delP.status).toBe(200);

    const list2 = await request(app).get(`/api/instruktur/kelas/${kelas1Id}/pertemuan`).set("Cookie", instruktur1Cookie);
    expect(list2.body.data.pertemuan.some((x) => x.id_pertemuan === pertemuanId)).toBe(false);
  });

  it("US-9: peserta dengan pendaftaran Aktif di kelas tersebut bisa membuka materi; peserta lain ditolak", async () => {
    const p = await request(app)
      .post(`/api/instruktur/kelas/${kelas1Id}/pertemuan`)
      .set("Cookie", instruktur1Cookie)
      .send({ judul_pertemuan: "Pertemuan Akses", tanggal_pertemuan: "2026-12-10" });
    expect(p.status).toBe(200);
    const pertemuanId = p.body.data.id_pertemuan;

    const mFile = await request(app)
      .post(`/api/instruktur/pertemuan/${pertemuanId}/materi`)
      .set("Cookie", instruktur1Cookie)
      .field("judul_materi", "File Rahasia")
      .field("jenis_materi", "File")
      .attach("file", Buffer.from("isi rahasia", "utf-8"), { filename: "rahasia.txt", contentType: "text/plain" });
    expect(mFile.status).toBe(200);
    const filename = path.basename(mFile.body.data.file_path);

    const listAktif = await request(app).get(`/api/materi/kelas/${kelas1Id}`).set("Cookie", pesertaAktifCookie);
    expect(listAktif.status).toBe(200);
    expect(listAktif.body.data.materi.some((m) => m.file_path === mFile.body.data.file_path)).toBe(true);

    const fileRes = await request(app).get(`/api/instruktur/materi/file/${filename}`).set("Cookie", pesertaAktifCookie);
    expect(fileRes.status).toBe(200);
    expect(fileRes.text).toContain("isi rahasia");

    const listLain = await request(app).get(`/api/materi/kelas/${kelas1Id}`).set("Cookie", pesertaLainCookie);
    expect(listLain.status).toBe(403);

    const fileLain = await request(app).get(`/api/instruktur/materi/file/${filename}`).set("Cookie", pesertaLainCookie);
    expect(fileLain.status).toBe(403);

    const fileIns = await request(app).get(`/api/instruktur/materi/file/${filename}`).set("Cookie", instruktur1Cookie);
    expect(fileIns.status).toBe(200);

    const fileIns2 = await request(app).get(`/api/instruktur/materi/file/${filename}`).set("Cookie", instruktur2Cookie);
    expect(fileIns2.status).toBe(403);
  });
});
