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

describe("US-3 Registrasi, kelas tersedia, pendaftaran", () => {
  let adminCookie;
  let instrukturId;
  let programId;
  let kelasId;
  let kelasPenuhId;
  const emailPeserta = "slice3.peserta@kursus.local";
  const passPeserta = "password123";

  beforeAll(async () => {
    const admin = await login("admin@kursus.local", "password123");
    expect(admin.status).toBe(200);
    adminCookie = admin.headers["set-cookie"];

    const prog = await request(app)
      .post("/api/master/programs")
      .set("Cookie", adminCookie)
      .send({ nama_program: "Slice3 Program", deskripsi: "d", biaya: 150000, kuota: 2, nilai_minimal: 70 });
    expect(prog.status).toBe(200);
    programId = prog.body.data.id_program;

    const ins = await request(app)
      .post("/api/master/instruktur")
      .set("Cookie", adminCookie)
      .send({ nama_lengkap: "Slice3 Instruktur", email: "slice3.instruktur@kursus.local", no_hp: "08", kata_sandi: "password123" });
    expect(ins.status).toBe(200);
    instrukturId = ins.body.data.id_instruktur;

    const kelas = await request(app)
      .post("/api/master/kelas")
      .set("Cookie", adminCookie)
      .send({ nama_kelas: "Slice3 Kelas A", id_program: programId, id_instruktur: instrukturId, jadwal: "Senin 10:00" });
    expect(kelas.status).toBe(200);
    kelasId = kelas.body.data.id_kelas;

    const prog2 = await request(app)
      .post("/api/master/programs")
      .set("Cookie", adminCookie)
      .send({ nama_program: "Slice3 Program Kecil", deskripsi: "d", biaya: 100000, kuota: 1, nilai_minimal: 70 });
    expect(prog2.status).toBe(200);
    const kelasPenuh = await request(app)
      .post("/api/master/kelas")
      .set("Cookie", adminCookie)
      .send({ nama_kelas: "Slice3 Kelas Penuh", id_program: prog2.body.data.id_program, id_instruktur: instrukturId, jadwal: "Selasa 10:00" });
    expect(kelasPenuh.status).toBe(200);
    kelasPenuhId = kelasPenuh.body.data.id_kelas;
  });

  afterAll(async () => {
    await pool.execute("DELETE FROM pendaftaran WHERE id_kelas IN (SELECT id_kelas FROM (SELECT id_kelas FROM kelas WHERE nama_kelas LIKE 'Slice3 %') t)").catch(() => {});
    await pool.execute("DELETE FROM kelas WHERE nama_kelas LIKE 'Slice3 %'").catch(() => {});
    await pool.execute(
      "DELETE FROM peserta WHERE id_akun IN (SELECT id_akun FROM akun WHERE email IN (?, 'slice3.peserta2@kursus.local'))",
      [emailPeserta]
    ).catch(() => {});
    await pool.execute("DELETE FROM akun WHERE email IN (?, 'slice3.peserta2@kursus.local')", [emailPeserta]).catch(() => {});
    await pool.execute("DELETE FROM instruktur WHERE id_akun IN (SELECT id_akun FROM akun WHERE email='slice3.instruktur@kursus.local')").catch(() => {});
    await pool.execute("DELETE FROM akun WHERE email='slice3.instruktur@kursus.local'").catch(() => {});
    await pool.execute("DELETE FROM program_kursus WHERE nama_program LIKE 'Slice3 %'").catch(() => {});
  });

  it("registrasi peserta membuat data peserta dan akun, lalu menampilkan konfirmasi", async () => {
    const res = await request(app).post("/api/auth/register").send({
      nama_lengkap: "Slice3 Peserta",
      email: emailPeserta,
      no_hp: "08123",
      alamat: "Alamat",
      kata_sandi: passPeserta,
    });
    expect(res.status).toBe(201);
    expect(res.body.message).toMatch(/registrasi berhasil/i);
    expect(res.body.peserta.email).toBe(emailPeserta);

    const loginRes = await login(emailPeserta, passPeserta);
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.akun.peran).toBe("Peserta");
  });

  it("daftar kelas menampilkan jadwal, kuota, dan jumlah pendaftar", async () => {
    const res = await request(app).get("/api/pendaftaran/kelas");
    expect(res.status).toBe(200);
    const kelas = res.body.data.find((k) => k.id_kelas === kelasId);
    expect(kelas).toBeTruthy();
    expect(kelas.jadwal).toBe("Senin 10:00");
    expect(Number(kelas.kuota)).toBe(2);
    expect(Number(kelas.jumlah_pendaftar)).toBe(0);
    expect(kelas.nama_program).toBe("Slice3 Program");
  });

  it("mendaftar kelas membuat pendaftaran berstatus Menunggu, total tagihan terisi, dan jumlah pendaftar kelas bertambah", async () => {
    const loginRes = await login(emailPeserta, passPeserta);
    expect(loginRes.status).toBe(200);
    const cookie = loginRes.headers["set-cookie"];

    const daftar = await request(app)
      .post("/api/pendaftaran")
      .set("Cookie", cookie)
      .send({ id_kelas: kelasId });
    expect(daftar.status).toBe(201);
    expect(daftar.body.data.status_pendaftaran).toBe("Menunggu");
    expect(Number(daftar.body.data.total_tagihan)).toBe(150000);
    expect(daftar.body.data.nama_kelas).toBe("Slice3 Kelas A");

    const list = await request(app).get("/api/pendaftaran/kelas");
    const kelas = list.body.data.find((k) => k.id_kelas === kelasId);
    expect(Number(kelas.jumlah_pendaftar)).toBe(1);

    const dup = await request(app)
      .post("/api/pendaftaran")
      .set("Cookie", cookie)
      .send({ id_kelas: kelasId });
    expect(dup.status).toBe(400);
    expect(dup.body.message).toMatch(/sudah terdaftar/i);

    const reg2 = await request(app).post("/api/auth/register").send({
      nama_lengkap: "Slice3 Peserta 2",
      email: "slice3.peserta2@kursus.local",
      no_hp: "08",
      alamat: "x",
      kata_sandi: "password123",
    });
    expect(reg2.status).toBe(201);
    const login2 = await login("slice3.peserta2@kursus.local", "password123");
    const cookie2 = login2.headers["set-cookie"];
    const full1 = await request(app).post("/api/pendaftaran").set("Cookie", cookie2).send({ id_kelas: kelasPenuhId });
    expect(full1.status).toBe(201);

    const full2 = await request(app).post("/api/pendaftaran").set("Cookie", cookie).send({ id_kelas: kelasPenuhId });
    expect(full2.status).toBe(400);
    expect(full2.body.message).toMatch(/kuota.*penuh/i);
  });

  it("peserta melihat daftar pendaftaran saya", async () => {
    const loginRes = await login(emailPeserta, passPeserta);
    const cookie = loginRes.headers["set-cookie"];

    const res = await request(app).get("/api/pendaftaran/saya").set("Cookie", cookie);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    const mine = res.body.data.find((d) => d.id_kelas === kelasId);
    expect(mine).toBeTruthy();
    expect(mine.status_pendaftaran).toBe("Menunggu");
    expect(mine.nama_program).toBe("Slice3 Program");
  });
});
