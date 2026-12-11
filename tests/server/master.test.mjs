import request from "supertest";
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
const { createApp } = require("../../server/app.js");
const { pool } = require("../../server/db.js");

const app = createApp();

async function loginAs(email, kata_sandi) {
  const res = await request(app).post("/api/auth/login").send({ email, kata_sandi });
  return res;
}

describe("US-2 Data master (Admin)", () => {
  let adminCookie;
  const created = { programs: [], instruktur: [], peserta: [], kelas: [] };

  beforeAll(async () => {
    const res = await loginAs("admin@kursus.local", "password123");
    expect(res.status).toBe(200);
    adminCookie = res.headers["set-cookie"];
  });

  afterAll(async () => {
    // cleanup reverse dependency order
    for (const id of created.kelas) await pool.execute("DELETE FROM kelas WHERE id_kelas=?", [id]).catch(() => {});
    for (const id of created.instruktur) {
      const [rows] = await pool.execute("SELECT id_akun FROM instruktur WHERE id_instruktur=?", [id]).catch(() => [[]]);
      await pool.execute("DELETE FROM instruktur WHERE id_instruktur=?", [id]).catch(() => {});
      if (rows && rows[0]) await pool.execute("DELETE FROM akun WHERE id_akun=?", [rows[0].id_akun]).catch(() => {});
    }
    for (const id of created.peserta) {
      const [rows] = await pool.execute("SELECT id_akun FROM peserta WHERE id_peserta=?", [id]).catch(() => [[]]);
      await pool.execute("DELETE FROM peserta WHERE id_peserta=?", [id]).catch(() => {});
      if (rows && rows[0]) await pool.execute("DELETE FROM akun WHERE id_akun=?", [rows[0].id_akun]).catch(() => {});
    }
    for (const id of created.programs) await pool.execute("DELETE FROM program_kursus WHERE id_program=?", [id]).catch(() => {});
  });

  it("CRUD program, instruktur, kelas, dan peserta tersimpan dan tampil di daftar setelah refresh", async () => {
    // Program
    const pCreate = await request(app)
      .post("/api/master/programs")
      .set("Cookie", adminCookie)
      .send({ nama_program: "Program Test", deskripsi: "desc", biaya: 500000, kuota: 20, nilai_minimal: 70 });
    expect(pCreate.status).toBe(200);
    expect(pCreate.body.data.nama_program).toBe("Program Test");
    const programId = pCreate.body.data.id_program;
    created.programs.push(programId);

    const pList = await request(app).get("/api/master/programs").set("Cookie", adminCookie);
    expect(pList.status).toBe(200);
    expect(pList.body.data.some((p) => p.id_program === programId)).toBe(true);

    const pUpd = await request(app)
      .put(`/api/master/programs/${programId}`)
      .set("Cookie", adminCookie)
      .send({ nama_program: "Program Test Updated", deskripsi: "desc2", biaya: 600000, kuota: 25, nilai_minimal: 75 });
    expect(pUpd.status).toBe(200);
    expect(pUpd.body.data.nama_program).toBe("Program Test Updated");
    const pList2 = await request(app).get("/api/master/programs").set("Cookie", adminCookie);
    expect(pList2.body.data.find((p) => p.id_program === programId).nama_program).toBe("Program Test Updated");

    // Instruktur
    const iCreate = await request(app)
      .post("/api/master/instruktur")
      .set("Cookie", adminCookie)
      .send({ nama_lengkap: "Instruktur Test", email: "instruktur.test@kursus.local", no_hp: "08123", kata_sandi: "password123" });
    expect(iCreate.status).toBe(200);
    expect(iCreate.body.data.nama_lengkap).toBe("Instruktur Test");
    expect(iCreate.body.data.email).toBe("instruktur.test@kursus.local");
    const instrukturId = iCreate.body.data.id_instruktur;
    created.instruktur.push(instrukturId);

    const iList = await request(app).get("/api/master/instruktur").set("Cookie", adminCookie);
    expect(iList.body.data.some((i) => i.id_instruktur === instrukturId)).toBe(true);

    const iUpd = await request(app)
      .put(`/api/master/instruktur/${instrukturId}`)
      .set("Cookie", adminCookie)
      .send({ nama_lengkap: "Instruktur Updated", email: "instruktur.test@kursus.local", no_hp: "08999" });
    expect(iUpd.status).toBe(200);
    expect(iUpd.body.data.nama_lengkap).toBe("Instruktur Updated");
    const iList2 = await request(app).get("/api/master/instruktur").set("Cookie", adminCookie);
    expect(iList2.body.data.find((i) => i.id_instruktur === instrukturId).nama_lengkap).toBe("Instruktur Updated");

    // Peserta
    const sCreate = await request(app)
      .post("/api/master/peserta")
      .set("Cookie", adminCookie)
      .send({ nama_lengkap: "Peserta Test", email: "peserta.test@kursus.local", no_hp: "08000", alamat: "Jl Test", kata_sandi: "password123" });
    expect(sCreate.status).toBe(200);
    const pesertaId = sCreate.body.data.id_peserta;
    created.peserta.push(pesertaId);

    const sList = await request(app).get("/api/master/peserta").set("Cookie", adminCookie);
    expect(sList.body.data.some((p) => p.id_peserta === pesertaId)).toBe(true);

    const sUpd = await request(app)
      .put(`/api/master/peserta/${pesertaId}`)
      .set("Cookie", adminCookie)
      .send({ nama_lengkap: "Peserta Updated", email: "peserta.test@kursus.local", no_hp: "08111", alamat: "Alamat Baru" });
    expect(sUpd.status).toBe(200);
    expect(sUpd.body.data.nama_lengkap).toBe("Peserta Updated");

    // Kelas
    const kCreate = await request(app)
      .post("/api/master/kelas")
      .set("Cookie", adminCookie)
      .send({ nama_kelas: "Kelas Test", id_program: programId, id_instruktur: instrukturId, jadwal: "Senin 09:00" });
    expect(kCreate.status).toBe(200);
    expect(kCreate.body.data.nama_kelas).toBe("Kelas Test");
    const kelasId = kCreate.body.data.id_kelas;
    created.kelas.push(kelasId);

    const kList = await request(app).get("/api/master/kelas").set("Cookie", adminCookie);
    expect(kList.body.data.some((k) => k.id_kelas === kelasId)).toBe(true);

    const kUpd = await request(app)
      .put(`/api/master/kelas/${kelasId}`)
      .set("Cookie", adminCookie)
      .send({ nama_kelas: "Kelas Updated", id_program: programId, id_instruktur: instrukturId, jadwal: "Selasa 10:00" });
    expect(kUpd.status).toBe(200);
    expect(kUpd.body.data.nama_kelas).toBe("Kelas Updated");

    // Delete (and verify gone from list)
    const kDel = await request(app).delete(`/api/master/kelas/${kelasId}`).set("Cookie", adminCookie);
    expect(kDel.status).toBe(200);
    created.kelas = created.kelas.filter((x) => x !== kelasId);
    const kList2 = await request(app).get("/api/master/kelas").set("Cookie", adminCookie);
    expect(kList2.body.data.some((k) => k.id_kelas === kelasId)).toBe(false);

    const sDel = await request(app).delete(`/api/master/peserta/${pesertaId}`).set("Cookie", adminCookie);
    expect(sDel.status).toBe(200);
    created.peserta = created.peserta.filter((x) => x !== pesertaId);

    const iDel = await request(app).delete(`/api/master/instruktur/${instrukturId}`).set("Cookie", adminCookie);
    expect(iDel.status).toBe(200);
    created.instruktur = created.instruktur.filter((x) => x !== instrukturId);

    const pDel = await request(app).delete(`/api/master/programs/${programId}`).set("Cookie", adminCookie);
    expect(pDel.status).toBe(200);
    created.programs = created.programs.filter((x) => x !== programId);
  });

  it("menambah instruktur otomatis membuat akunnya", async () => {
    const email = "instruktur.auto@kursus.local";
    const res = await request(app)
      .post("/api/master/instruktur")
      .set("Cookie", adminCookie)
      .send({ nama_lengkap: "Instruktur Auto", email, no_hp: "08111", kata_sandi: "password123" });
    expect(res.status).toBe(200);
    created.instruktur.push(res.body.data.id_instruktur);

    // akun otomatis bisa login
    const login = await loginAs(email, "password123");
    expect(login.status).toBe(200);
    expect(login.body.akun.peran).toBe("Instruktur");
  });

  it("kelas wajib terhubung ke satu program dan satu instruktur", async () => {
    // missing program/instruktur
    const missing = await request(app)
      .post("/api/master/kelas")
      .set("Cookie", adminCookie)
      .send({ nama_kelas: "Kelas Invalid", jadwal: "Rabu" });
    expect(missing.status).toBe(400);
    expect(missing.body.message).toMatch(/program|instruktur/i);

    // non-existent refs
    const bad = await request(app)
      .post("/api/master/kelas")
      .set("Cookie", adminCookie)
      .send({ nama_kelas: "Kelas Invalid", id_program: 999999, id_instruktur: 999999, jadwal: "Rabu" });
    expect(bad.status).toBe(400);
  });
});
