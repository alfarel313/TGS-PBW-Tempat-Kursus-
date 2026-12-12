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

describe("US-14 Laporan & Dashboard, US-15 Reset sandi", () => {
  let adminCookie;
  let pimpinanCookie;
  let pesertaCookie;

  const pass = "password123";
  const emailPeserta = "slice9.peserta@kursus.local";
  const emailReset = "slice9.reset@kursus.local";

  beforeAll(async () => {
    const admin = await login("admin@kursus.local", "password123");
    expect(admin.status).toBe(200);
    adminCookie = admin.headers["set-cookie"];

    const pimp = await login("pimpinan@kursus.local", "password123");
    expect(pimp.status).toBe(200);
    pimpinanCookie = pimp.headers["set-cookie"];

    const reg = await request(app).post("/api/auth/register").send({
      nama_lengkap: "Slice9 Peserta",
      email: emailPeserta,
      no_hp: "0812",
      alamat: "Alamat",
      kata_sandi: pass,
    });
    expect(reg.status).toBe(201);
    const loginP = await login(emailPeserta, pass);
    expect(loginP.status).toBe(200);
    pesertaCookie = loginP.headers["set-cookie"];

    const reg2 = await request(app).post("/api/auth/register").send({
      nama_lengkap: "Slice9 Reset Target",
      email: emailReset,
      no_hp: "0813",
      alamat: "Alamat",
      kata_sandi: pass,
    });
    expect(reg2.status).toBe(201);
  });

  afterAll(async () => {
    await pool.execute(`DELETE p FROM peserta p JOIN akun a ON a.id_akun=p.id_akun WHERE a.email IN (?, ?)`, [emailPeserta, emailReset]).catch(() => {});
    await pool.execute(`DELETE FROM akun WHERE email IN (?, ?)`, [emailPeserta, emailReset]).catch(() => {});
  });

  it("US-14: dashboard pimpinan menampilkan ringkasan berbasis data peserta/pendaftaran/pembayaran/nilai", async () => {
    const res = await request(app).get("/api/dashboard/pimpinan").set("Cookie", pimpinanCookie);
    expect(res.status).toBe(200);
    expect(res.body.area).toBe("pimpinan");
    expect(res.body.summary).toBeTruthy();
    expect(typeof res.body.summary.peserta.total).toBe("number");
    expect(typeof res.body.summary.pendaftaran.total).toBe("number");
    expect(typeof res.body.summary.pembayaran.total).toBe("number");
    expect(typeof res.body.summary.nilai.total).toBe("number");
    expect(res.body.summary.peserta.total).toBeGreaterThanOrEqual(1);
    expect(res.body.summary.pendaftaran).toHaveProperty("aktif");
    expect(res.body.summary.pendaftaran).toHaveProperty("menunggu");
    expect(res.body.summary.pembayaran).toHaveProperty("lunas");
    expect(res.body.summary.pembayaran).toHaveProperty("belum_lunas");
    expect(res.body.summary.nilai).toHaveProperty("lulus");
    expect(res.body.summary.nilai).toHaveProperty("tidak_lulus");
  });

  it("US-14: endpoint laporan mengembalikan 5 jenis laporan dan bisa difilter periode", async () => {
    const jenisList = ["peserta", "kelas", "pembayaran", "nilai", "sertifikat"];
    for (const jenis of jenisList) {
      const res = await request(app).get(`/api/laporan/${jenis}`).set("Cookie", pimpinanCookie);
      expect(res.status).toBe(200);
      expect(res.body.jenis).toBe(jenis);
      expect(Array.isArray(res.body.rows)).toBe(true);
      expect(Array.isArray(res.body.columns)).toBe(true);
      expect(Array.isArray(res.body.labels)).toBe(true);
      expect(res.body.title).toBeTruthy();
    }

    const today = new Date().toISOString().slice(0, 10);
    const inRange = await request(app)
      .get(`/api/laporan/peserta?dari=${today}&sampai=${today}`)
      .set("Cookie", pimpinanCookie);
    expect(inRange.status).toBe(200);
    expect(inRange.body.periode.dari).toBe(today);
    expect(inRange.body.periode.sampai).toBe(today);
    expect(inRange.body.rows.some((r) => r.email === emailPeserta)).toBe(true);

    const outRange = await request(app)
      .get(`/api/laporan/peserta?dari=2000-01-01&sampai=2000-01-02`)
      .set("Cookie", pimpinanCookie);
    expect(outRange.status).toBe(200);
    expect(outRange.body.rows.some((r) => r.email === emailPeserta)).toBe(false);
  });

  it("US-14: laporan bisa diunduh sebagai PDF dan akses non-pimpinan ditolak", async () => {
    const res = await request(app)
      .get("/api/laporan/peserta/pdf?dari=2000-01-01&sampai=2099-12-31")
      .set("Cookie", pimpinanCookie)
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
    const raw = res.body.toString("latin1");
    const asHex = (s) => Buffer.from(s, "utf8").toString("hex");
    // pdfkit may split text into kerning chunks in TJ arrays, so assert stable tokens.
    expect(raw).toContain(asHex("Lapor"));
    expect(raw).toContain(asHex("Nama"));
    expect(raw).toContain(asHex("Email"));

    const forbidden = await request(app).get("/api/laporan/peserta").set("Cookie", pesertaCookie);
    expect(forbidden.status).toBe(403);

    const forbiddenPdf = await request(app).get("/api/laporan/peserta/pdf").set("Cookie", pesertaCookie);
    expect(forbiddenPdf.status).toBe(403);
  });

  it("US-15: admin bisa reset kata sandi akun, pengguna bisa login dengan kata sandi baru", async () => {
    const list = await request(app).get("/api/master/peserta").set("Cookie", adminCookie);
    expect(list.status).toBe(200);
    const target = list.body.data.find((p) => p.email === emailReset);
    expect(target).toBeTruthy();

    const bad = await request(app)
      .post(`/api/master/akun/${target.id_akun}/reset-password`)
      .set("Cookie", adminCookie)
      .send({ kata_sandi_baru: "123" });
    expect(bad.status).toBe(400);

    const ok = await request(app)
      .post(`/api/master/akun/${target.id_akun}/reset-password`)
      .set("Cookie", adminCookie)
      .send({ kata_sandi_baru: "baru12345" });
    expect(ok.status).toBe(200);
    expect(ok.body.message).toMatch(/berhasil/i);

    const oldLogin = await login(emailReset, pass);
    expect(oldLogin.status).toBe(401);

    const newLogin = await login(emailReset, "baru12345");
    expect(newLogin.status).toBe(200);
    expect(newLogin.body.akun.email).toBe(emailReset);

    const forbidden = await request(app)
      .post(`/api/master/akun/${target.id_akun}/reset-password`)
      .set("Cookie", pesertaCookie)
      .send({ kata_sandi_baru: "hacker123" });
    expect(forbidden.status).toBe(403);
  });
});
