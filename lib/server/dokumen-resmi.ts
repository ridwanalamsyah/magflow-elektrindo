import { GalatApi, punyaPeranGlobal, wajibPeran, type Konteks } from "@/lib/server/konteks";
import { namaInsiden } from "@/lib/kontrak/hp";
import type { Blok, Dokumen } from "@/lib/server/pdf-dokumen";
import type { Profil } from "@/lib/server/pdf-tagihan";
import { LABEL_STATUS_PROYEK, progresProyek } from "@/lib/server/proyek";
import { unduhBerkas } from "@/lib/server/tagihan-data";
import { rupiahDokumen, tanggalSurat, terbilangRupiah } from "@/lib/tagihan";
import type { Peran } from "@/lib/peran";
import { nilaiBaris, tulisQty, type BarisPenawaran, type BarisPesanan, type BarisUbah } from "@/lib/barang";
import { nilaiKontrakKini } from "@/lib/server/kontrak-nilai";
import { geserHari } from "@/lib/hak-kerja";

/**
 * Dokumen resmi berkop (PDF) per baris data. Setiap jenis memeriksa hak akses sendiri:
 * peran internal (global atau per proyek) dan, untuk dokumen proyek, akun klien yang tertaut ke proyek itu.
 */

type R = Record<string, unknown>;
export interface HasilDokumen {
  dok: Dokumen;
  berkas: string;
}
interface DefDokumen {
  /** Peran internal yang boleh membuka. */
  peran: Peran[];
  /** Akun klien yang tertaut ke proyek dokumen ini juga boleh membuka. */
  klien?: boolean;
  muat: (ctx: Konteks, id: string, q: URLSearchParams, a: Akses) => Promise<HasilDokumen>;
}
interface Akses {
  /** true bila pembuka adalah akun klien (bukan karyawan). */
  klien: boolean;
  profil: Profil;
  ttd: Uint8Array | null;
}

const n = (v: unknown) => Number(v ?? 0);
const tglIso = (v: unknown) => String(v ?? "").slice(0, 10);
const tglWib = (v: unknown) => (v ? new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date(String(v))) : "");
const jamWib = (v: unknown) =>
  v ? new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", day: "2-digit", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(String(v))) + " WIB" : "-";
const hariIni = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
const namaBulan = (b: string) => new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${b.slice(0, 7)}-01T00:00:00Z`));
const angka = (v: number, d = 0) => v.toLocaleString("id-ID", { minimumFractionDigits: d, maximumFractionDigits: d });
const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const tglId = (s: string) => new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${s}T00:00:00Z`));

function bolehProyek(ctx: Konteks, pid: string | null, peran: Peran[], klien: boolean): { ok: boolean; klien: boolean } {
  if (ctx.pegawai.jenis === "klien") {
    return { ok: klien && !!pid && ctx.peran.some((p) => p.role === "klien" && p.project_id === pid), klien: true };
  }
  const ok = ctx.peran.some((p) => peran.includes(p.role) && (p.project_id === null || (pid !== null && p.project_id === pid)));
  return { ok, klien: false };
}

function wajibProyek(ctx: Konteks, pid: string | null, def: DefDokumen) {
  const b = bolehProyek(ctx, pid, def.peran, !!def.klien);
  if (!b.ok) throw new GalatApi(403, "Anda tidak punya akses ke dokumen ini.", "tanpa_hak");
}

async function proyekDari(ctx: Konteks, pid: unknown): Promise<R | null> {
  if (!pid) return null;
  const { data } = await ctx.admin.from("projects").select("kode, nama, klien").eq("id", String(pid)).maybeSingle();
  return (data as R) ?? null;
}

async function namaPegawai(ctx: Konteks, id: unknown): Promise<string | null> {
  if (!id) return null;
  const { data } = await ctx.admin.from("employees").select("nama").eq("id", String(id)).maybeSingle();
  return (data?.nama as string) ?? null;
}

function jsonArray(v: unknown): string[] {
  if (Array.isArray(v)) return v.map(String);
  if (typeof v === "string") {
    try {
      const j = JSON.parse(v);
      return Array.isArray(j) ? j.map(String) : [];
    } catch {
      return [];
    }
  }
  return [];
}

async function foto(ctx: Konteks, paths: string[], maks: number): Promise<Uint8Array[]> {
  const hasil = await Promise.all(paths.slice(0, maks).map((p) => unduhBerkas(ctx.admin, p).catch(() => null)));
  return hasil.filter((x): x is Uint8Array => !!x);
}

const L_PO: Record<string, string> = { menunggu: "Menunggu persetujuan finance", menunggu_direktur: "Menunggu persetujuan direktur", disetujui: "Disetujui", ditolak: "Ditolak" };
const L_SJ: Record<string, string> = { draf: "Draf", dikirim: "Dalam perjalanan", diterima: "Diterima" };
const L_INSIDEN: Record<string, string> = { draf: "Draf", dilaporkan: "Dilaporkan", diselidiki: "Dalam penyelidikan", ditutup: "Ditutup" };
const L_ITP: Record<string, string> = { belum: "Belum", menunggu_saksi: "Menunggu saksi", lulus: "Lulus", gagal: "Gagal" };

/** Harga di tabel barang tanpa "Rp" dan desimal supaya kolomnya lega. */
const harga = (v: unknown) => (n(v) < 0 ? `-${angka(Math.abs(n(v)))}` : angka(n(v)));
const KOLOM_BARANG = [
  { judul: "No", lebar: 5, tengah: true },
  { judul: "Uraian", lebar: 43 },
  { judul: "Volume", lebar: 14, tengah: true },
  { judul: "Harga satuan (Rp)", lebar: 18, kanan: true },
  { judul: "Jumlah (Rp)", lebar: 20, kanan: true },
];
/** Baris barang untuk dokumen luar; harga modal tidak pernah ikut dicetak. */
const barisBarang = (r: { nama: string; uraian?: string | null; qty: number; satuan: string; harga?: number | null }[]) =>
  r.map((b, i) => [String(i + 1), `${b.nama}${b.uraian ? `\n${b.uraian}` : ""}`, `${tulisQty(b.qty)} ${b.satuan}`, harga(b.harga), harga(nilaiBaris(b))]);
const ROMAWI = ["", "I", "II", "III"];

export const DOKUMEN: Record<string, DefDokumen> = {
  // -----------------------------------------------------------------
  kontrak_ubah: {
    peran: ["finance", "direktur"],
    klien: true,
    async muat(ctx, id, _q, a) {
      const { data: u } = await ctx.admin.from("kontrak_ubah").select("*").eq("id", id).maybeSingle();
      const { data: k } = u ? await ctx.admin.from("kontrak_klien").select("project_id, klien_nama, nomor_po, tanggal_po, judul, pekerjaan, nilai_ubah, kontrak_item(qty, harga_satuan)").eq("id", u.kontrak_id as string).maybeSingle() : { data: null };
      if (!u || !k) throw new GalatApi(404, "Perubahan pekerjaan tidak ditemukan.", "tidak_ada");
      wajibProyek(ctx, (k.project_id as string) ?? null, DOKUMEN.kontrak_ubah);
      if (a.klien && u.status === "draf") throw new GalatApi(404, "Perubahan pekerjaan tidak ditemukan.", "tidak_ada");
      const sah = u.status === "disetujui";
      const nilai = n(u.nilai);
      const awal = nilaiKontrakKini(k.kontrak_item as { qty: number; harga_satuan: number }[], 0);
      // Perubahan lain yang sudah disetujui; dokumen yang sudah ditandatangani hanya menghitung yang lebih dulu.
      let q = ctx.admin.from("kontrak_ubah").select("nilai").eq("kontrak_id", u.kontrak_id as string).eq("status", "disetujui").neq("id", id);
      if (sah && u.ditandatangani_at) q = q.lt("ditandatangani_at", u.ditandatangani_at as string);
      const { data: lain } = await q;
      const sebelum = awal + (lain ?? []).reduce((s, x) => s + n(x.nilai), 0);
      const hari = n(u.hari_tambah);
      const ttd = u.tanda_tangan_url ? await unduhBerkas(ctx.admin, u.tanda_tangan_url as string).catch(() => null) : null;
      return {
        berkas: `Tambah-kurang-${u.nomor}`,
        dok: {
          profil: a.profil,
          ttdPerusahaan: u.status === "draf" ? null : a.ttd,
          judul: "Persetujuan Pekerjaan Tambah Kurang",
          nomor: u.nomor as string,
          subjudul: sah ? `Disetujui klien ${jamWib(u.ditandatangani_at)}` : u.status === "ditolak" ? "Ditolak klien" : "Menunggu persetujuan klien",
          tanggal: tglIso(u.tanggal),
          capAir: sah ? undefined : u.status === "ditolak" ? "DITOLAK" : "DRAF",
          blok: [
            {
              tipe: "kv",
              lebarLabel: 90,
              baris: [
                ["Kepada Yth.", k.klien_nama as string],
                ["Nomor PO", `${k.nomor_po} tanggal ${tanggalSurat(tglIso(k.tanggal_po))}`],
                ["Pekerjaan", (k.pekerjaan || k.judul) as string],
                ["Perubahan", u.judul as string],
                ...(u.alasan ? ([["Alasan", u.alasan as string]] as [string, string][]) : []),
              ],
            },
            {
              tipe: "tabel",
              kolom: KOLOM_BARANG,
              baris: barisBarang(((u.rincian ?? []) as BarisUbah[]).map((b) => ({ ...b, nama: `${b.nama}${b.jenis === "kurang" ? " (dikurangi)" : ""}`, harga: (b.jenis === "kurang" ? -1 : 1) * n(b.harga) }))),
              kosong: "Tidak ada perubahan nilai.",
              total: [
                { label: "Nilai kontrak sebelumnya", nilai: rupiahDokumen(sebelum) },
                { label: nilai < 0 ? "Pekerjaan kurang" : "Pekerjaan tambah", nilai: `${nilai < 0 ? "-" : ""}${rupiahDokumen(Math.abs(nilai))}` },
                { label: "Nilai kontrak menjadi", nilai: rupiahDokumen(sebelum + nilai), tebal: true },
              ],
            },
            { tipe: "paragraf", teks: "Nilai di atas belum termasuk PPN.", kecil: true, abu: true },
            { tipe: "paragraf", teks: `${hari ? `Waktu pelaksanaan ${hari > 0 ? "bertambah" : "berkurang"} ${Math.abs(hari)} hari kalender.` : "Waktu pelaksanaan tidak berubah."} Ketentuan lain dalam PO atau kontrak tetap berlaku. Persetujuan ini menjadi bagian yang tidak terpisahkan dari kontrak.` },
          ],
          penanda: [
            { peran: "Diajukan oleh,", instansi: a.profil.nama, nama: a.profil.penandatangan_nama ?? "", jabatan: a.profil.penandatangan_jabatan ?? undefined, perusahaan: true },
            { peran: "Disetujui oleh,", instansi: k.klien_nama as string, nama: (u.penandatangan as string) ?? "", gambar: ttd, tanggal: sah && ttd ? `Ditandatangani elektronik ${jamWib(u.ditandatangani_at)}` : undefined },
          ],
        },
      };
    },
  },

  // -----------------------------------------------------------------
  surat_karyawan: {
    peran: ["hr", "direktur"],
    async muat(ctx, id, _q, a) {
      wajibPeran(ctx, DOKUMEN.surat_karyawan.peran, null);
      const { data: s } = await ctx.admin.from("surat_karyawan").select("*, employees(nama, jabatan, status_kontrak, mulai_kerja, kontrak_sampai, aktif)").eq("id", id).maybeSingle();
      if (!s) throw new GalatApi(404, "Surat tidak ditemukan.", "tidak_ada");
      const e = (Array.isArray(s.employees) ? s.employees[0] : s.employees) as R;
      const direksi: [string, string][] = [["Nama", a.profil.penandatangan_nama ?? "-"], ["Jabatan", a.profil.penandatangan_jabatan ?? "Direktur"], ["Perusahaan", a.profil.nama]];
      const orang: [string, string][] = [["Nama", e.nama as string], ["Jabatan", (e.jabatan as string) || "-"]];
      const rentang = s.mulai ? `${tanggalSurat(tglIso(s.mulai))}${s.sampai ? ` sampai ${tanggalSurat(tglIso(s.sampai))}` : " sampai selesai"}` : "-";
      const isi = (s.isi as string) || "";
      const P = (teks: string): Blok => ({ tipe: "paragraf", teks });
      const blok: Record<string, () => { judul: string; blok: Blok[] }> = {
        tugas: () => ({
          judul: "Surat Tugas",
          blok: [
            P("Yang bertanda tangan di bawah ini:"), { tipe: "kv", baris: direksi },
            P("Memberikan tugas kepada:"), { tipe: "kv", baris: [...orang, ["Tugas", s.perihal as string], ["Tempat", (s.tempat as string) || "-"], ["Waktu", rentang]] },
            ...(isi ? [P(isi)] : []),
            P("Yang bersangkutan agar melaksanakan tugas dengan penuh tanggung jawab, mematuhi aturan K3 di lokasi, dan melaporkan hasilnya setelah selesai. Demikian surat tugas ini dibuat untuk dipergunakan sebagaimana mestinya."),
          ],
        }),
        keterangan: () => ({
          judul: "Surat Keterangan Kerja",
          blok: [
            P("Yang bertanda tangan di bawah ini:"), { tipe: "kv", baris: direksi },
            P("Dengan ini menerangkan bahwa:"),
            {
              tipe: "kv",
              baris: [
                ...orang,
                ["Status", { tetap: "Karyawan tetap", pkwt: "Karyawan kontrak (PKWT)", harian: "Pekerja harian" }[e.status_kontrak as string] ?? "Karyawan"],
                ...(e.mulai_kerja ? ([["Bekerja sejak", tanggalSurat(tglIso(e.mulai_kerja))]] as [string, string][]) : []),
              ],
            },
            P(`adalah benar ${e.aktif ? "karyawan yang masih aktif bekerja" : "pernah bekerja"} di ${a.profil.nama}.`),
            ...(isi ? [P(isi)] : []),
            P(`Surat keterangan ini dibuat untuk keperluan ${s.perihal} dan dapat dipergunakan sebagaimana mestinya.`),
          ],
        }),
        peringatan: () => {
          const berlaku = tglIso(s.sampai) || (() => { const d = new Date(`${tglIso(s.tanggal)}T00:00:00Z`); const h = d.getUTCDate(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + 7, 0); return geserHari(d.toISOString().slice(0, 10), Math.min(0, h - d.getUTCDate())); })();
          return {
            judul: `Surat Peringatan ${ROMAWI[n(s.tingkat)]}`,
            blok: [
              P("Surat peringatan ini ditujukan kepada:"), { tipe: "kv", baris: [...orang, ["Pelanggaran", s.perihal as string]] },
              P(isi),
              P(`Sehubungan dengan hal tersebut, perusahaan memberikan Surat Peringatan ${ROMAWI[n(s.tingkat)]} yang berlaku sampai ${tanggalSurat(berlaku)}. Kami berharap Saudara memperbaiki sikap dan kinerja serta tidak mengulangi pelanggaran.`),
              P(n(s.tingkat) >= 3 ? "Bila pelanggaran terjadi lagi dalam masa berlaku surat ini, perusahaan dapat mengambil tindakan sesuai peraturan perusahaan dan ketentuan ketenagakerjaan yang berlaku." : "Bila pelanggaran terjadi lagi dalam masa berlaku surat ini, perusahaan dapat memberikan surat peringatan berikutnya sesuai ketentuan yang berlaku."),
            ],
          };
        },
      };
      const { judul, blok: b } = blok[s.jenis as string]();
      return {
        berkas: `${judul.replace(/ /g, "-")}-${e.nama}`,
        dok: {
          profil: a.profil,
          ttdPerusahaan: a.ttd,
          judul,
          nomor: s.nomor as string,
          tanggal: tglIso(s.tanggal),
          blok: b,
          penanda: [
            { peran: "Hormat kami,", instansi: a.profil.nama, nama: a.profil.penandatangan_nama ?? "", jabatan: a.profil.penandatangan_jabatan ?? undefined, perusahaan: true },
            ...(s.jenis === "peringatan" ? [{ peran: "Diterima oleh,", nama: e.nama as string, jabatan: (e.jabatan as string) ?? undefined }] : []),
          ],
        },
      };
    },
  },

  // -----------------------------------------------------------------
  penawaran: {
    peran: ["pm", "finance", "direktur"],
    async muat(ctx, id, _q, a) {
      const { data: qt } = await ctx.admin.from("quotations").select("*").eq("id", id).maybeSingle();
      if (!qt) throw new GalatApi(404, "Penawaran tidak ditemukan.", "tidak_ada");
      wajibPeran(ctx, DOKUMEN.penawaran.peran); // tidak terikat proyek: sama dengan yang melihat halaman Penjualan
      const pid = (qt.prospect_id as string) ?? null;
      const { data: pr } = pid ? await ctx.admin.from("prospects").select("*").eq("id", pid).maybeSingle() : await ctx.admin.from("prospects").select("*").eq("quotation_id", id).maybeSingle();
      const sub = n(qt.subtotal);
      const ppn = n(qt.ppn);
      const total = n(qt.total);
      const persenPpn = sub ? Math.round((ppn / sub) * 1000) / 10 : 11;
      const tanggal = tglWib(qt.created_at) || hariIni();
      const berlaku = new Date(Date.parse(`${tanggal}T00:00:00Z`) + 30 * 86_400_000).toISOString().slice(0, 10);
      const pembuat = await namaPegawai(ctx, qt.dibuat_oleh);
      const barang = (qt.rincian ?? []) as BarisPenawaran[];
      const blok: Blok[] = [
        {
          tipe: "kv",
          lebarLabel: 80,
          baris: [
            ["Kepada Yth.", [pr?.nama && pr?.perusahaan ? `Bapak/Ibu ${pr.nama}` : null, qt.klien as string].filter(Boolean).join("\n")],
            ...(pr?.no_hp || pr?.email ? ([["Kontak", [pr?.no_hp, pr?.email].filter(Boolean).join(" · ")]] as [string, string][]) : []),
            ["Perihal", `Penawaran harga ${qt.judul}`],
          ],
        },
        {
          tipe: "paragraf",
          teks: `Dengan hormat,\nBersama surat ini ${a.profil.nama} menyampaikan penawaran harga untuk pekerjaan ${qt.judul}${pr?.layanan ? ` (${pr.layanan})` : ""} dengan rincian sebagai berikut.`,
        },
        {
          tipe: "tabel",
          kolom: barang.length ? KOLOM_BARANG : [
            { judul: "No", lebar: 5, tengah: true },
            { judul: "Uraian pekerjaan", lebar: 60 },
            { judul: "Volume", lebar: 10, tengah: true },
            { judul: "Jumlah (Rp)", lebar: 25, kanan: true },
          ],
          baris: barang.length ? barisBarang(barang) : [["1", `${qt.judul}${pr?.ringkasan ? `\n${pr.ringkasan}` : ""}`, "1 lot", rupiahDokumen(sub)]],
          total: [
            { label: "Subtotal", nilai: rupiahDokumen(sub) },
            { label: `PPN ${angka(persenPpn, persenPpn % 1 ? 1 : 0)}%`, nilai: rupiahDokumen(ppn) },
            { label: "Total penawaran", nilai: rupiahDokumen(total), tebal: true },
          ],
        },
        { tipe: "paragraf", teks: `Terbilang: ${terbilangRupiah(total)}`, kecil: true, abu: true },
        { tipe: "judul", teks: "Syarat dan ketentuan" },
        {
          tipe: "paragraf",
          teks: [
            `1. Penawaran ini berlaku sampai ${tanggalSurat(berlaku)} (30 hari sejak tanggal surat).`,
            "2. Harga sudah termasuk PPN sesuai ketentuan yang berlaku, belum termasuk biaya yang tidak disebut dalam uraian.",
            "3. Pembayaran bertahap per termin sesuai progres yang disepakati dalam PO atau kontrak, berdasarkan BAST yang ditandatangani.",
            "4. Jadwal pelaksanaan dikonfirmasi setelah PO atau surat perintah kerja diterima.",
            "5. Pekerjaan dilaksanakan sesuai standar K3 dan prosedur mutu perusahaan; hasil uji diterbitkan dengan kode verifikasi.",
          ].join("\n"),
        },
        { tipe: "paragraf", teks: "Demikian penawaran ini kami sampaikan. Atas perhatian dan kerja samanya kami ucapkan terima kasih." },
      ];
      return {
        berkas: `Penawaran-${qt.nomor}`,
        dok: {
          profil: a.profil,
          ttdPerusahaan: qt.status === "dikirim" || qt.status === "menang" ? a.ttd : null,
          judul: "Surat Penawaran Harga",
          nomor: qt.nomor as string,
          tanggal,
          capAir: qt.status === "draf" || qt.status === "menunggu_direktur" ? "DRAF" : undefined,
          blok,
          penanda: [{ peran: "Hormat kami,", instansi: a.profil.nama, nama: a.profil.penandatangan_nama ?? "", jabatan: a.profil.penandatangan_jabatan ?? undefined, perusahaan: true }],
          catatanAkhir: pembuat ? `Disiapkan oleh ${pembuat}.` : undefined,
        },
      };
    },
  },

  // -----------------------------------------------------------------
  po: {
    peran: ["pm", "finance", "direktur"],
    async muat(ctx, id, _q, a) {
      const { data: po } = await ctx.admin.from("purchase_orders").select("*").eq("id", id).maybeSingle();
      if (!po) throw new GalatApi(404, "PO tidak ditemukan.", "tidak_ada");
      wajibProyek(ctx, (po.project_id as string) ?? null, DOKUMEN.po);
      const p = await proyekDari(ctx, po.project_id);
      const pembuat = await namaPegawai(ctx, po.dibuat_oleh);
      const nominal = n(po.nominal);
      const disetujui = po.status === "disetujui";
      const barang = (po.rincian ?? []) as BarisPesanan[];
      return {
        berkas: `PO-${po.nomor}`,
        dok: {
          profil: a.profil,
          ttdPerusahaan: disetujui ? a.ttd : null,
          judul: "Purchase Order",
          nomor: po.nomor as string,
          subjudul: `Status: ${L_PO[po.status as string] ?? po.status}`,
          tanggal: tglWib(po.created_at),
          capAir: po.status === "ditolak" ? "DITOLAK" : disetujui ? undefined : "DRAF",
          blok: [
            {
              tipe: "kv",
              baris: [
                ["Kepada (vendor)", po.vendor as string],
                ["Untuk proyek", p ? `${p.kode} · ${p.nama}` : "Umum / kantor"],
                ...(p?.klien ? ([["Klien proyek", p.klien as string]] as [string, string][]) : []),
                ["Tanggal PO", tanggalSurat(tglWib(po.created_at))],
                ...(po.dibutuhkan ? ([["Barang dibutuhkan", tanggalSurat(tglIso(po.dibutuhkan))]] as [string, string][]) : []),
              ],
            },
            { tipe: "paragraf", teks: "Dengan ini kami memesan barang/jasa berikut dengan ketentuan yang tercantum di bawah." },
            {
              tipe: "tabel",
              kolom: barang.length ? KOLOM_BARANG : [
                { judul: "No", lebar: 5, tengah: true },
                { judul: "Uraian barang / jasa", lebar: 70 },
                { judul: "Nilai (Rp)", lebar: 25, kanan: true },
              ],
              baris: barang.length ? barisBarang(barang) : [["1", (po.uraian as string) || `Pengadaan untuk ${p ? p.nama : "kebutuhan kantor"}`, rupiahDokumen(nominal)]],
              total: [{ label: "Total PO", nilai: rupiahDokumen(nominal), tebal: true }],
            },
            { tipe: "paragraf", teks: `Terbilang: ${terbilangRupiah(nominal)}`, kecil: true, abu: true },
            { tipe: "judul", teks: "Ketentuan" },
            {
              tipe: "paragraf",
              teks: [
                "1. Nomor PO wajib dicantumkan pada surat jalan, faktur, dan invoice vendor.",
                "2. Barang/jasa diterima setelah diperiksa sesuai spesifikasi; yang tidak sesuai dapat dikembalikan.",
                "3. Pembayaran dilakukan setelah invoice dan dokumen serah terima lengkap diterima bagian keuangan.",
              ].join("\n"),
            },
          ],
          penanda: [
            { peran: "Dibuat oleh,", nama: pembuat ?? "", jabatan: "Pemohon" },
            { peran: "Disetujui oleh,", instansi: a.profil.nama, nama: disetujui ? (a.profil.penandatangan_nama ?? "") : "", jabatan: a.profil.penandatangan_jabatan ?? undefined, perusahaan: disetujui },
            { peran: "Diterima vendor,", instansi: po.vendor as string, nama: "" },
          ],
        },
      };
    },
  },

  // -----------------------------------------------------------------
  bast: {
    peran: ["pm", "finance", "direktur"],
    klien: true,
    async muat(ctx, id, _q, a) {
      const { data: b } = await ctx.admin.from("bast_handovers").select("*").eq("id", id).maybeSingle();
      if (!b) throw new GalatApi(404, "BAST tidak ditemukan.", "tidak_ada");
      wajibProyek(ctx, (b.project_id as string) ?? null, DOKUMEN.bast);
      const p = await proyekDari(ctx, b.project_id);
      const ttdKlien = b.tanda_tangan_url ? await unduhBerkas(ctx.admin, b.tanda_tangan_url as string).catch(() => null) : null;
      const sah = b.status === "ditandatangani";
      const tgl = tglWib(b.ditandatangani_at ?? b.diajukan_at);
      const hari = HARI[new Date(`${tgl}T12:00:00Z`).getUTCDay()];
      return {
        berkas: `BAST-${b.nomor}`,
        dok: {
          profil: a.profil,
          ttdPerusahaan: a.ttd,
          judul: "Berita Acara Serah Terima Pekerjaan",
          nomor: b.nomor as string,
          subjudul: sah ? `Ditandatangani klien ${jamWib(b.ditandatangani_at)}` : "Menunggu tanda tangan klien",
          capAir: sah ? undefined : "DRAF",
          blok: [
            {
              tipe: "paragraf",
              teks: `Pada hari ini ${hari}, tanggal ${tanggalSurat(tgl)}, kami yang bertanda tangan di bawah ini:`,
            },
            {
              tipe: "kv",
              lebarLabel: 90,
              baris: [
                ["Pihak Pertama", `${a.profil.penandatangan_nama ?? "-"}, ${a.profil.penandatangan_jabatan ?? "Direktur"}, mewakili ${a.profil.nama} (pelaksana pekerjaan).`],
                ["Pihak Kedua", `${(b.penandatangan as string) || "................................"}, mewakili ${p?.klien ?? "pemberi kerja"} (pemberi kerja).`],
              ],
            },
            { tipe: "paragraf", teks: "Dengan ini menyatakan bahwa Pihak Pertama telah menyelesaikan dan menyerahkan pekerjaan berikut kepada Pihak Kedua:" },
            {
              tipe: "kv",
              lebarLabel: 90,
              baris: [
                ["Proyek", p ? `${p.kode} · ${p.nama}` : "-"],
                ["Pekerjaan", b.judul as string],
                ["Progres termin", `${b.termin_persen}%`],
                ["Nilai termin", `${rupiahDokumen(n(b.nilai_termin))} (${terbilangRupiah(n(b.nilai_termin))})`],
              ],
            },
            {
              tipe: "paragraf",
              teks:
                "Pihak Kedua telah memeriksa dan menerima hasil pekerjaan tersebut dalam keadaan baik sesuai lingkup yang disepakati. Berita acara ini menjadi dasar penagihan termin terkait. Demikian berita acara ini dibuat dengan sebenarnya untuk dipergunakan sebagaimana mestinya.",
            },
          ],
          penanda: [
            { peran: "Pihak Pertama,", instansi: a.profil.nama, nama: a.profil.penandatangan_nama ?? "", jabatan: a.profil.penandatangan_jabatan ?? undefined, perusahaan: true },
            {
              peran: "Pihak Kedua,",
              instansi: (p?.klien as string) ?? "Pemberi kerja",
              nama: (b.penandatangan as string) ?? "",
              gambar: ttdKlien,
              tanggal: sah ? `Ditandatangani elektronik ${jamWib(b.ditandatangani_at)}` : undefined,
            },
          ],
          catatanAkhir: sah ? "Tanda tangan Pihak Kedua dibubuhkan secara elektronik melalui Portal Klien dan tercatat di log audit sistem." : undefined,
        },
      };
    },
  },

  // -----------------------------------------------------------------
  surat_jalan: {
    peran: ["pm", "finance", "hse", "direktur"],
    async muat(ctx, id, _q, a) {
      const { data: sj } = await ctx.admin.from("delivery_notes").select("*").eq("id", id).maybeSingle();
      if (!sj) throw new GalatApi(404, "Surat jalan tidak ditemukan.", "tidak_ada");
      wajibPeran(ctx, DOKUMEN.surat_jalan.peran); // tidak terikat proyek: sama dengan yang melihat halaman Gudang
      const { data: m } = sj.mutation_id ? await ctx.admin.from("stock_mutations").select("dibuat_oleh").eq("id", sj.mutation_id as string).maybeSingle() : { data: null };
      const pembuat = await namaPegawai(ctx, m?.dibuat_oleh);
      const barang = String(sj.isi ?? "")
        .split(/\r?\n|;|\s\+\s/)
        .map((s) => s.trim())
        .filter(Boolean);
      return {
        berkas: `Surat-jalan-${sj.nomor}`,
        dok: {
          profil: a.profil,
          judul: "Surat Jalan",
          nomor: sj.nomor as string,
          subjudul: `Status: ${L_SJ[sj.status as string] ?? sj.status}`,
          tanggal: tglWib(sj.created_at),
          blok: [
            {
              tipe: "kv",
              baris: [
                ["Tujuan pengiriman", sj.tujuan as string],
                ["Tanggal kirim", tanggalSurat(tglWib(sj.created_at))],
                ["Dikeluarkan oleh", pembuat ? `${pembuat} (gudang)` : "Gudang"],
              ],
            },
            { tipe: "paragraf", teks: "Mohon diterima barang-barang berikut dalam keadaan baik dan lengkap:" },
            {
              tipe: "tabel",
              kolom: [
                { judul: "No", lebar: 6, tengah: true },
                { judul: "Nama barang / keterangan", lebar: 70 },
                { judul: "Kondisi diterima", lebar: 24, tengah: true },
              ],
              baris: barang.map((x, i) => [String(i + 1), x, "Baik / Rusak"]),
              kosong: "Isi surat jalan kosong.",
            },
            { tipe: "paragraf", teks: "Barang yang sudah diterima dan ditandatangani menjadi tanggung jawab penerima. Kerusakan atau kekurangan harap dicatat pada kolom kondisi sebelum ditandatangani.", kecil: true, abu: true },
          ],
          penanda: [
            { peran: "Pengirim,", instansi: a.profil.nama, nama: pembuat ?? "", jabatan: "Gudang" },
            { peran: "Pengemudi / kurir,", nama: "" },
            { peran: "Penerima,", nama: "", jabatan: "Nama jelas & tanggal" },
          ],
        },
      };
    },
  },

  // -----------------------------------------------------------------
  insiden: {
    peran: ["hse", "pm", "direktur"],
    async muat(ctx, id, _q, a) {
      const { data: i } = await ctx.admin.from("incidents").select("*").eq("id", id).maybeSingle();
      if (!i) throw new GalatApi(404, "Laporan insiden tidak ditemukan.", "tidak_ada");
      const { data: s } = await ctx.admin.from("sites").select("nama, project_id").eq("id", i.site_id as string).maybeSingle();
      const p = await proyekDari(ctx, s?.project_id);
      wajibProyek(ctx, (s?.project_id as string) ?? null, DOKUMEN.insiden);
      const [pelapor, penutup, gambar] = await Promise.all([namaPegawai(ctx, i.pelapor_id), namaPegawai(ctx, i.ditutup_oleh), foto(ctx, jsonArray(i.foto_url), 6)]);
      const nomor = `INS-${tglWib(i.created_at).replace(/-/g, "")}-${String(i.id).slice(0, 4).toUpperCase()}`;
      const blok: Blok[] = [
        {
          tipe: "ringkasan",
          item: [
            { label: "Jenis kejadian", nilai: namaInsiden(i.jenis) },
            { label: "Korban cedera", nilai: i.cedera ? "Ada" : "Tidak ada" },
            { label: "Status", nilai: L_INSIDEN[i.status as string] ?? String(i.status) },
          ],
        },
        {
          tipe: "kv",
          baris: [
            ["Waktu laporan", jamWib(i.created_at)],
            ["Proyek", p ? `${p.kode} · ${p.nama}` : "-"],
            ["Lokasi / site", (s?.nama as string) ?? "-"],
            ["Pelapor", pelapor ?? "-"],
            ...(penutup ? ([["Ditutup oleh", penutup]] as [string, string][]) : []),
          ],
        },
        { tipe: "judul", teks: "Kronologi kejadian" },
        { tipe: "paragraf", teks: (i.kronologi as string) || "Tidak diisi." },
        { tipe: "judul", teks: "Tindakan yang diambil" },
        { tipe: "paragraf", teks: (i.tindakan_diambil as string) || "Tidak diisi." },
      ];
      if (gambar.length) blok.push({ tipe: "judul", teks: "Dokumentasi" }, { tipe: "foto", gambar, keterangan: `${gambar.length} foto dari aplikasi lapangan.` });
      return {
        berkas: `Laporan-insiden-${nomor}`,
        dok: {
          profil: a.profil,
          judul: "Laporan Insiden K3",
          nomor,
          tanggal: tglWib(i.created_at),
          blok,
          penanda: [
            { peran: "Pelapor,", nama: pelapor ?? "" },
            { peran: "Diperiksa HSE,", nama: penutup ?? "" },
            { peran: "Mengetahui,", instansi: a.profil.nama, nama: "", jabatan: "Project Manager" },
          ],
        },
      };
    },
  },

  // -----------------------------------------------------------------
  proyek: {
    peran: ["hse", "pm", "finance", "direktur"],
    klien: true,
    async muat(ctx, id, q, a) {
      const { data: p } = await ctx.admin.from("projects").select("*").eq("id", id).maybeSingle();
      if (!p) throw new GalatApi(404, "Proyek tidak ditemukan.", "tidak_ada");
      wajibProyek(ctx, id, DOKUMEN.proyek);
      const bulan = q.get("bulan");
      if (bulan && !/^\d{4}-\d{2}$/.test(bulan)) throw new GalatApi(400, "Bulan tidak valid.", "data_tidak_valid");
      const minggu = q.get("minggu");
      if (minggu && !/^\d{4}-\d{2}-\d{2}$/.test(minggu)) throw new GalatApi(400, "Minggu tidak valid.", "data_tidak_valid");
      const mingguAkhir = minggu ? new Date(Date.parse(`${minggu}T00:00:00Z`) + 7 * 86_400_000).toISOString().slice(0, 10) : null;
      const periode = minggu ? `Minggu ${tglId(minggu)} – ${tglId(new Date(Date.parse(`${mingguAkhir}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10))}` : null;
      const lihatUang = !a.klien && ctx.peran.some((r) => ["pm", "finance", "direktur"].includes(r.role) && (r.project_id === null || r.project_id === id));

      const { data: sites } = await ctx.admin.from("sites").select("id, nama, project_id").eq("project_id", id).order("nama");
      const ss = (sites ?? []) as { id: string; nama: string; project_id: string }[];
      const siteIds = ss.map((s) => s.id).concat("00000000-0000-0000-0000-000000000000");
      let qLap = ctx.admin
        .from("daily_reports")
        .select("tanggal, site_id, employee_id, progres_persen, uraian, status")
        .in("site_id", siteIds)
        .order("tanggal", { ascending: false })
        .limit(bulan ? 200 : 40);
      if (a.klien) qLap = qLap.eq("status", "diterima");
      else qLap = qLap.neq("status", "dikembalikan");
      if (bulan) {
        const [y, m] = bulan.split("-").map(Number);
        qLap = qLap.gte("tanggal", `${bulan}-01`).lt("tanggal", new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10));
      } else if (minggu && mingguAkhir) {
        qLap = qLap.gte("tanggal", minggu).lt("tanggal", mingguAkhir);
      }
      const [prog, { data: lap }, { data: itp }, { data: uji }, { data: bast }, { data: temuan }, { data: insiden }, { data: emp }] = await Promise.all([
        progresProyek(ctx.admin, ss),
        qLap,
        ctx.admin.from("itp_items").select("butir, titik, status, saksi_jadwal").eq("project_id", id).order("saksi_jadwal"),
        (a.klien
          ? ctx.admin.from("test_records").select("kode_verif, judul, tanggal, lulus").eq("project_id", id).not("ditinjau_at", "is", null)
          : ctx.admin.from("test_records").select("kode_verif, judul, tanggal, lulus").eq("project_id", id)
        )
          .order("tanggal", { ascending: false })
          .limit(30),
        ctx.admin.from("bast_handovers").select("nomor, judul, termin_persen, nilai_termin, status, ditandatangani_at").eq("project_id", id).order("diajukan_at"),
        ctx.admin.from("quality_findings").select("status").eq("project_id", id),
        a.klien ? Promise.resolve({ data: [] as R[] }) : ctx.admin.from("incidents").select("jenis, cedera, status, created_at").in("site_id", siteIds),
        ctx.admin.from("employees").select("id, nama"),
      ]);
      const nama = new Map((emp ?? []).map((e) => [e.id as string, e.nama as string]));
      const namaSite = new Map(ss.map((s) => [s.id, s.nama]));
      const progres = prog.proyek.get(id);
      const itpL = (itp ?? []).filter((t) => t.status === "lulus").length;
      const temuanBuka = (temuan ?? []).filter((t) => t.status !== "selesai").length;

      const blok: Blok[] = [
        {
          tipe: "ringkasan",
          item: [
            { label: "Progres fisik", nilai: progres === undefined ? "Belum ada" : `${progres}%` },
            { label: "Status", nilai: LABEL_STATUS_PROYEK[p.status as string] ?? String(p.status) },
            { label: "ITP lulus", nilai: `${itpL} / ${(itp ?? []).length}` },
            { label: "Laporan uji", nilai: String((uji ?? []).length) },
          ],
        },
        {
          tipe: "kv",
          baris: [
            ["Kode proyek", p.kode as string],
            ["Klien", (p.klien as string) ?? "-"],
            ...(lihatUang && p.nilai_kontrak ? ([["Nilai kontrak", rupiahDokumen(n(p.nilai_kontrak))]] as [string, string][]) : []),
            ["Jadwal", [p.mulai ? `Mulai ${tanggalSurat(p.mulai as string)}` : null, p.selesai ? `target selesai ${tanggalSurat(p.selesai as string)}` : null].filter(Boolean).join(", ") || "-"],
            ["Periode laporan", bulan ? namaBulan(bulan) : (periode ?? "Ringkasan terkini")],
          ],
        },
        { tipe: "judul", teks: "Progres per site" },
        {
          tipe: "tabel",
          kolom: [
            { judul: "Site", lebar: 70 },
            { judul: "Progres", lebar: 30, kanan: true },
          ],
          baris: ss.map((s) => [s.nama, prog.site.has(s.id) ? `${prog.site.get(s.id)}%` : "Belum melapor"]),
          kosong: "Belum ada site.",
        },
        { tipe: "judul", teks: bulan ? `Laporan harian ${namaBulan(bulan)}` : periode ? `Laporan harian ${periode}` : "Laporan harian terbaru" },
        {
          tipe: "tabel",
          kolom: [
            { judul: "Tanggal", lebar: 14 },
            { judul: "Site", lebar: 18 },
            { judul: "Uraian pekerjaan", lebar: 46 },
            { judul: "Pelapor", lebar: 13 },
            { judul: "Progres", lebar: 9, kanan: true },
          ],
          baris: (lap ?? []).map((r) => [tanggalSurat(r.tanggal as string), namaSite.get(r.site_id as string) ?? "-", r.uraian as string, nama.get(r.employee_id as string) ?? "-", `${r.progres_persen}%`]),
          kosong: "Belum ada laporan harian pada periode ini.",
        },
        { tipe: "judul", teks: "Rencana inspeksi dan uji (ITP)" },
        {
          tipe: "tabel",
          kolom: [
            { judul: "Butir", lebar: 52 },
            { judul: "Titik", lebar: 12, tengah: true },
            { judul: "Jadwal saksi", lebar: 20 },
            { judul: "Status", lebar: 16 },
          ],
          baris: (itp ?? []).map((t) => [t.butir as string, t.titik === "H" ? "Hold" : "Witness", t.saksi_jadwal ? tanggalSurat(tglWib(t.saksi_jadwal)) : "-", L_ITP[t.status as string] ?? String(t.status)]),
          kosong: "Belum ada butir ITP.",
        },
        { tipe: "judul", teks: "Laporan uji terbit" },
        {
          tipe: "tabel",
          kolom: [
            { judul: "Tanggal", lebar: 16 },
            { judul: "Laporan", lebar: 52 },
            { judul: "Kode verifikasi", lebar: 18 },
            { judul: "Hasil", lebar: 14, tengah: true },
          ],
          baris: (uji ?? []).map((t) => [tanggalSurat(tglIso(t.tanggal)), t.judul as string, t.kode_verif as string, t.lulus ? "Lulus" : "Tidak lulus"]),
          kosong: "Belum ada laporan uji.",
        },
        { tipe: "judul", teks: "Serah terima (BAST)" },
        {
          tipe: "tabel",
          kolom: [
            { judul: "Nomor", lebar: 20 },
            { judul: "Pekerjaan", lebar: 40 },
            { judul: "Termin", lebar: 10, kanan: true },
            ...(lihatUang || a.klien ? [{ judul: "Nilai", lebar: 18, kanan: true }] : []),
            { judul: "Status", lebar: 18 },
          ],
          baris: (bast ?? []).map((b) => [
            b.nomor as string,
            b.judul as string,
            `${b.termin_persen}%`,
            ...(lihatUang || a.klien ? [rupiahDokumen(n(b.nilai_termin))] : []),
            b.status === "ditandatangani" ? `Ditandatangani ${b.ditandatangani_at ? tanggalSurat(tglWib(b.ditandatangani_at)) : ""}` : "Menunggu tanda tangan",
          ]),
          kosong: "Belum ada BAST.",
        },
      ];
      if (!a.klien) {
        const ins = insiden ?? [];
        blok.push(
          { tipe: "judul", teks: "K3 dan mutu" },
          {
            tipe: "kv",
            baris: [
              ["Insiden tercatat", `${ins.length} (${ins.filter((x) => x.cedera).length} dengan cedera, ${ins.filter((x) => x.status !== "ditutup").length} belum ditutup)`],
              ["Temuan mutu terbuka", String(temuanBuka)],
            ],
          },
        );
      }
      return {
        berkas: `Laporan-${minggu ? "mingguan" : "proyek"}-${p.kode}${bulan ? `-${bulan}` : minggu ? `-${minggu}` : ""}`,
        dok: {
          profil: a.profil,
          judul: "Laporan Kemajuan Proyek",
          nomor: `${p.kode}${bulan ? `/${bulan}` : ""}`,
          subjudul: `${p.nama} · dicetak ${jamWib(new Date().toISOString())}`,
          blok,
          catatanAkhir: "Progres fisik dihitung dari laporan harian terakhir yang sudah diterima per site, dirata-rata untuk site yang sudah melapor.",
        },
      };
    },
  },

  // -----------------------------------------------------------------
  plts: {
    peran: ["pm", "direktur"],
    klien: true,
    async muat(ctx, id, q, a) {
      const { data: p } = await ctx.admin.from("projects").select("kode, nama, klien").eq("id", id).maybeSingle();
      if (!p) throw new GalatApi(404, "Proyek tidak ditemukan.", "tidak_ada");
      wajibProyek(ctx, id, DOKUMEN.plts);
      const bulan = q.get("bulan");
      if (bulan && !/^\d{4}-\d{2}$/.test(bulan)) throw new GalatApi(400, "Bulan tidak valid.", "data_tidak_valid");
      let qp = ctx.admin.from("plts_monthly_reports").select("bulan, produksi_kwh, target_kwh, tarif_kwh, penghematan_rp, co2_ton").eq("project_id", id);
      if (bulan) qp = qp.lte("bulan", `${bulan}-01`);
      const { data } = await qp.order("bulan", { ascending: false }).limit(12);
      const r = (data ?? []).slice().reverse();
      if (!r.length) throw new GalatApi(404, "Belum ada laporan produksi untuk proyek ini.", "tidak_ada");
      const akhir = r[r.length - 1];
      const tot = r.reduce((s, x) => ({ kwh: s.kwh + n(x.produksi_kwh), tgt: s.tgt + n(x.target_kwh), rp: s.rp + n(x.penghematan_rp), co2: s.co2 + n(x.co2_ton) }), { kwh: 0, tgt: 0, rp: 0, co2: 0 });
      return {
        berkas: `Laporan-PLTS-${p.kode}-${String(akhir.bulan).slice(0, 7)}`,
        dok: {
          profil: a.profil,
          judul: "Laporan Produksi PLTS",
          nomor: `${p.kode}/${String(akhir.bulan).slice(0, 7)}`,
          subjudul: `${p.nama} · ${p.klien ?? ""}`,
          blok: [
            {
              tipe: "ringkasan",
              item: [
                { label: `Produksi ${namaBulan(String(akhir.bulan))}`, nilai: `${angka(n(akhir.produksi_kwh))} kWh` },
                { label: "Capaian target", nilai: `${angka((n(akhir.produksi_kwh) / n(akhir.target_kwh)) * 100, 1)}%` },
                { label: "Penghematan", nilai: rupiahDokumen(n(akhir.penghematan_rp)).replace(",00", "") },
                { label: "Emisi CO2 dihindari", nilai: `${angka(n(akhir.co2_ton), 2)} ton` },
              ],
            },
            { tipe: "judul", teks: `Riwayat ${r.length} bulan` },
            {
              tipe: "tabel",
              kolom: [
                { judul: "Bulan", lebar: 20 },
                { judul: "Produksi (kWh)", lebar: 16, kanan: true },
                { judul: "Target (kWh)", lebar: 16, kanan: true },
                { judul: "Capaian", lebar: 12, kanan: true },
                { judul: "Penghematan (Rp)", lebar: 22, kanan: true },
                { judul: "CO2 (ton)", lebar: 14, kanan: true },
              ],
              baris: r.map((x) => [
                namaBulan(String(x.bulan)),
                angka(n(x.produksi_kwh)),
                angka(n(x.target_kwh)),
                `${angka((n(x.produksi_kwh) / n(x.target_kwh)) * 100, 1)}%`,
                angka(n(x.penghematan_rp)),
                angka(n(x.co2_ton), 2),
              ]),
              total: [
                { label: "Total produksi", nilai: `${angka(tot.kwh)} kWh` },
                { label: "Capaian rata-rata", nilai: `${angka((tot.kwh / tot.tgt) * 100, 1)}%` },
                { label: "Total penghematan", nilai: rupiahDokumen(tot.rp), tebal: true },
              ],
            },
            {
              tipe: "paragraf",
              kecil: true,
              abu: true,
              teks: `Penghematan dihitung dari produksi dikali tarif listrik per kWh (terakhir Rp${angka(n(akhir.tarif_kwh))}/kWh). Emisi CO2 dihindari memakai faktor 0,85 kg CO2/kWh jaringan.`,
            },
          ],
        },
      };
    },
  },
};

export async function muatProfil(ctx: Konteks): Promise<{ profil: Profil; ttd: Uint8Array | null }> {
  const { data: profil } = await ctx.admin.from("profil_perusahaan").select("*").maybeSingle();
  if (!profil) throw new GalatApi(500, "Profil perusahaan belum diisi.", "data_tidak_lengkap");
  const ttd = profil.ttd_url ? await unduhBerkas(ctx.admin, profil.ttd_url as string).catch(() => null) : null;
  return { profil: profil as unknown as Profil, ttd };
}

export function aksesKlien(ctx: Konteks) {
  return ctx.pegawai.jenis === "klien" && !punyaPeranGlobal(ctx, ["direktur"]);
}
