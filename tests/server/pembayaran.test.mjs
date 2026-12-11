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

function fakePng(name = "bukti.png") {
  // header PNG minimal agar lolos sebagai file; validasi server cek mime/ext
  const buf = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 0]);
  return { buf, name };
}

describe("US-4 & US-5 Pembayaran", () => {
  let adminCookie;
  let pesertaCookie;
  let peserta2Cookie;
  let instrukturId;
  let programId;
  let kelasId;
  let pendaftaranId;
  let pendaftaran2Id;

  const emailPeserta = "slice4.peserta@kursus.local";
  const emailPeserta2 = "slice4.peserta2@kursus.local";
  const pass = "password123";

  beforeAll(async () => {
    const admin = await login("admin@kursus.local", "password123");
    expect(admin.status).toBe(200);
    adminCookie = admin.headers["set-cookie"];

    const prog = await request(app)
      .post("/api/master/programs")
      .set("Cookie", adminCookie)
      .send({ nama_program: "Slice4 Program", deskripsi: "d", biaya: 200000, kuota: 10, nilai_minimal: 70 });
    expect(prog.status).toBe(200);
    programId = prog.body.data.id_program;

    const ins = await request(app)
      .post("/api/master/instruktur")
      .set("Cookie", adminCookie)
      .send({ nama_lengkap: "Slice4 Instruktur", email: "slice4.instruktur@kursus.local", no_hp: "08", kata_sandi: pass });
    expect(ins.status).toBe(200);
    instrukturId = ins.body.data.id_instruktur;

    const kelas = await request(app)
      .post("/api/master/kelas")
      .set("Cookie", adminCookie)
      .send({ nama_kelas: "Slice4 Kelas A", id_program: programId, id_instruktur: instrukturId, jadwal: "Senin 10:00" });
    expect(kelas.status).toBe(200);
    kelasId = kelas.body.data.id_kelas;

    const reg1 = await request(app).post("/api/auth/register").send({
      nama_lengkap: "Slice4 Peserta 1",
      email: emailPeserta,
      no_hp: "08123",
      alamat: "Alamat",
      kata_sandi: pass,
    });
    expect(reg1.status).toBe(201);
    const reg2 = await request(app).post("/api/auth/register").send({
      nama_lengkap: "Slice4 Peserta 2",
      email: emailPeserta2,
      no_hp: "08124",
      alamat: "Alamat",
      kata_sandi: pass,
    });
    expect(reg2.status).toBe(201);

    const login1 = await login(emailPeserta, pass);
    pesertaCookie = login1.headers["set-cookie"];
    const login2 = await login(emailPeserta2, pass);
    peserta2Cookie = login2.headers["set-cookie"];

    const daftar1 = await request(app).post("/api/pendaftaran").set("Cookie", pesertaCookie).send({ id_kelas: kelasId });
    expect(daftar1.status).toBe(201);
    pendaftaranId = daftar1.body.data.id_pendaftaran;

    const daftar2 = await request(app).post("/api/pendaftaran").set("Cookie", peserta2Cookie).send({ id_kelas: kelasId });
    expect(daftar2.status).toBe(201);
    pendaftaran2Id = daftar2.body.data.id_pendaftaran;
  });

  afterAll(async () => {
    // bersihkan file bukti test
    const [rows] = await pool
      .execute(
        `SELECT b.bukti_transfer FROM pembayaran b
         JOIN pendaftaran d ON d.id_pendaftaran = b.id_pendaftaran
         JOIN kelas k ON k.id_kelas = d.id_kelas
         WHERE k.nama_kelas LIKE 'Slice4 %' AND b.bukti_transfer IS NOT NULL`
      )
      .catch(() => [[]]);
    for (const r of rows || []) {
      if (r.bukti_transfer) {
        const fp = path.join(process.cwd(), r.bukti_transfer);
        if (fs.existsSync(fp)) fs.unlinkSync(fp);
      }
    }

    await pool.execute(
      `DELETE b FROM pembayaran b JOIN pendaftaran d ON d.id_pendaftaran=b.id_pendaftaran
       JOIN kelas k ON k.id_kelas=d.id_kelas WHERE k.nama_kelas LIKE 'Slice4 %'`
    ).catch(() => {});
    await pool.execute(
      `DELETE d FROM pendaftaran d JOIN kelas k ON k.id_kelas=d.id_kelas WHERE k.nama_kelas LIKE 'Slice4 %'`
    ).catch(() => {});
    await pool.execute("DELETE FROM kelas WHERE nama_kelas LIKE 'Slice4 %'").catch(() => {});
    await pool.execute(
      "DELETE FROM peserta WHERE id_akun IN (SELECT id_akun FROM akun WHERE email IN (?, ?))",
      [emailPeserta, emailPeserta2]
    ).catch(() => {});
    await pool.execute("DELETE FROM akun WHERE email IN (?, ?, 'slice4.instruktur@kursus.local')", [emailPeserta, emailPeserta2]).catch(() => {});
    await pool.execute("DELETE FROM program_kursus WHERE nama_program LIKE 'Slice4 %'").catch(() => {});
  });

  it("US-4: unggah bukti transfer membuat pembayaran berstatus verifikasi Menunggu", async () => {
    const { buf, name } = fakePng();
    const res = await request(app)
      .post("/api/pembayaran/transfer")
      .set("Cookie", pesertaCookie)
      .field("id_pendaftaran", String(pendaftaranId))
      .field("jumlah", "200000")
      .attach("bukti_transfer", buf, { filename: name, contentType: "image/png" });

    expect(res.status).toBe(200);
    expect(res.body.data.status_verifikasi).toBe("Menunggu");
    expect(res.body.data.metode).toBe("Transfer");
    expect(Number(res.body.data.jumlah)).toBe(200000);
    expect(res.body.data.bukti_transfer).toMatch(/uploads\/bukti\//);
  });

  it("US-5: admin melihat daftar transfer menunggu verifikasi", async () => {
    const res = await request(app).get("/api/pembayaran/admin/pending").set("Cookie", adminCookie);
    expect(res.status).toBe(200);
    const found = res.body.data.find((b) => b.id_pendaftaran === pendaftaranId);
    expect(found).toBeTruthy();
    expect(found.status_verifikasi).toBe("Menunggu");
    expect(found.nama_peserta).toBe("Slice4 Peserta 1");
  });

  it("US-5: penolakan wajib mengisi alasan penolakan, dan alasan terlihat oleh peserta", async () => {
    // ambil pembayaran pending milik peserta 1
    const pending = await request(app).get("/api/pembayaran/admin/pending").set("Cookie", adminCookie);
    const target = pending.body.data.find((b) => b.id_pendaftaran === pendaftaranId);
    expect(target).toBeTruthy();

    const noReason = await request(app)
      .post(`/api/pembayaran/admin/${target.id_pembayaran}/verifikasi`)
      .set("Cookie", adminCookie)
      .send({ status_verifikasi: "Ditolak" });
    expect(noReason.status).toBe(400);
    expect(noReason.body.message).toMatch(/alasan penolakan wajib/i);

    const rejected = await request(app)
      .post(`/api/pembayaran/admin/${target.id_pembayaran}/verifikasi`)
      .set("Cookie", adminCookie)
      .send({ status_verifikasi: "Ditolak", alasan_penolakan: "Nominal tidak sesuai" });
    expect(rejected.status).toBe(200);
    expect(rejected.body.data.status_verifikasi).toBe("Ditolak");
    expect(rejected.body.data.alasan_penolakan).toBe("Nominal tidak sesuai");

    // alasan terlihat oleh peserta
    const mine = await request(app).get("/api/pembayaran/saya").set("Cookie", pesertaCookie);
    expect(mine.status).toBe(200);
    const row = mine.body.data.find((b) => b.id_pembayaran === target.id_pembayaran);
    expect(row).toBeTruthy();
    expect(row.status_verifikasi).toBe("Ditolak");
    expect(row.alasan_penolakan).toBe("Nominal tidak sesuai");
  });

  it("US-4: bukti yang ditolak bisa diunggah ulang", async () => {
    const { buf, name } = fakePng("bukti-ulang.png");
    const res = await request(app)
      .post("/api/pembayaran/transfer")
      .set("Cookie", pesertaCookie)
      .field("id_pendaftaran", String(pendaftaranId))
      .field("jumlah", "200000")
      .attach("bukti_transfer", buf, { filename: name, contentType: "image/png" });
    expect(res.status).toBe(200);
    expect(res.body.data.status_verifikasi).toBe("Menunggu");
  });

  it("US-5: verifikasi diterima memperbarui status pembayaran dan mengaktifkan pendaftaran bila lunas", async () => {
    const pending = await request(app).get("/api/pembayaran/admin/pending").set("Cookie", adminCookie);
    const target = pending.body.data.find((b) => b.id_pendaftaran === pendaftaranId && b.status_verifikasi === "Menunggu");
    expect(target).toBeTruthy();

    const acc = await request(app)
      .post(`/api/pembayaran/admin/${target.id_pembayaran}/verifikasi`)
      .set("Cookie", adminCookie)
      .send({ status_verifikasi: "Diterima" });
    expect(acc.status).toBe(200);
    expect(acc.body.data.status_verifikasi).toBe("Diterima");

    // cek pendaftaran saya: lunas & aktif
    const mine = await request(app).get("/api/pendaftaran/saya").set("Cookie", pesertaCookie);
    expect(mine.status).toBe(200);
    const p = mine.body.data.find((d) => d.id_pendaftaran === pendaftaranId);
    expect(p).toBeTruthy();
    expect(p.status_pembayaran).toBe("Lunas");
    expect(p.status_pendaftaran).toBe("Aktif");
  });

  it("US-4: peserta melihat status dan riwayat pembayaran miliknya saja", async () => {
    // peserta 2 upload bukti sendiri
    const { buf, name } = fakePng("bukti-p2.png");
    const up = await request(app)
      .post("/api/pembayaran/transfer")
      .set("Cookie", peserta2Cookie)
      .field("id_pendaftaran", String(pendaftaran2Id))
      .field("jumlah", "200000")
      .attach("bukti_transfer", buf, { filename: name, contentType: "image/png" });
    expect(up.status).toBe(200);

    const mine1 = await request(app).get("/api/pembayaran/saya").set("Cookie", pesertaCookie);
    const mine2 = await request(app).get("/api/pembayaran/saya").set("Cookie", peserta2Cookie);
    expect(mine1.status).toBe(200);
    expect(mine2.status).toBe(200);

    // mine1 tidak boleh mengandung pembayaran pendaftaran2
    expect(mine1.body.data.every((b) => b.id_pendaftaran !== pendaftaran2Id)).toBe(true);
    // mine2 harus mengandung pendaftaran2
    expect(mine2.body.data.some((b) => b.id_pendaftaran === pendaftaran2Id)).toBe(true);

    // akses silang ditolak (peserta1 tidak boleh upload untuk pendaftaran2)
    const cross = await request(app)
      .post("/api/pembayaran/transfer")
      .set("Cookie", pesertaCookie)
      .field("id_pendaftaran", String(pendaftaran2Id))
      .field("jumlah", "200000")
      .attach("bukti_transfer", buf, { filename: "x.png", contentType: "image/png" });
    expect(cross.status).toBe(403);
  });

  it("US-5: pembayaran tunai tercatat dan ikut memperbarui status pembayaran", async () => {
    // catat tunai untuk pendaftaran2 (masih belum lunas)
    const tunai = await request(app)
      .post("/api/pembayaran/admin/tunai")
      .set("Cookie", adminCookie)
      .send({ id_pendaftaran: pendaftaran2Id, jumlah: 200000 });
    expect(tunai.status).toBe(200);
    expect(tunai.body.data.metode).toBe("Tunai");
    expect(tunai.body.data.status_verifikasi).toBe("Diterima");

    const pendaftarans = await request(app).get("/api/pembayaran/admin/pendaftaran").set("Cookie", adminCookie);
    const p2 = pendaftarans.body.data.find((d) => d.id_pendaftaran === pendaftaran2Id);
    expect(p2).toBeTruthy();
    expect(p2.status_pembayaran).toBe("Lunas");
    expect(p2.status_pendaftaran).toBe("Aktif");
  });
});
