import { randomUUID } from "node:crypto";
import { z } from "zod";
import { butirRab, hargaRata, hitungTerima, nilaiRetensi, rapikanQty, totalUbah, tulisQty, type BarisPenawaran, type BarisPesanan, type BarisUbah } from "@/lib/barang";
import { buatKlienServer } from "@/lib/cloudflare/client";
import { formatRupiah } from "@/lib/format";
import { zTanggal } from "@/lib/tanggal-sah";
import { kabari, penerimaProyek } from "@/lib/server/aksi-hp";
import { ambilNomorSurat } from "@/lib/server/aksi-lanjutan";
import { hariIniWib } from "@/lib/server/buku";
import { geserProyek, pastikanCukup, posisiKontrak } from "@/lib/server/kontrak-nilai";
import { galatDb, GalatApi, punyaPeran, wajibInternal, wajibPeran, type Konteks } from "@/lib/server/konteks";

/**
 * Penerimaan barang PO, stok gudang, pekerjaan tambah kurang, tindak lanjut penawaran, penilaian vendor dan klien,
 * surat karyawan, dan perangkat yang sedang masuk.
 */

const uuid = z.guid();
const teks = (n: number, m = 1) => z.string().trim().min(m).max(n);
const opsi = (n: number) => z.string().trim().max(n).optional().nullable();
const tanggal = zTanggal;
const uuidOpsi = z.union([uuid, z.literal("")]).optional().nullable();
const tglOpsi = z.union([tanggal, z.literal("")]).optional().nullable();
const qty = z.number().positive("Jumlah harus lebih dari nol.").max(1e9);
const uang = z.number().int().min(0).max(1e12);
const skor = z.coerce.number().int().min(1).max(5);

export const zBarisUbah = z.object({ jenis: z.enum(["tambah", "kurang"]), nama: teks(200), qty, satuan: teks(20), harga: uang });

export const SKEMA_ERP = {
  penawaran_tindak: z.object({ id: uuid, catatan: teks(300, 3), berikut: tglOpsi }),
  penawaran_ke_rab: z.object({ id: uuid, projectId: uuid }),
  po_terima: z.object({ poId: uuid, tanggal, keGudang: z.boolean(), catatan: opsi(300), isi: z.array(z.object({ baris: z.number().int().min(0).max(99), qty })).min(1, "Isi jumlah yang datang.").max(100) }),
  po_terima_batal: z.object({ id: uuid }),
  vendor_nilai: z.object({ poId: uuid, harga: skor, waktu: skor, mutu: skor, catatan: opsi(300) }),
  stok_catat: z.object({ stokId: uuid, jenis: z.enum(["masuk", "keluar", "kembali", "opname"]), jumlah: z.number().min(0).max(1e9), tanggal, projectId: uuidOpsi, harga: uang.optional().nullable(), keterangan: opsi(300) }),
  stok_catat_batal: z.object({ id: uuid }),
  ubah_buat: z.object({ kontrakId: uuid, tanggal, judul: teks(200, 3), alasan: opsi(1000), hariTambah: z.number().int().min(-365).max(365).optional(), rincian: z.array(zBarisUbah).min(1, "Isi minimal satu pekerjaan.").max(60) }),
  ubah_ajukan: z.object({ id: uuid }),
  ubah_setujui: z.object({ id: uuid, penandatangan: teks(120), ttdDataUrl: z.string().regex(/^data:image\/png;base64,[A-Za-z0-9+/=]+$/, "Tanda tangan belum ada.").max(700_000) }),
  ubah_tolak: z.object({ id: uuid, catatan: teks(500, 5) }),
  ubah_catat_setuju: z.object({ id: uuid, penandatangan: teks(120, 3) }),
  klien_nilai: z.object({ bastId: uuid, skor, komentar: opsi(500) }),
  surat_karyawan_buat: z.object({
    jenis: z.enum(["tugas", "keterangan", "peringatan"]), employeeId: uuid, tanggal, perihal: teks(200, 3), isi: opsi(2000), tempat: opsi(200),
    mulai: tglOpsi, sampai: tglOpsi, tingkat: z.coerce.number().int().min(1).max(3).optional().nullable(),
  }),
  sesi_keluarkan: z.object({ id: uuid }),
  sesi_keluarkan_lain: z.object({}),
} as const;
export type AksiErp = keyof typeof SKEMA_ERP;
type D<A extends AksiErp> = z.output<(typeof SKEMA_ERP)[A]>;
type Baris = Record<string, unknown>;

async function ambil(ctx: Konteks, tabel: string, id: string, kolom = "*"): Promise<Baris> {
  const { data } = await ctx.admin.from(tabel).select(kolom).eq("id", id).maybeSingle();
  if (!data) throw new GalatApi(404, "Data tidak ditemukan. Mungkin sudah dihapus.", "tidak_ada");
  return data as unknown as Baris;
}
const audit = (ctx: Konteks, aksi: string, tabel: string, data: unknown) => ctx.admin.from("audit_log").insert({ aktor_id: ctx.pegawai.id, aksi, tabel, data_baru: data });

async function ubahBila(ctx: Konteks, tabel: string, id: string, status: string, nilai: Baris) {
  const { data, error } = await ctx.admin.from(tabel).update(nilai).eq("id", id).eq("status", status).select("id");
  if (error) galatDb(error, "Perubahan gagal disimpan.");
  if (!data?.length) throw new GalatApi(409, "Data sudah diubah orang lain. Muat ulang halaman.", "sudah_diputuskan");
}

/** Tanggal catatan barang tidak boleh di masa depan. */
function wajibLampau(tgl: string) {
  if (tgl > hariIniWib()) throw new GalatApi(422, "Tanggal tidak boleh setelah hari ini.", "data_tidak_valid");
}

/* ------------------------------------------------------------------ stok */

export const PERAN_GUDANG = ["pm", "finance", "site_lead", "hse", "direktur"] as const;

/** Barang gudang dengan nama dan satuan yang sama dipakai lagi; bila belum ada, dibuat. */
async function cariAtauBuatStok(ctx: Konteks, nama: string, satuan: string): Promise<{ id: string; baru: boolean }> {
  const cari = async () => {
    const r = await ctx.admin.db.prepare("SELECT id, arsip FROM stok_barang WHERE nama = ? COLLATE NOCASE AND satuan = ? COLLATE NOCASE").bind(nama, satuan).first<{ id: string; arsip: number }>();
    if (r?.arsip) await ctx.admin.from("stok_barang").update({ arsip: 0 }).eq("id", r.id);
    return r?.id;
  };
  const ada = await cari();
  if (ada) return { id: ada, baru: false };
  const { data, error } = await ctx.admin.from("stok_barang").insert({ nama, satuan }).select("id").single();
  if (data) return { id: data.id as string, baru: true };
  const kini = await cari();
  if (kini) return { id: kini, baru: false };
  galatDb(error, "Barang gudang gagal dibuat.");
}

/** Mengeluarkan barang gudang untuk surat jalan. Semua atau tidak sama sekali. */
export async function keluarkanStok(ctx: Konteks, sjId: string, projectId: string | null, barang: { stokId: string; qty: number }[]) {
  const { data: mut } = await ctx.admin.from("stok_mutasi").select("stok_id, jumlah, harga").in("stok_id", barang.map((b) => b.stokId));
  const baris = barang.map((b) => ({
    stok_id: b.stokId, jumlah: -b.qty, tanggal: hariIniWib(), jenis: "keluar", harga: hargaRata((mut ?? []).filter((m) => m.stok_id === b.stokId) as never[]),
    surat_jalan_id: sjId, project_id: projectId, dibuat_oleh: ctx.pegawai.id,
  }));
  for (const b of baris) {
    const { error } = await ctx.admin.from("stok_mutasi").insert(b);
    if (error) galatDb(error, "Stok gagal dicatat.");
  }
  await kabariStokMenipis(ctx, barang.map((b) => b.stokId));
}

async function kabariStokMenipis(ctx: Konteks, ids: string[]) {
  const [{ data: b }, { data: m }] = await Promise.all([
    ctx.admin.from("stok_barang").select("id, nama, satuan, minimum").in("id", ids).gt("minimum", 0),
    ctx.admin.from("stok_mutasi").select("stok_id, jumlah").in("stok_id", ids),
  ]);
  const kurang = (b ?? []).map((x) => ({ ...x, sisa: (m ?? []).filter((y) => y.stok_id === x.id).reduce((n, y) => n + Number(y.jumlah), 0) })).filter((x) => x.sisa <= Number((x as Baris).minimum));
  if (!kurang.length) return;
  await kabari(ctx, await penerimaProyek(ctx.admin, null, ["pm", "finance"]), "tugas", "Stok gudang menipis", kurang.map((x) => `${(x as Baris).nama} sisa ${tulisQty(x.sisa)} ${(x as Baris).satuan}`).join(", ").slice(0, 300), "/kantor/gudang?tab=stok&saring=menipis");
}

/* ------------------------------------------------------------- penerimaan */

/** Pesanan lengkap menutup permintaan barangnya; penerimaan yang dibatalkan membukanya lagi. */
async function selaraskanPermintaan(ctx: Konteks, po: Baris) {
  const { data: t } = await ctx.admin.from("po_terima").select("baris, qty").eq("po_id", po.id as string);
  const { lengkap } = hitungTerima(po.rincian as BarisPesanan[], t ?? []);
  const { data: r } = await ctx.admin.from("material_requests").select("id, nomor, status, diminta_oleh").eq("po_id", po.id as string).maybeSingle();
  if (!r) return lengkap;
  if (lengkap && r.status === "dipesan") {
    const { data } = await ctx.admin.from("material_requests").update({ status: "diterima" }).eq("id", r.id).eq("status", "dipesan").select("id");
    if (data?.length) await kabari(ctx, [r.diminta_oleh as string], "tugas", `Barang ${r.nomor} sudah datang`, `Semua barang dari ${po.nomor} sudah diterima.`, "/kantor/gudang?tab=permintaan");
  } else if (!lengkap && r.status === "diterima") {
    await ctx.admin.from("material_requests").update({ status: "dipesan" }).eq("id", r.id).eq("status", "diterima");
  }
  return lengkap;
}

export async function terimaPo(ctx: Konteks, d: D<"po_terima">) {
  const po = await ambil(ctx, "purchase_orders", d.poId, "id, nomor, status, project_id, rincian, dibuat_oleh, nominal");
  wajibPeran(ctx, [...PERAN_GUDANG], (po.project_id as string | null) ?? undefined);
  if (po.status !== "disetujui") throw new GalatApi(409, "PO ini belum disetujui, jadi barangnya belum bisa diterima.", "status_tidak_valid");
  const rincian = (po.rincian as BarisPesanan[] | null) ?? [];
  if (!rincian.length) throw new GalatApi(409, "PO lama ini belum punya rincian barang. Kembalikan dulu ke menunggu, isi rinciannya, lalu setujui lagi.", "data_tidak_lengkap");
  wajibLampau(d.tanggal);
  if (new Set(d.isi.map((i) => i.baris)).size !== d.isi.length) throw new GalatApi(422, "Barang yang sama diisi dua kali.", "data_tidak_valid");
  const { data: ada } = await ctx.admin.from("po_terima").select("baris, qty").eq("po_id", d.poId);
  const kini = hitungTerima(rincian, ada ?? []);
  for (const i of d.isi) {
    const b = kini.baris[i.baris];
    if (!b) throw new GalatApi(422, "Barang itu tidak ada di PO.", "data_tidak_valid");
    if (i.qty > b.sisa + 0.00001) throw new GalatApi(422, `${b.nama}: tinggal ${tulisQty(b.sisa)} ${b.satuan} yang belum datang.`, "data_tidak_valid");
  }
  const dibuat: string[] = [];
  const stokBaru: string[] = [];
  try {
    for (const i of d.isi) {
      const b = rincian[i.baris];
      const { data: t, error } = await ctx.admin
        .from("po_terima")
        .insert({ po_id: d.poId, baris: i.baris, qty: i.qty, tanggal: d.tanggal, ke_gudang: d.keGudang, catatan: d.catatan || null, dibuat_oleh: ctx.pegawai.id })
        .select("id")
        .single();
      if (error || !t) galatDb(error, "Penerimaan gagal dicatat.");
      dibuat.push(t!.id as string);
      if (d.keGudang) {
        const s = await cariAtauBuatStok(ctx, b.nama.trim(), b.satuan.trim());
        if (s.baru) stokBaru.push(s.id);
        // PO proyek sudah menjadi biaya proyek itu, jadi barangnya masuk gudang tanpa nilai supaya tidak terhitung dua kali.
        const harga = po.project_id ? 0 : Number(b.harga ?? 0);
        const { error: e } = await ctx.admin.from("stok_mutasi").insert({ stok_id: s.id, jumlah: i.qty, tanggal: d.tanggal, jenis: "terima_po", harga, po_terima_id: t!.id, keterangan: po.nomor, dibuat_oleh: ctx.pegawai.id });
        if (e) galatDb(e, "Stok gagal ditambah.");
      }
    }
  } catch (e) {
    if (dibuat.length) await ctx.admin.from("po_terima").delete().in("id", dibuat);
    if (stokBaru.length) await ctx.admin.from("stok_barang").delete().in("id", stokBaru);
    throw e;
  }
  const lengkap = await selaraskanPermintaan(ctx, po);
  await audit(ctx, "PO_TERIMA", "po_terima", { po: po.nomor, isi: d.isi, ke_gudang: d.keGudang, lengkap });
  if (po.dibuat_oleh) await kabari(ctx, [po.dibuat_oleh as string], "tugas", lengkap ? `Barang ${po.nomor} lengkap` : `Sebagian barang ${po.nomor} datang`, d.isi.map((i) => `${tulisQty(i.qty)} ${rincian[i.baris].satuan} ${rincian[i.baris].nama}`).join(", ").slice(0, 300), "/kantor/keuangan?tab=po");
  return { id: d.poId, lengkap };
}

/* ---------------------------------------------------------- tambah kurang */

async function ambilUbah(ctx: Konteks, id: string) {
  const u = await ambil(ctx, "kontrak_ubah", id);
  const k = await ambil(ctx, "kontrak_klien", u.kontrak_id as string, "id, project_id, klien_nama, judul, status, retensi_persen");
  return { u, k };
}

async function setujuiUbah(ctx: Konteks, u: Baris, k: Baris, isi: { penandatangan: string; tanda_tangan_url?: string }) {
  if (u.status !== "diajukan") throw new GalatApi(409, u.status === "disetujui" ? "Perubahan ini sudah disetujui." : "Perubahan ini belum diajukan ke klien.", "sudah_diputuskan");
  const nilai = Number(u.nilai);
  const p = await posisiKontrak(ctx, k.id as string);
  const total = p.total + nilai;
  if (total <= 0) throw new GalatApi(409, "Pengurangannya melebihi nilai kontrak.", "data_tidak_valid");
  pastikanCukup(total, nilaiRetensi(total, k.retensi_persen), p);
  await ubahBila(ctx, "kontrak_ubah", u.id as string, "diajukan", { status: "disetujui", ditandatangani_at: new Date().toISOString(), catatan_klien: null, ...isi });
  await geserProyek(ctx, k.id as string, nilai, Number(u.hari_tambah), 1);
  await audit(ctx, "TAMBAH_KURANG_SETUJU", "kontrak_ubah", { id: u.id, nomor: u.nomor, nilai, oleh: isi.penandatangan });
  const ke = await penerimaProyek(ctx.admin, (k.project_id as string | null) ?? null, ["pm", "finance", "direktur"]);
  await kabari(ctx, ke, "tugas", "Pekerjaan tambah kurang disetujui klien", `${u.nomor} · ${u.judul} · ${nilai < 0 ? "−" : "+"}${formatRupiah(Math.abs(nilai))}`, `/kantor/keuangan/kontrak/${k.id}`);
  return { id: u.id as string, nomor: u.nomor as string };
}

const wajibKlien = (ctx: Konteks, projectId: unknown) => {
  if (!projectId || !punyaPeran(ctx, ["klien", "direktur"], projectId as string)) throw new GalatApi(403, "Persetujuan ini diberikan oleh perwakilan klien proyek.", "tanpa_hak");
};

/* ---------------------------------------------------------------- jalankan */

export async function jalankanErp(ctx: Konteks, aksi: AksiErp, data: unknown): Promise<Record<string, unknown>> {
  switch (aksi) {
    // ------------------------------------------------- klien dan semua akun
    case "ubah_setujui": {
      const d = data as D<"ubah_setujui">;
      const { u, k } = await ambilUbah(ctx, d.id);
      wajibKlien(ctx, k.project_id);
      if (u.status !== "diajukan") throw new GalatApi(409, "Perubahan ini sudah diputuskan.", "sudah_diputuskan");
      const png = Buffer.from(d.ttdDataUrl.split(",")[1], "base64");
      if (png.length < 200) throw new GalatApi(422, "Tanda tangan masih kosong.", "isian_tidak_lengkap");
      const path = `bast/${ctx.pegawai.id}/${randomUUID()}.png`;
      const { error } = await ctx.admin.storage.from("fieldops-media").upload(path, png, { contentType: "image/png" });
      if (error) throw new GalatApi(500, "Tanda tangan gagal disimpan.", "simpan_gagal");
      try {
        return await setujuiUbah(ctx, u, k, { penandatangan: d.penandatangan, tanda_tangan_url: path });
      } catch (e) {
        await ctx.admin.storage.from("fieldops-media").remove([path]);
        throw e;
      }
    }
    case "ubah_tolak": {
      const d = data as D<"ubah_tolak">;
      const { u, k } = await ambilUbah(ctx, d.id);
      if (ctx.pegawai.jenis === "internal") wajibPeran(ctx, ["finance", "direktur"]);
      else wajibKlien(ctx, k.project_id);
      if (u.status !== "diajukan") throw new GalatApi(409, "Perubahan ini sudah diputuskan.", "sudah_diputuskan");
      await ubahBila(ctx, "kontrak_ubah", d.id, "diajukan", { status: "ditolak", catatan_klien: d.catatan });
      await audit(ctx, "TAMBAH_KURANG_TOLAK", "kontrak_ubah", { id: d.id, nomor: u.nomor, catatan: d.catatan });
      await kabari(ctx, await penerimaProyek(ctx.admin, (k.project_id as string | null) ?? null, ["pm", "finance", "direktur"]), "persetujuan", "Klien menolak pekerjaan tambah kurang", `${u.nomor}: ${d.catatan}`, `/kantor/keuangan/kontrak/${k.id}`);
      return { id: d.id };
    }
    case "klien_nilai": {
      const d = data as D<"klien_nilai">;
      const b = await ambil(ctx, "bast_handovers", d.bastId, "id, nomor, project_id, status");
      if (ctx.pegawai.jenis !== "klien" || !b.project_id || !punyaPeran(ctx, ["klien"], b.project_id as string)) throw new GalatApi(403, "Penilaian diisi oleh perwakilan klien proyek.", "tanpa_hak");
      if (b.status !== "ditandatangani") throw new GalatApi(409, "Penilaian diisi setelah berita acara ditandatangani.", "status_tidak_valid");
      const { data: n, error } = await ctx.admin.from("klien_nilai").insert({ bast_id: d.bastId, project_id: b.project_id, skor: d.skor, komentar: d.komentar || null, oleh: ctx.pegawai.id }).select("id").single();
      if (error?.code === "23505") throw new GalatApi(409, "Penilaian ini sudah pernah dikirim. Terima kasih.", "duplikat");
      if (error || !n) galatDb(error, "Penilaian gagal dikirim.");
      await kabari(ctx, await penerimaProyek(ctx.admin, b.project_id as string, ["pm", "direktur"]), "tugas", `Klien memberi nilai ${d.skor} dari 5`, `${b.nomor}${d.komentar ? `: ${d.komentar}` : ""}`.slice(0, 300), `/kantor/proyek/${b.project_id}?tab=keuangan`);
      return { id: n!.id as string };
    }
    case "sesi_keluarkan":
    case "sesi_keluarkan_lain": {
      const { data: c } = await (await buatKlienServer()).auth.getClaims();
      const sid = c?.claims.sid;
      if (!sid) throw new GalatApi(403, "Buka lewat peramban untuk mengatur perangkat.", "tanpa_hak");
      const id = aksi === "sesi_keluarkan" ? (data as D<"sesi_keluarkan">).id : null;
      if (id === sid) throw new GalatApi(409, "Ini perangkat yang sedang Anda pakai. Tekan Keluar untuk mengakhirinya.", "status_tidak_valid");
      const r = await ctx.admin.db
        .prepare(`UPDATE auth_sessions SET revoked = 1 WHERE user_id = ? AND revoked = 0 AND ${id ? "id = ?" : "id <> ?"}`)
        .bind(ctx.user.id, id ?? sid)
        .run();
      if (id && !r.meta.changes) throw new GalatApi(404, "Perangkat itu sudah keluar.", "tidak_ada");
      await audit(ctx, "SESI_KELUARKAN", "auth_sessions", { id: id ?? "semua selain ini" });
      return { id: id ?? sid };
    }
  }

  wajibInternal(ctx);
  switch (aksi) {
    // ------------------------------------------------------------ penawaran
    case "penawaran_tindak": {
      const d = data as D<"penawaran_tindak">;
      wajibPeran(ctx, ["pm", "finance", "direktur"]);
      const q = await ambil(ctx, "quotations", d.id, "status, catatan_tindak");
      if (q.status !== "dikirim") throw new GalatApi(409, "Tindak lanjut hanya untuk penawaran yang sedang ditunggu jawabannya.", "status_tidak_valid");
      const hari = hariIniWib();
      if (d.berikut && d.berikut <= hari) throw new GalatApi(422, "Tanggal berikutnya harus setelah hari ini.", "data_tidak_valid");
      const [y, b, t] = hari.split("-");
      const catatan = [`${t}/${b}/${y.slice(2)} ${d.catatan}`, q.catatan_tindak].filter(Boolean).join("\n").slice(0, 3000);
      await ubahBila(ctx, "quotations", d.id, "dikirim", { catatan_tindak: catatan, tindak_lanjut: d.berikut || null });
      return { id: d.id };
    }
    case "penawaran_ke_rab": {
      const d = data as D<"penawaran_ke_rab">;
      wajibPeran(ctx, ["pm", "finance", "direktur"], d.projectId);
      const q = await ambil(ctx, "quotations", d.id, "nomor, status, rincian, rab_at");
      const rincian = (q.rincian as BarisPenawaran[] | null) ?? [];
      if (q.status !== "menang") throw new GalatApi(409, "RAB disalin setelah penawarannya menang.", "status_tidak_valid");
      if (!rincian.length) throw new GalatApi(409, "Penawaran ini tidak punya rincian barang. Isi RAB langsung di proyeknya.", "data_tidak_lengkap");
      const p = await ambil(ctx, "projects", d.projectId, "kode, status");
      if (p.status === "selesai") throw new GalatApi(409, "Proyek itu sudah selesai.", "status_tidak_valid");
      // Ditandai lebih dulu: dua kali tekan tidak menyalin RAB dua kali.
      const { data: kunci, error } = await ctx.admin.from("quotations").update({ rab_at: new Date().toISOString(), project_id: d.projectId }).eq("id", d.id).is("rab_at", null).select("id");
      if (error) galatDb(error, "RAB gagal disalin.");
      if (!kunci?.length) throw new GalatApi(409, "Rincian penawaran ini sudah pernah disalin ke RAB.", "duplikat");
      const butir = butirRab(rincian).map((b) => ({ id: randomUUID() as string, project_id: d.projectId, ...b }));
      const { data: jadi, error: e } = await ctx.admin.from("project_budget").insert(butir).select("id");
      if (e || jadi?.length !== butir.length) {
        // Baris yang sempat masuk ikut ditarik supaya percobaan berikutnya tidak menggandakan RAB.
        await ctx.admin.from("project_budget").delete().in("id", butir.map((b) => b.id));
        await ctx.admin.from("quotations").update({ rab_at: null }).eq("id", d.id);
        galatDb(e, "RAB gagal disalin.");
      }
      await audit(ctx, "RAB_DARI_PENAWARAN", "project_budget", { penawaran: q.nomor, proyek: p.kode, butir: butir.length });
      return { id: d.projectId, jumlah: butir.length };
    }

    // ----------------------------------------------------------- pembelian
    case "po_terima":
      return terimaPo(ctx, data as D<"po_terima">);
    case "po_terima_batal": {
      const d = data as D<"po_terima_batal">;
      const t = await ambil(ctx, "po_terima", d.id);
      const po = await ambil(ctx, "purchase_orders", t.po_id as string, "id, nomor, project_id, rincian");
      wajibPeran(ctx, ["pm", "finance", "direktur"], (po.project_id as string | null) ?? undefined);
      const { error } = await ctx.admin.from("po_terima").delete().eq("id", d.id);
      if (error) galatDb(error, "Penerimaan gagal dibatalkan.");
      await selaraskanPermintaan(ctx, po);
      await audit(ctx, "PO_TERIMA_BATAL", "po_terima", { po: po.nomor, ...t });
      return { id: d.id };
    }
    case "vendor_nilai": {
      const d = data as D<"vendor_nilai">;
      const po = await ambil(ctx, "purchase_orders", d.poId, "id, nomor, vendor, status, project_id");
      wajibPeran(ctx, ["pm", "finance", "direktur"], (po.project_id as string | null) ?? undefined);
      if (po.status !== "disetujui") throw new GalatApi(409, "Vendor dinilai setelah PO-nya disetujui dan barangnya datang.", "status_tidak_valid");
      const isi = { vendor: po.vendor, harga: d.harga, waktu: d.waktu, mutu: d.mutu, catatan: d.catatan || null, dibuat_oleh: ctx.pegawai.id };
      const { data: lama } = await ctx.admin.from("vendor_nilai").select("id").eq("po_id", d.poId).maybeSingle();
      const { error } = lama ? await ctx.admin.from("vendor_nilai").update(isi).eq("id", lama.id) : await ctx.admin.from("vendor_nilai").insert({ po_id: d.poId, ...isi });
      if (error) galatDb(error, "Penilaian gagal disimpan.");
      await audit(ctx, "VENDOR_NILAI", "vendor_nilai", { po: po.nomor, ...isi });
      return { id: d.poId };
    }

    // ---------------------------------------------------------------- stok
    case "stok_catat": {
      const d = data as D<"stok_catat">;
      wajibPeran(ctx, d.jenis === "opname" || d.jenis === "masuk" ? ["pm", "finance", "direktur"] : [...PERAN_GUDANG]);
      wajibLampau(d.tanggal);
      const s = await ambil(ctx, "stok_barang", d.stokId, "id, nama, satuan, arsip");
      if (s.arsip) throw new GalatApi(409, "Barang ini sudah dihapus dari gudang.", "terkunci");
      const { data: mut } = await ctx.admin.from("stok_mutasi").select("jumlah, harga, project_id").eq("stok_id", d.stokId);
      const sisa = rapikanQty((mut ?? []).reduce((n, m) => n + Number(m.jumlah), 0));
      const proyek = d.projectId || null;
      let jumlah = d.jumlah;
      let harga = hargaRata((mut ?? []) as never[]);
      if (d.jenis === "opname") {
        jumlah = rapikanQty(d.jumlah - sisa);
        if (!jumlah) return { id: d.stokId, pesan: "Jumlah di gudang sudah sesuai catatan." };
        if (!d.keterangan) throw new GalatApi(422, "Tulis sebab selisihnya di keterangan.", "data_tidak_valid");
      } else if (d.jumlah <= 0) throw new GalatApi(422, "Jumlah harus lebih dari nol.", "data_tidak_valid");
      if (d.jenis === "masuk") harga = d.harga ?? harga;
      if (d.jenis === "keluar") {
        if (!proyek && !d.keterangan) throw new GalatApi(422, "Pilih proyek yang memakai barang, atau tulis keperluannya.", "data_tidak_valid");
        if (d.jumlah > sisa + 0.00001) throw new GalatApi(422, `Stok ${s.nama} tinggal ${tulisQty(sisa)} ${s.satuan}.`, "data_tidak_valid");
        jumlah = -d.jumlah;
      }
      if (d.jenis === "kembali") {
        if (!proyek) throw new GalatApi(422, "Pilih proyek yang mengembalikan barang.", "data_tidak_valid");
        const dari = (mut ?? []).filter((m) => m.project_id === proyek);
        const dibawa = rapikanQty(-dari.reduce((n, m) => n + Number(m.jumlah), 0));
        if (d.jumlah > dibawa + 0.00001) throw new GalatApi(422, `Proyek itu hanya membawa ${tulisQty(Math.max(0, dibawa))} ${s.satuan} dari gudang.`, "data_tidak_valid");
        // Dikembalikan dengan harga saat dibawa, supaya biaya proyek berkurang sebesar barangnya.
        harga = hargaRata(dari.map((m) => ({ jumlah: -Number(m.jumlah), harga: Number(m.harga) })));
      }
      if (proyek) await ambil(ctx, "projects", proyek, "id");
      const { data: m, error } = await ctx.admin
        .from("stok_mutasi")
        .insert({ stok_id: d.stokId, jumlah, tanggal: d.tanggal, jenis: d.jenis, harga, project_id: d.jenis === "keluar" || d.jenis === "kembali" ? proyek : null, keterangan: d.keterangan || null, dibuat_oleh: ctx.pegawai.id })
        .select("id")
        .single();
      if (error || !m) galatDb(error, "Catatan stok gagal disimpan.");
      if (jumlah < 0) await kabariStokMenipis(ctx, [d.stokId]);
      return { id: m!.id as string };
    }
    case "stok_catat_batal": {
      const d = data as D<"stok_catat_batal">;
      wajibPeran(ctx, ["pm", "finance", "direktur"]);
      const m = await ambil(ctx, "stok_mutasi", d.id);
      if (m.po_terima_id) throw new GalatApi(409, "Catatan ini berasal dari penerimaan PO. Batalkan penerimaannya di Keuangan, Purchase order.", "terkunci");
      if (m.surat_jalan_id) throw new GalatApi(409, "Catatan ini berasal dari surat jalan. Hapus surat jalannya di Gudang.", "terkunci");
      const { error } = await ctx.admin.from("stok_mutasi").delete().eq("id", d.id);
      if (error) galatDb(error, "Catatan stok gagal dihapus.");
      return { id: d.id };
    }

    // ------------------------------------------------------- tambah kurang
    case "ubah_buat": {
      const d = data as D<"ubah_buat">;
      const k = await ambil(ctx, "kontrak_klien", d.kontrakId, "id, project_id, status, langsung, klien_nama");
      wajibPeran(ctx, ["finance", "direktur"]);
      if (k.langsung) throw new GalatApi(409, "Invoice tanpa PO diubah langsung isinya.", "status_tidak_valid");
      if (k.status !== "berjalan") throw new GalatApi(409, "Kontrak sudah selesai. Buka kembali dulu.", "status_tidak_valid");
      const nilai = totalUbah(d.rincian as BarisUbah[]);
      if (!nilai && !d.hariTambah) throw new GalatApi(422, "Nilainya nol dan waktunya tidak berubah.", "data_tidak_valid");
      const { data: no } = await ctx.admin.rpc("nomor_dokumen", { p_awalan: "CCO" });
      const { data: u, error } = await ctx.admin
        .from("kontrak_ubah")
        .insert({ kontrak_id: d.kontrakId, nomor: no, tanggal: d.tanggal, judul: d.judul, alasan: d.alasan || null, rincian: d.rincian, nilai, hari_tambah: d.hariTambah ?? 0, dibuat_oleh: ctx.pegawai.id })
        .select("id, nomor")
        .single();
      if (error || !u) galatDb(error, "Pekerjaan tambah kurang gagal disimpan.");
      return { id: u!.id as string, nomor: u!.nomor as string };
    }
    case "ubah_ajukan": {
      const d = data as D<"ubah_ajukan">;
      wajibPeran(ctx, ["finance", "direktur"]);
      const { u, k } = await ambilUbah(ctx, d.id);
      if (u.status !== "draf") throw new GalatApi(409, "Perubahan ini sudah diajukan.", "sudah_diputuskan");
      if (k.status !== "berjalan") throw new GalatApi(409, "Kontrak sudah selesai.", "status_tidak_valid");
      await ubahBila(ctx, "kontrak_ubah", d.id, "draf", { status: "diajukan" });
      if (k.project_id) await kabari(ctx, await penerimaProyek(ctx.admin, k.project_id as string, ["klien"]), "persetujuan", "Perubahan pekerjaan menunggu persetujuan Anda", `${u.nomor} · ${u.judul}`, `/portal?proyek=${k.project_id}#tambah-kurang`);
      await audit(ctx, "TAMBAH_KURANG_AJUKAN", "kontrak_ubah", { id: d.id, nomor: u.nomor });
      return { id: d.id };
    }
    case "ubah_catat_setuju": {
      const d = data as D<"ubah_catat_setuju">;
      wajibPeran(ctx, ["finance", "direktur"]);
      const { u, k } = await ambilUbah(ctx, d.id);
      return setujuiUbah(ctx, u, k, { penandatangan: d.penandatangan });
    }

    // ------------------------------------------------------ surat karyawan
    case "surat_karyawan_buat": {
      const d = data as D<"surat_karyawan_buat">;
      wajibPeran(ctx, ["hr", "direktur"], null);
      const e = await ambil(ctx, "employees", d.employeeId, "id, nama, jenis");
      if (e.jenis !== "internal") throw new GalatApi(422, "Pilih karyawan.", "data_tidak_valid");
      if (d.jenis === "tugas" && (!d.mulai || !d.tempat)) throw new GalatApi(422, "Surat tugas butuh tempat dan tanggal mulai.", "isian_tidak_lengkap");
      if (d.jenis === "peringatan" && (!d.tingkat || !d.isi)) throw new GalatApi(422, "Surat peringatan butuh tingkat dan uraian pelanggarannya.", "isian_tidak_lengkap");
      if (d.mulai && d.sampai && d.sampai < d.mulai) throw new GalatApi(422, "Tanggal selesai sebelum tanggal mulai.", "data_tidak_valid");
      const kode = { tugas: "ST", keterangan: "SKK", peringatan: "SP" }[d.jenis];
      const { nomor } = await ambilNomorSurat(ctx, { kode, tanggal: d.tanggal, perihal: d.perihal, tujuan: e.nama as string, projectId: null });
      const { data: s, error } = await ctx.admin
        .from("surat_karyawan")
        .insert({ nomor, jenis: d.jenis, employee_id: d.employeeId, tanggal: d.tanggal, perihal: d.perihal, isi: d.isi || null, tempat: d.tempat || null, mulai: d.mulai || null, sampai: d.sampai || null, tingkat: d.jenis === "peringatan" ? d.tingkat : null, dibuat_oleh: ctx.pegawai.id })
        .select("id")
        .single();
      if (error || !s) galatDb(error, "Surat gagal disimpan.");
      if (d.jenis === "tugas") await kabari(ctx, [d.employeeId], "tugas", "Anda mendapat surat tugas", `${d.perihal}, ${d.tempat}. Nomor ${nomor}, salinannya di HR.`);
      return { id: s!.id as string, nomor };
    }
  }
  throw new GalatApi(400, "Tindakan tidak dikenal.", "aksi_tidak_dikenal");
}
