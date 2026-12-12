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

describe("US-10 & US-11 Nilai dan kelulusan", () => {
  let adminCookie;
  let instrukturCookie;
  let peserta1Cookie;
  let peserta2Cookie;
  let kelasId;
  let pendaftaran1Id;
  let pendaftaran2Id;

  const pass = "password123";
  const emailIns = "slice7.ins@kursus.local";
  const emailP1 = "slice7.p1@kursus.local";
  const emailP2 = "slice7.p2@kursus.local";

  beforeAll(async () => {
    const admin = await login("admin@kursus.local", "password123");
    expect(admin.status).toBe(200);
    adminCookie = admin.headers["set-cookie"];

    const prog = await request(app)
      .post("/api/master/programs")
      .set("Cookie", adminCookie)
      .send({ nama_program: "Slice7 Program", deskripsi: "d", biaya: 100000, kuota: 10, nilai_minimal: 70 });
    expect(prog.status).toBe(200);
    const programId = prog.body.data.id_program;

    const ins = await request(app)
      .post("/api/master/instruktur")
      .set("Cookie", adminCookie)
      .send({ nama_lengkap: "Slice7 Instruktur", email: emailIns, no_hp: "08", kata_sandi: pass });
    expect(ins.status).toBe(200);
    const instrukturId = ins.body.data.id_instruktur;

    const kelas = await request(app)
      .post("/api/master/kelas")
      .set("Cookie", adminCookie)
      .send({ nama_kelas: "Slice7 Kelas", id_program: programId, id_instruktur: instrukturId, jadwal: "Senin 09:00" });
    expect(kelas.status).toBe(200);
    kelasId = kelas.body.data.id_kelas;

    const reg1 = await request(app).post("/api/auth/register").send({
      nama_lengkap: "Slice7 Peserta 1",
      email: emailP1,
      no_hp: "081",
      alamat: "Alamat",
      kata_sandi: pass,
    });
    expect(reg1.status).toBe(201);
    const reg2 = await request(app).post("/api/auth/register").send({
      nama_lengkap: "Slice7 Peserta 2",
      email: emailP2,
      no_hp: "082",
      alamat: "Alamat",
      kata_sandi: pass,
    });
    expect(reg2.status).toBe(201);

    const loginIns = await login(emailIns, pass);
    instrukturCookie = loginIns.headers["set-cookie"];
    const loginP1 = await login(emailP1, pass);
    peserta1Cookie = loginP1.headers["set-cookie"];
    const loginP2 = await login(emailP2, pass);
    peserta2Cookie = loginP2.headers["set-cookie"];

    const d1 = await request(app).post("/api/pendaftaran").set("Cookie", peserta1Cookie).send({ id_kelas: kelasId });
    expect(d1.status).toBe(201);
    pendaftaran1Id = d1.body.data.id_pendaftaran;

    const d2 = await request(app).post("/api/pendaftaran").set("Cookie", peserta2Cookie).send({ id_kelas: kelasId });
    expect(d2.status).toBe(201);
    pendaftaran2Id = d2.body.data.id_pendaftaran;
  });

  afterAll(async () => {
    await pool.execute(`DELETE n FROM nilai n JOIN pendaftaran d ON d.id_pendaftaran=n.id_pendaftaran JOIN kelas k ON k.id_kelas=d.id_kelas WHERE k.nama_kelas LIKE 'Slice7 %'`).catch(() => {});
    await pool.execute(`DELETE b FROM pembayaran b JOIN pendaftaran d ON d.id_pendaftaran=b.id_pendaftaran JOIN kelas k ON k.id_kelas=d.id_kelas WHERE k.nama_kelas LIKE 'Slice7 %'`).catch(() => {});
    await pool.execute(`DELETE d FROM pendaftaran d JOIN kelas k ON k.id_kelas=d.id_kelas WHERE k.nama_kelas LIKE 'Slice7 %'`).catch(() => {});
    await pool.execute(`DELETE FROM kelas WHERE nama_kelas LIKE 'Slice7 %'`).catch(() => {});
    await pool.execute(`DELETE i FROM instruktur i JOIN akun a ON a.id_akun=i.id_akun WHERE a.email = ?`, [emailIns]).catch(() => {});
    await pool.execute(`DELETE p FROM peserta p JOIN akun a ON a.id_akun=p.id_akun WHERE a.email IN (?, ?)`, [emailP1, emailP2]).catch(() => {});
    await pool.execute(`DELETE FROM akun WHERE email IN (?, ?, ?)`, [emailIns, emailP1, emailP2]).catch(() => {});
    await pool.execute(`DELETE FROM program_kursus WHERE nama_program LIKE 'Slice7 %'`).catch(() => {});
  });

  it("US-10: nilai akhir tersimpan per pendaftaran dan kelulusan dihitung otomatis (batas nilai minimal)", async () => {
    // tepat di batas minimal => Lulus
    const lulus = await request(app)
      .post("/api/nilai/instruktur")
      .set("Cookie", instrukturCookie)
      .send({ id_pendaftaran: pendaftaran1Id, nilai_akhir: 70 });
    expect(lulus.status).toBe(200);
    expect(Number(lulus.body.data.nilai_akhir)).toBe(70);
    expect(lulus.body.data.status_kelulusan).toBe("Lulus");
    expect(lulus.body.data.id_pendaftaran).toBe(pendaftaran1Id);

    // di bawah minimal => TidakLulus
    const gagal = await request(app)
      .post("/api/nilai/instruktur")
      .set("Cookie", instrukturCookie)
      .send({ id_pendaftaran: pendaftaran2Id, nilai_akhir: 69.99 });
    expect(gagal.status).toBe(200);
    expect(Number(gagal.body.data.nilai_akhir)).toBeCloseTo(69.99, 2);
    expect(gagal.body.data.status_kelulusan).toBe("TidakLulus");

    // tersimpan dan bisa diambil ulang via daftar nilai kelas
    const list = await request(app)
      .get(`/api/nilai/instruktur/kelas/${kelasId}`)
      .set("Cookie", instrukturCookie);
    expect(list.status).toBe(200);
    const r1 = list.body.data.find((r) => r.id_pendaftaran === pendaftaran1Id);
    const r2 = list.body.data.find((r) => r.id_pendaftaran === pendaftaran2Id);
    expect(r1).toBeTruthy();
    expect(r2).toBeTruthy();
    expect(Number(r1.nilai_akhir)).toBe(70);
    expect(r1.status_kelulusan).toBe("Lulus");
    expect(Number(r2.nilai_akhir)).toBeCloseTo(69.99, 2);
    expect(r2.status_kelulusan).toBe("TidakLulus");
  });

  it("US-11: peserta melihat nilai dan status kelulusannya sendiri", async () => {
    const mine1 = await request(app).get("/api/nilai/saya").set("Cookie", peserta1Cookie);
    expect(mine1.status).toBe(200);
    expect(Array.isArray(mine1.body.data)).toBe(true);
    const n1 = mine1.body.data.find((n) => n.id_pendaftaran === pendaftaran1Id);
    expect(n1).toBeTruthy();
    expect(Number(n1.nilai_akhir)).toBe(70);
    expect(n1.status_kelulusan).toBe("Lulus");
    expect(n1.nama_program).toBe("Slice7 Program");
    // tidak boleh melihat nilai pendaftaran peserta lain
    expect(mine1.body.data.some((n) => n.id_pendaftaran === pendaftaran2Id)).toBe(false);

    const mine2 = await request(app).get("/api/nilai/saya").set("Cookie", peserta2Cookie);
    expect(mine2.status).toBe(200);
    const n2 = mine2.body.data.find((n) => n.id_pendaftaran === pendaftaran2Id);
    expect(n2).toBeTruthy();
    expect(n2.status_kelulusan).toBe("TidakLulus");
    expect(mine2.body.data.some((n) => n.id_pendaftaran === pendaftaran1Id)).toBe(false);
  });
});
