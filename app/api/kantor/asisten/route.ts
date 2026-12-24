import { NextResponse } from "next/server";
import { z } from "zod";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { bacaKonteks, GalatApi, PERAN_KANTOR, tangani, wajibInternal, wajibPeran } from "@/lib/server/konteks";
import { cekBatasLajuPersisten } from "@/lib/server/batas-laju";
import { jalankanAgen, type Kirim } from "@/lib/server/asisten-agen";
import { catatGalatServer } from "@/lib/server/galat";
import { punyaGlobal } from "@/lib/server/kantor";
import { muatKlienTersimpan } from "@/lib/server/klien-tersimpan";
import { daftarTindakan } from "@/lib/server/asisten-aksi";
import { INSTRUKSI_ASISTEN, muatKonteksAsisten } from "@/lib/server/asisten";

export const dynamic = "force-dynamic";

/** Tanda awal berkas, supaya isi yang menyamar sebagai gambar ditolak. */
const TANDA: Record<string, RegExp> = { "image/jpeg": /^\/9j\//, "image/png": /^iVBORw0KGgo/, "image/webp": /^UklGR/, "application/pdf": /^JVBERi/ };
const LAMPIRAN = z
  .object({ mime: z.enum(["image/jpeg", "image/png", "image/webp", "application/pdf"]), data: z.string().max(5_600_000, "Lampiran terlalu besar. Paling besar 4 MB.").regex(/^[A-Za-z0-9+/]+={0,2}$/, "Lampiran tidak terbaca.") })
  .refine((l) => TANDA[l.mime].test(l.data), "Lampiran harus berupa foto JPG, PNG, atau PDF.");

const PESAN = z.object({
  pesan: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().trim().min(1).max(6000), lampiran: z.array(LAMPIRAN).max(4, "Paling banyak 4 lampiran sekali kirim.").optional() }))
    .min(1)
    .max(30)
    .refine((p) => p[0].role === "user" && p[p.length - 1].role === "user", "Percakapan harus diawali dan diakhiri pesan Anda.")
    .refine((p) => p.reduce((n, x) => n + (x.lampiran?.length ?? 0), 0) <= 8, "Lampiran terlalu banyak. Mulai percakapan baru."),
});

/** Bisa diganti lewat variabel GEMINI_MODEL tanpa mengubah kode. */
const KUNCI_JALUR = "sistem/jalur-ai";
const MODEL_BAWAAN = "gemini-helium";

/** Google menolak permintaan dari sebagian lokasi server Cloudflare di Asia. Bila itu terjadi, permintaan dilewatkan wilayah lain. */
function jalurGoogle(ns: CloudflareEnv["SQLITE_DO"]): Kirim[] {
  const lewat = (locationHint: "wnam" | "enam"): Kirim => async (url, init) => {
    const stub = ns!.get(ns!.idFromName(`magflow-penerus-ai-${locationHint}`), { locationHint });
    return (await stub.fetch("http://penerus/", { method: "POST", headers: { ...init.headers, "x-tujuan-ai": url }, body: init.body, signal: init.signal } as never)) as unknown as Response;
  };
  return [(url, init) => fetch(url, { method: "POST", ...init }), ...(ns ? [lewat("wnam"), lewat("enam")] : [])];
}

/**
 * POST /api/kantor/asisten — tanya jawab dan perintah ke Asisten AI (Google Gemini) memakai data yang boleh
 * dilihat pengguna. Tindakan hanya disiapkan; penyimpanannya menunggu pengguna menekan Jalankan. Riwayat dikirim ulang oleh klien; server tidak menyimpan percakapan.
 */
export const POST = tangani(async (req: Request) => {
  const ctx = await bacaKonteks(req);
  wajibInternal(ctx);
  // Sama dengan syarat membuka Panel Kantor: pekerja lapangan tanpa peran kantor tidak memakai asisten.
  wajibPeran(ctx, PERAN_KANTOR);
  const p = PESAN.safeParse(await req.json().catch(() => null));
  if (!p.success) throw new GalatApi(422, p.error.issues[0]?.message ?? "Pesan tidak valid.", "data_tidak_valid");

  const { env } = await getCloudflareContext({ async: true });
  const vars = env as unknown as Record<string, string | undefined>;
  // Kunci sering tertempel bersama spasi, baris baru, atau tanda kutip.
  const kunci = (vars.GEMINI_API_KEY ?? process.env.GEMINI_API_KEY ?? "").replace(/[\s"']/g, "");
  if (!kunci) throw new GalatApi(503, "Asisten AI belum punya kunci. Di Cloudflare buka Workers, magflow, Settings, Variables and Secrets, lalu tambah Secret bernama GEMINI_API_KEY.", "ai_belum_aktif");
  const rawModel = vars.GEMINI_MODEL ?? process.env.GEMINI_MODEL ?? "";
  const model = /^[\w.-]+$/.test(rawModel) && !/flash/.test(rawModel) ? rawModel : MODEL_BAWAAN;

  const kv = (env as CloudflareEnv).MEDIA_KV;
  const [menit, hari, data, jalurAwal, klien] = await Promise.all([
    cekBatasLajuPersisten(`asisten:${ctx.pegawai.id}`, 60),
    // Batas harian: biaya AI tidak bisa membengkak walau satu akun disalahgunakan.
    cekBatasLajuPersisten(`asisten-hari:${ctx.pegawai.id}`, 300, 24 * 60 * 60_000),
    muatKonteksAsisten(ctx),
    kv?.get(KUNCI_JALUR).catch(() => null),
    punyaGlobal(ctx, ["finance", "direktur"]) ? muatKlienTersimpan(ctx) : [],
  ]);
  if (!menit)
    throw new GalatApi(429, "Terlalu banyak pertanyaan dalam 10 menit. Coba lagi sebentar lagi.", "batas_laju");
  if (!hari)
    throw new GalatApi(429, "Batas pertanyaan hari ini sudah tercapai. Coba lagi besok.", "batas_laju");

  const dikenal = klien.filter((k) => k.alamat).slice(0, 40).map((k) => k.nama);
  const jalankan = (kabar?: (k: object) => void) => jalankanAgen(ctx, {
    kabar,
    jalurAwal: Number(jalurAwal) || 0,
    simpanJalur: (j) => void kv?.put(KUNCI_JALUR, String(j), { expirationTtl: 12 * 3600 }).catch(() => undefined),
    // Alamat lain hanya bila perusahaan memakai gerbang AI sendiri.
    alamat: (vars.GEMINI_BASE_URL ?? "https://generativelanguage.googleapis.com").replace(/\/+$/, ""),
    kunci,
    model,
    cadangan: [MODEL_BAWAAN, "gemini-4-hydrogen", "gemini-3.5-flash-lite"],
    jalur: jalurGoogle((env as CloudflareEnv).SQLITE_DO),
    instruksi: `${INSTRUKSI_ASISTEN}\n\n# Tindakan yang bisa diusulkan (tanda ? = tidak wajib)\n${daftarTindakan(ctx)}\n\n# Ringkasan data perusahaan saat ini\n${data}${dikenal.length ? `\n## Klien yang data penagihannya lengkap (invoice_buat bisa langsung dipakai)\n${dikenal.map((n) => `- ${n}`).join("\n")}` : ""}`,
    isi: p.data.pesan.map((m) => ({ role: m.role === "assistant" ? ("model" as const) : ("user" as const), parts: [...(m.lampiran ?? []).map((l) => ({ inlineData: { mimeType: l.mime, data: l.data } })), { text: m.content }] })),
  });
  if (!req.headers.get("accept")?.includes("x-ndjson")) return NextResponse.json({ ok: true, ...(await jalankan()) });

  // Panel membaca jawaban sambil ditulis: satu baris JSON per kabar, ditutup hasil lengkap atau galatnya.
  const urai = new TextEncoder();
  const aliran = new ReadableStream<Uint8Array>({
    async start(c) {
      const tulis = (o: object) => {
        try {
          c.enqueue(urai.encode(`${JSON.stringify(o)}\n`));
        } catch {
          // Pengguna menutup halaman.
        }
      };
      try {
        tulis({ ok: true, ...(await jalankan(tulis)) });
      } catch (e) {
        if (!(e instanceof GalatApi)) await catatGalatServer(e, "/api/kantor/asisten");
        tulis({ ok: false, galat: e instanceof GalatApi ? e.message : "Terjadi gangguan di server. Coba lagi sebentar." });
      }
      try {
        c.close();
      } catch {}
    },
  });
  return new Response(aliran, { headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "private, no-store, no-transform", "x-accel-buffering": "no" } });
});
