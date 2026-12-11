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

describe("US-6 & US-7 Daftar manual dan kartu peserta", () => {
  let adminCookie;
  let pesertaCookie;
  let peserta2Cookie;
  let kelasId;
  let pesertaId;
  let pendaftaranManualId;

  const pass = "password123";
  const emailPeserta = "slice5.peserta@kursus.local";
  const emailPeserta2 = "slice5.peserta2@kursus.local";

  beforeAll(async () => {
    const admin = await login("admin@kursus.local", "password123");
    expect(admin.status).toBe(200);
    adminCookie = admin.headers["set-cookie"];

    const prog = await request(app)
      .post("/api/master/programs")
      .set("Cookie", adminCookie)
      .send({ nama_program: "Slice5 Program", deskripsi: "desc", biaya: 300000, kuota: 10, nilai_minimal: 70 });
    expect(prog.status).toBe(200);
    const programId = prog.body.data.id_program;

    const ins = await request(app)
      .post("/api/master/instruktur")
      .set("Cookie", adminCookie)
      .send({ nama_lengkap: "Slice5 Instruktur", email: "slice5.instruktur@kursus.local", no_hp: "08", kata_sandi: pass });
    expect(ins.status).toBe(200);
    const instrukturId = ins.body.data.id_instruktur;

    const kelas = await request(app)
      .post("/api/master/kelas")
      .set("Cookie", adminCookie)
      .send({ nama_kelas: "Slice5 Kelas", id_program: programId, id_instruktur: instrukturId, jadwal: "Rabu 10:00" });
    expect(kelas.status).toBe(200);
    kelasId = kelas.body.data.id_kelas;

    const reg = await request(app).post("/api/auth/register").send({
      nama_lengkap: "Slice5 Peserta Manual",
      email: emailPeserta,
      no_hp: "08111",
      alamat: "Alamat A",
      kata_sandi: pass,
    });
    expect(reg.status).toBe(201);
    pesertaId = reg.body.peserta.id_peserta;

    const reg2 = await request(app).post("/api/auth/register").send({
      nama_lengkap: "Slice5 Peserta Lain",
      email: emailPeserta2,
      no_hp: "08222",
      alamat: "Alamat B",
      kata_sandi: pass,
    });
    expect(reg2.status).toBe(201);
    expect(reg2.body.peserta.id_peserta).toBeTruthy();

    const login1 = await login(emailPeserta, pass);
    pesertaCookie = login1.headers["set-cookie"];
    const login2 = await login(emailPeserta2, pass);
    peserta2Cookie = login2.headers["set-cookie"];
  });

  afterAll(async () => {
    await pool.execute(`DELETE b FROM pembayaran b JOIN pendaftaran d ON d.id_pendaftaran=b.id_pendaftaran JOIN kelas k ON k.id_kelas=d.id_kelas WHERE k.nama_kelas LIKE 'Slice5 %'`).catch(() => {});
    await pool.execute(`DELETE d FROM pendaftaran d JOIN kelas k ON k.id_kelas=d.id_kelas WHERE k.nama_kelas LIKE 'Slice5 %'`).catch(() => {});
    await pool.execute("DELETE FROM kelas WHERE nama_kelas LIKE 'Slice5 %'").catch(() => {});
    await pool.execute("DELETE i FROM instruktur i JOIN akun a ON a.id_akun=i.id_akun WHERE a.email='slice5.instruktur@kursus.local'").catch(() => {});
    await pool.execute("DELETE p FROM peserta p JOIN akun a ON a.id_akun=p.id_akun WHERE a.email IN (?, ?)", [emailPeserta, emailPeserta2]).catch(() => {});
    await pool.execute("DELETE FROM akun WHERE email IN (?, ?, 'slice5.instruktur@kursus.local')", [emailPeserta, emailPeserta2]).catch(() => {});
    await pool.execute("DELETE FROM program_kursus WHERE nama_program LIKE 'Slice5 %'").catch(() => {});
  });

  it("US-6: admin bisa membuat pendaftaran untuk peserta tanpa melalui form peserta, dan muncul di daftar pendaftaran masuk", async () => {
    const res = await request(app)
      .post("/api/pendaftaran/admin/manual")
      .set("Cookie", adminCookie)
      .send({ id_peserta: pesertaId, id_kelas: kelasId });
    expect(res.status).toBe(201);
    expect(res.body.message).toMatch(/berhasil/i);
    expect(res.body.data.id_peserta).toBe(pesertaId);
    expect(res.body.data.id_kelas).toBe(kelasId);
    expect(res.body.data.status_pendaftaran).toBe("Menunggu");
    expect(Number(res.body.data.total_tagihan)).toBe(300000);
    pendaftaranManualId = res.body.data.id_pendaftaran;

    const list = await request(app).get("/api/pembayaran/admin/pendaftaran").set("Cookie", adminCookie);
    expect(list.status).toBe(200);
    const found = list.body.data.find((d) => d.id_pendaftaran === pendaftaranManualId);
    expect(found).toBeTruthy();
    expect(found.nama_peserta).toBe("Slice5 Peserta Manual");
    expect(found.nama_kelas).toBe("Slice5 Kelas");
  });

  it("US-7: kartu hanya bisa dicetak jika pendaftaran Aktif; selain itu tampil info status pendaftaran", async () => {
    const notActive = await request(app)
      .get(`/api/pendaftaran/${pendaftaranManualId}/kartu`)
      .set("Cookie", pesertaCookie);
    expect(notActive.status).toBe(200);
    expect(notActive.body.eligible).toBe(false);
    expect(notActive.body.status_pendaftaran).toBe("Menunggu");
    expect(notActive.body.message).toMatch(/belum dapat dicetak/i);
    expect(notActive.body.message).toMatch(/Menunggu/);

    const tunai = await request(app)
      .post("/api/pembayaran/admin/tunai")
      .set("Cookie", adminCookie)
      .send({ id_pendaftaran: pendaftaranManualId, jumlah: 300000 });
    expect(tunai.status).toBe(200);

    const active = await request(app)
      .get(`/api/pendaftaran/${pendaftaranManualId}/kartu`)
      .set("Cookie", pesertaCookie);
    expect(active.status).toBe(200);
    expect(active.body.eligible).toBe(true);
    expect(active.body.data.status_pendaftaran).toBe("Aktif");
  });

  it("US-7: kartu memuat data peserta, kelas, dan program", async () => {
    const res = await request(app)
      .get(`/api/pendaftaran/${pendaftaranManualId}/kartu`)
      .set("Cookie", pesertaCookie);
    expect(res.status).toBe(200);
    expect(res.body.eligible).toBe(true);
    const d = res.body.data;
    expect(d.nama_lengkap).toBe("Slice5 Peserta Manual");
    expect(d.email).toBe(emailPeserta);
    expect(d.no_hp).toBe("08111");
    expect(d.nama_kelas).toBe("Slice5 Kelas");
    expect(d.jadwal).toBe("Rabu 10:00");
    expect(d.nama_program).toBe("Slice5 Program");

    const forbidden = await request(app)
      .get(`/api/pendaftaran/${pendaftaranManualId}/kartu`)
      .set("Cookie", peserta2Cookie);
    expect(forbidden.status).toBe(403);
  });
});
