import request from "supertest";
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
const { createApp } = require("../../server/app.js");
const { pool } = require("../../server/db.js");
const bcrypt = require("bcrypt");

const app = createApp();

async function loginAs(email, kataSandi) {
  return request(app).post("/api/auth/login").send({ email, kata_sandi: kataSandi });
}

describe("US-1 Autentikasi dan peran", () => {
  const tempEmail = "temp-slice1@kursus.local";
  const tempPass = "password123";

  beforeAll(async () => {
    const hash = await bcrypt.hash(tempPass, 10);
    await pool.execute("DELETE FROM akun WHERE email = ?", [tempEmail]);
    await pool.execute(
      "INSERT INTO akun (email, kata_sandi, peran) VALUES (?, ?, 'Peserta')",
      [tempEmail, hash]
    );
  });

  afterAll(async () => {
    await pool.execute("DELETE FROM akun WHERE email = ?", [tempEmail]);
  });

  it("login akun valid masuk ke dashboard sesuai peran; akun salah ditolak dengan pesan jelas", async () => {
    const roles = [
      { email: "admin@kursus.local", peran: "Admin", dashboard: "/api/dashboard/admin" },
      { email: "pimpinan@kursus.local", peran: "Pimpinan", dashboard: "/api/dashboard/pimpinan" },
      { email: "instruktur@kursus.local", peran: "Instruktur", dashboard: "/api/dashboard/instruktur" },
      { email: "peserta@kursus.local", peran: "Peserta", dashboard: "/api/dashboard/peserta" },
    ];

    for (const r of roles) {
      const res = await loginAs(r.email, "password123");
      expect(res.status).toBe(200);
      expect(res.body.akun.peran).toBe(r.peran);
      expect(res.headers["set-cookie"]).toBeDefined();
      expect(res.headers["set-cookie"].join(";")).toContain("token=");

      const cookie = res.headers["set-cookie"];
      const dash = await request(app).get(r.dashboard).set("Cookie", cookie);
      expect(dash.status).toBe(200);
      expect(dash.body.area).toBe(r.peran.toLowerCase());
    }

    const bad = await loginAs("admin@kursus.local", "salah");
    expect(bad.status).toBe(401);
    expect(bad.body.message).toMatch(/email atau kata sandi salah/i);
  });

  it("peran tidak bisa membuka halaman peran lain", async () => {
    const res = await loginAs("peserta@kursus.local", "password123");
    expect(res.status).toBe(200);
    const cookie = res.headers["set-cookie"];

    const forbidden = await request(app).get("/api/dashboard/admin").set("Cookie", cookie);
    expect(forbidden.status).toBe(403);
    expect(forbidden.body.message).toMatch(/tidak memiliki akses/i);

    const forbidden2 = await request(app).get("/api/dashboard/pimpinan").set("Cookie", cookie);
    expect(forbidden2.status).toBe(403);
  });

  it("kata sandi lama wajib benar saat ganti kata sandi", async () => {
    const res = await loginAs(tempEmail, tempPass);
    expect(res.status).toBe(200);
    const cookie = res.headers["set-cookie"];

    const wrong = await request(app)
      .post("/api/auth/change-password")
      .set("Cookie", cookie)
      .send({ kata_sandi_lama: "salah", kata_sandi_baru: "baru12345" });
    expect(wrong.status).toBe(400);
    expect(wrong.body.message).toMatch(/kata sandi lama tidak benar/i);

    const ok = await request(app)
      .post("/api/auth/change-password")
      .set("Cookie", cookie)
      .send({ kata_sandi_lama: tempPass, kata_sandi_baru: "baru12345" });
    expect(ok.status).toBe(200);

    const oldLogin = await loginAs(tempEmail, tempPass);
    expect(oldLogin.status).toBe(401);

    const newLogin = await loginAs(tempEmail, "baru12345");
    expect(newLogin.status).toBe(200);
  });
});
