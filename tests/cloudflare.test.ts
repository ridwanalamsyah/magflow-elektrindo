import { MIGRASI } from "../cloudflare/sql-migrasi.ts";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import type { D1Database, R2Bucket } from "@cloudflare/workers-types";
import { buatKlienAdmin, buatKlienAnon, buatKlienPengguna } from "../lib/cloudflare/client.ts";
import { aturBindingUji } from "../lib/cloudflare/env.ts";
import { muatAnggaran } from "../lib/server/anggaran.ts";
import { muatBiayaProyek } from "../lib/server/biaya-proyek.ts";
import { verifikasiMedia } from "../lib/cloudflare/jwt.ts";

/** Adapter D1Database di atas node:sqlite in-memory untuk pengujian integrasi penuh. */
function buatD1Memori(): D1Database {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec("PRAGMA foreign_keys = ON;");
  const akar = path.resolve(import.meta.dirname, "..");
  sqlite.exec(readFileSync(path.join(akar, "cloudflare/migrations/0001_skema_penuh.sql"), "utf8"));
  for (const m of MIGRASI) for (const q of m.sql) sqlite.exec(q);
  sqlite.exec(readFileSync(path.join(akar, "cloudflare/seed.sql"), "utf8"));

  function buatStmt(sql: string, params: unknown[] = []) {
    return {
      bind(...args: unknown[]) {
        return buatStmt(sql, args);
      },
      async all<T = Record<string, unknown>>() {
        const stmt = sqlite.prepare(sql);
        const rows = stmt.all(...(params as (string | number | null | Uint8Array)[])) as T[];
        return { results: rows, success: true, meta: {} };
      },
      async first<T = Record<string, unknown>>(col?: string) {
        const stmt = sqlite.prepare(sql);
        const row = stmt.get(...(params as (string | number | null | Uint8Array)[])) as Record<string, unknown> | undefined;
        if (!row) return null;
        if (col) return (row[col] as T) ?? null;
        return row as T;
      },
      async run() {
        const stmt = sqlite.prepare(sql);
        const info = stmt.run(...(params as (string | number | null | Uint8Array)[]));
        return { results: [], success: true, meta: { changes: info.changes } };
      },
    };
  }

  return {
    prepare(sql: string) {
      return buatStmt(sql);
    },
    async exec(sql: string) {
      sqlite.exec(sql);
      return { count: 1, duration: 0 };
    },
  } as unknown as D1Database;
}

/** Adapter R2Bucket in-memory untuk pengujian unggah, unduh, hapus, dan signed URL. */
function buatR2Memori(): R2Bucket {
  const objek = new Map<string, { data: ArrayBuffer; contentType: string; uploaded: Date }>();
  return {
    async head(key: string) {
      const o = objek.get(key);
      if (!o) return null;
      return { key, size: o.data.byteLength, uploaded: o.uploaded, httpMetadata: { contentType: o.contentType } };
    },
    async get(key: string) {
      const o = objek.get(key);
      if (!o) return null;
      return {
        key,
        size: o.data.byteLength,
        uploaded: o.uploaded,
        httpMetadata: { contentType: o.contentType },
        async arrayBuffer() {
          return o.data;
        },
      };
    },
    async put(key: string, value: ArrayBuffer | Uint8Array, opts?: { httpMetadata?: { contentType?: string } }) {
      const buf =
        value instanceof Uint8Array
          ? (value.buffer.slice(value.byteOffset, value.byteOffset + value.byteLength) as ArrayBuffer)
          : value;
      const item = {
        data: buf,
        contentType: opts?.httpMetadata?.contentType ?? "application/octet-stream",
        uploaded: new Date(),
      };
      objek.set(key, item);
      return { key, size: buf.byteLength, uploaded: item.uploaded };
    },
    async delete(keys: string | string[]) {
      const list = Array.isArray(keys) ? keys : [keys];
      for (const k of list) objek.delete(k);
    },
    async list(opts?: { prefix?: string; limit?: number }) {
      const pref = opts?.prefix ?? "";
      const objects = [...objek.entries()]
        .filter(([k]) => k.startsWith(pref))
        .slice(0, opts?.limit ?? 1000)
        .map(([key, v]) => ({ key, size: v.data.byteLength, uploaded: v.uploaded }));
      return { objects, truncated: false, delimitedPrefixes: [] };
    },
  } as unknown as R2Bucket;
}

test("skema D1, relasi bersarang, kontrol akses peran, trigger AK3/absen/surat jalan, payroll, Auth, dan R2", async () => {
  const rahasia = "kunci-rahasia-uji-cloudflare-minimal-32-karakter!!";
  aturBindingUji({
    db: buatD1Memori(),
    media: buatR2Memori(),
    authSecret: rahasia,
    siteUrl: "https://magflow-elektrindo.workers.dev",
  });

  const admin = await buatKlienAdmin({ baseUrl: "https://magflow-elektrindo.workers.dev" });
  const anon = await buatKlienAnon({ baseUrl: "https://magflow-elektrindo.workers.dev" });

  // 1. Relasi bersarang 2 tingkat (assignments -> sites -> projects) & hidrasi boolean/JSON
  const { data: penugasanAndi, error: errAndi } = await admin
    .from("assignments")
    .select("site_id, shift, sites(id, nama, project_id, projects(id, kode, nama))")
    .eq("employee_id", "00000000-0000-0000-0000-000000000005")
    .maybeSingle();
  assert.equal(errAndi, null);
  assert.equal(penugasanAndi?.sites?.nama, "GI 150 kV Sukarame");
  assert.equal(penugasanAndi?.sites?.projects?.kode, "MEP-2026-014");

  const { data: tbm } = await admin
    .from("toolbox_meetings")
    .select("peserta, loto_terpasang")
    .eq("id", "00000000-0000-0000-0000-000000000801")
    .single();
  assert.equal(tbm?.loto_terpasang, true);
  assert.equal(Array.isArray(tbm?.peserta), true);
  assert.equal(tbm?.peserta.length, 3);

  // 2. Kontrol akses (pengganti RLS): PM proyek 101 hanya melihat proyek 101, Direktur melihat semua 4 proyek
  const sbPm = await buatKlienPengguna({
    employeeId: "00000000-0000-0000-0000-000000000006",
    jenis: "internal",
    peran: [{ role: "pm", project_id: "00000000-0000-0000-0000-000000000101" }],
  });
  const sbDirektur = await buatKlienPengguna({
    employeeId: "00000000-0000-0000-0000-000000000001",
    jenis: "internal",
    peran: [{ role: "direktur", project_id: null }],
  });
  const { count: jmlPm } = await sbPm.from("projects").select("id", { count: "exact", head: true }).eq("status", "berjalan");
  const { count: jmlDir } = await sbDirektur.from("projects").select("id", { count: "exact", head: true }).eq("status", "berjalan");
  assert.equal(jmlPm, 1);
  assert.equal(jmlDir, 4);

  // 3. Trigger SQLite blokir penugasan karyawan dengan AK3 kedaluwarsa (Rudi Hartono 008)
  const { error: errAk3 } = await admin.from("assignments").insert({
    employee_id: "00000000-0000-0000-0000-000000000008",
    site_id: "00000000-0000-0000-0000-000000000202",
    tanggal_mulai: "2026-12-16",
    shift: "pagi",
  });
  assert.equal(errAk3?.code, "P0001");
  assert.match(errAk3?.message ?? "", /Sertifikat AK3 kedaluwarsa/);

  // 4. Hook bisnis absensi geofence & efek samping stock_mutations -> surat jalan otomatis
  const sbTeknisi = await buatKlienPengguna({
    employeeId: "00000000-0000-0000-0000-000000000005",
    jenis: "internal",
    peran: [{ role: "teknisi", project_id: "00000000-0000-0000-0000-000000000101" }],
  });
  const { error: errLuarTanpaAlasan } = await sbTeknisi.from("attendance").insert({
    employee_id: "00000000-0000-0000-0000-000000000005",
    site_id: "00000000-0000-0000-0000-000000000201",
    jenis: "pulang",
    lat: -5.40,
    lng: 105.31,
    akurasi: 12,
    apd_ok: true,
    wajah_cocok: true,
    skor_wajah: 0.92,
  });
  assert.equal(errLuarTanpaAlasan?.code, "P0001");

  const { data: mut } = await admin
    .from("stock_mutations")
    .insert({ tujuan: "GI 150 kV Sukarame", isi_barang: "2 set kabel uji", dibuat_oleh: "00000000-0000-0000-0000-000000000006" })
    .select("id")
    .single();
  const { data: sj } = await admin.from("delivery_notes").select("nomor, status").eq("mutation_id", mut?.id).maybeSingle();
  assert.ok(sj?.nomor?.startsWith("SJ/MEP/"));
  assert.equal(sj?.status, "draf");

  // 5. RPC kartu identitas publik & rekap payroll + penguncian kasbon lunas
  const { data: kartu } = await anon.rpc("kartu_identitas_publik", { p_nik: "MEP-0142" });
  assert.equal(kartu?.nama, "Andi Saputra");
  assert.equal(kartu?.proyek_hari_ini?.kode, "MEP-2026-014");

  await admin.from("salary_components").upsert({
    employee_id: "00000000-0000-0000-0000-000000000005",
    skema: "bulanan",
    gaji_pokok: 6_000_000,
    tunjangan_jabatan: 1_000_000,
    tunjangan_site_harian: 100_000,
    tarif_lembur_jam: 50_000,
    uang_sppd_harian: 250_000,
    bpjs_persen_karyawan: 4,
  });
  const { data: kb } = await admin
    .from("kasbon")
    .insert({
      employee_id: "00000000-0000-0000-0000-000000000005",
      tanggal: "2026-12-05",
      nominal: 500_000,
      tenor_bulan: 1,
      cicilan: 500_000,
      alasan: "Kebutuhan mendadak lapangan",
      status: "disetujui",
    })
    .select("id")
    .single();

  const { data: jmlRekap, error: errRekap } = await sbDirektur.rpc("rekap_payroll", { p_bulan: "2026-12-01" });
  assert.equal(errRekap, null);
  assert.equal(jmlRekap, 11);

  const { data: sisaSebelumKunci } = await sbDirektur.rpc("kasbon_sisa", { k: kb?.id });
  assert.equal(sisaSebelumKunci, 0);

  await sbDirektur.from("payroll_periods").update({ status: "dikunci" }).eq("bulan", "2026-12-01");
  const { data: kbSetelah } = await admin.from("kasbon").select("status").eq("id", kb?.id).single();
  assert.equal(kbSetelah?.status, "lunas");

  // 6. Autentikasi D1 (createUser, signIn, refreshSession, signOut) & pendaftaran perangkat HP
  const { data: dibuat, error: errBuat } = await admin.auth.admin.createUser({
    email: "andi@magflow.co.id",
    password: "SandiKu4t123",
    user_metadata: { nama: "Andi Saputra" },
  });
  assert.equal(errBuat, null);
  await admin.from("employees").update({ auth_user_id: dibuat.user!.id }).eq("id", "00000000-0000-0000-0000-000000000005");

  const { data: masuk1 } = await anon.auth.signInWithPassword({ email: "andi@magflow.co.id", password: "SandiKu4t123" });
  assert.ok(masuk1.session?.access_token);

  const { data: dev1 } = await sbTeknisi.rpc("daftarkan_perangkat", { p_device_id: "hp-pertama-123456", p_nama_perangkat: "Samsung A55" });
  assert.equal(dev1?.status, "aktif");
  const { data: dev2 } = await sbTeknisi.rpc("daftarkan_perangkat", { p_device_id: "hp-kedua-999999", p_nama_perangkat: "Xiaomi 14" });
  assert.equal(dev2?.status, "menunggu_hr");

  const { data: segar } = await anon.auth.refreshSession({ refresh_token: masuk1.session!.refresh_token });
  assert.ok(segar.session?.access_token);

  await admin.auth.admin.signOut(dibuat.user!.id);
  const { data: sesudahCabut } = await admin.auth.getUser(segar.session!.access_token);
  assert.equal(sesudahCabut.user, null);

  // 7. Penyimpanan berkas privat Cloudflare R2 & tanda tangan URL /api/media
  const isiFoto = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3, 4]);
  const pathFoto = "absen/00000000-0000-0000-0000-000000000005/uji.png";
  const up = await admin.storage.from("fieldops-media").upload(pathFoto, isiFoto, { contentType: "image/png", upsert: false });
  assert.equal(up.error, null);

  const { data: signed } = await admin.storage.from("fieldops-media").createSignedUrl(pathFoto, 600);
  assert.ok(signed?.signedUrl.startsWith("https://magflow-elektrindo.workers.dev/api/media?"));
  const u = new URL(signed!.signedUrl);
  const sahMedia = await verifikasiMedia(
    u.searchParams.get("path")!,
    Number(u.searchParams.get("exp")),
    u.searchParams.get("sig")!,
    rahasia,
  );
  assert.equal(sahMedia, true);

  const dl = await admin.storage.from("fieldops-media").download(pathFoto);
  assert.equal(dl.data?.size, isiFoto.byteLength);

  aturBindingUji(null);
});

test("total biaya di daftar proyek sama dengan rincian di halaman proyek", async () => {
  const db = buatD1Memori();
  aturBindingUji({ db, media: buatR2Memori(), authSecret: "uji-rahasia-yang-cukup-panjang-123456" });
  const satu = async (sql: string) => (await db.prepare(sql).first<{ id: string }>())!.id;
  const karyawan = await satu("SELECT id FROM employees LIMIT 1");
  const proyek = (await db.prepare("SELECT id, kode FROM projects WHERE status = 'berjalan'").all<{ id: string; kode: string }>()).results;
  await db.exec("INSERT INTO vehicles (id, nama, nopol) VALUES ('v1', 'Uji', 'D 1 X'); INSERT INTO payroll_periods (id, bulan) VALUES ('pp1', '2031-01-01'), ('pp2', '2031-02-01')");
  for (const p of ["pp1", "pp2"]) await db.exec(`INSERT INTO payroll_lines (id, period_id, employee_id) VALUES ('l-${p}', '${p}', '${karyawan}')`);
  for (const [i, p] of proyek.entries()) {
    const k = i + 1;
    await db.exec(`INSERT INTO sites (id, project_id, nama, lat, lng, radius_m) VALUES ('s${k}', '${p.id}', 'S', 0, 0, 100);
      INSERT INTO project_budget (project_id, kategori, uraian, nilai) VALUES ('${p.id}', 'material', 'a', ${k * 1000}), ('${p.id}', 'upah', 'b', ${k * 77});
      INSERT INTO purchase_orders (nomor, vendor, project_id, nominal, status) VALUES ('U${k}-1', 'V', '${p.id}', ${k * 11}, 'disetujui'), ('U${k}-2', 'V', '${p.id}', 5000000, 'ditolak');
      INSERT INTO payroll_line_sites (line_id, site_id, upah, uang_makan, transport, tunjangan_site, lembur, bpjs) VALUES ('l-pp1', 's${k}', ${k}, 2, 3, 4, 5, 6), ('l-pp2', 's${k}', 7, 8, 9, 10, 11, 12);
      INSERT INTO dana_operasional (site_id, diajukan_oleh, keperluan, nominal, status, realisasi) VALUES ('s${k}', '${karyawan}', 'uji', 900, 'selesai', ${k * 13}), ('s${k}', '${karyawan}', 'uji', 800, 'dicairkan', NULL), ('s${k}', '${karyawan}', 'uji', 70000, 'disetujui', NULL);
      INSERT INTO reimbursements (employee_id, project_id, kategori, tanggal, nominal, keterangan, struk_url, status) VALUES ('${karyawan}', '${p.id}', 'material', '2031-01-01', ${k * 17}, 'x', 'y', 'disetujui'), ('${karyawan}', '${p.id}', 'makan', '2031-01-01', 60000, 'x', 'y', 'menunggu');
      INSERT INTO vehicle_logs (vehicle_id, employee_id, project_id, tanggal, tujuan, km_awal, bbm_rp) VALUES ('v1', '${karyawan}', '${p.id}', '2031-01-01', 't', 1, ${k * 19});
      INSERT INTO subcon_opnames (subkon, pekerjaan, proyek_nama, persen_opname, nominal_termin, status) VALUES ('s', 'p', '${p.kode} tahap 1', 10, ${k * 23}, 'disetujui'), ('s', 'p', '${p.kode}', 10, 40000, 'menunggu')`);
  }
  const ringkas = await muatAnggaran(db);
  assert.ok(ringkas.length >= 2);
  const klien = await buatKlienAdmin();
  for (const a of ringkas) {
    const b = await muatBiayaProyek(klien, a.id);
    assert.equal(a.rab, b.totalRab, a.kode);
    assert.equal(a.biaya, b.totalReal, a.kode);
  }
});

test("tidak ada kueri dengan UNION lebih dari lima bagian (batas SQLite di Durable Object)", () => {
  const langgar: string[] = [];
  for (const dir of ["lib", "app", "cloudflare"])
    for (const f of readdirSync(dir, { recursive: true, encoding: "utf8" })) {
      if (!/\.tsx?$/.test(f)) continue;
      for (const [q] of readFileSync(path.join(dir, f), "utf8").matchAll(/`[^`]*`/g)) if ((q.match(/\bUNION\b/g) ?? []).length > 4) langgar.push(f);
    }
  assert.deepEqual(langgar, []);
});
