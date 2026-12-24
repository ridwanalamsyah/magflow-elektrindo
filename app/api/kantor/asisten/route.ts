import { NextResponse } from "next/server";
import { z } from "zod";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { bacaKonteks, GalatApi, tangani, wajibInternal } from "@/lib/server/konteks";
import { cekBatasLajuPersisten } from "@/lib/server/batas-laju";
import { jalankanAgen } from "@/lib/server/asisten-agen";
import { daftarTindakan } from "@/lib/server/asisten-aksi";
import { INSTRUKSI_ASISTEN, muatKonteksAsisten } from "@/lib/server/asisten";

export const dynamic = "force-dynamic";

const PESAN = z.object({
  pesan: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().trim().min(1).max(6000) }))
    .min(1)
    .max(30)
    .refine((p) => p[0].role === "user" && p[p.length - 1].role === "user", "Percakapan harus diawali dan diakhiri pesan Anda."),
});

/** Bisa diganti lewat variabel GEMINI_MODEL tanpa mengubah kode. */
const MODEL_BAWAAN = "gemini-3.8-flash";

/**
 * POST /api/kantor/asisten — tanya jawab dan perintah ke Asisten AI (Google Gemini) memakai data yang boleh
 * dilihat pengguna. Tindakan hanya disiapkan; penyimpanannya menunggu pengguna menekan Jalankan. Riwayat dikirim ulang oleh klien; server tidak menyimpan percakapan.
 */
export const POST = tangani(async (req: Request) => {
  const ctx = await bacaKonteks(req);
  wajibInternal(ctx);
  const p = PESAN.safeParse(await req.json().catch(() => null));
  if (!p.success) throw new GalatApi(422, p.error.issues[0]?.message ?? "Pesan tidak valid.", "data_tidak_valid");

  const { env } = await getCloudflareContext({ async: true });
  const vars = env as unknown as Record<string, string | undefined>;
  const kunci = vars.GEMINI_API_KEY ?? process.env.GEMINI_API_KEY;
  if (!kunci) throw new GalatApi(503, "Asisten AI belum diaktifkan. Direktur perlu menambahkan kunci GEMINI_API_KEY di pengaturan server.", "ai_belum_aktif");
  const rawModel = vars.GEMINI_MODEL ?? process.env.GEMINI_MODEL ?? "";
  const model = /^[\w.-]+$/.test(rawModel) ? rawModel : MODEL_BAWAAN;

  if (!(await cekBatasLajuPersisten(`asisten:${ctx.pegawai.id}`, 60)))
    throw new GalatApi(429, "Terlalu banyak pertanyaan dalam 10 menit. Coba lagi sebentar lagi.", "batas_laju");

  // Batas harian: biaya AI tidak bisa membengkak walau satu akun disalahgunakan.
  if (!(await cekBatasLajuPersisten(`asisten-hari:${ctx.pegawai.id}`, 300, 24 * 60 * 60_000)))
    throw new GalatApi(429, "Batas pertanyaan hari ini sudah tercapai. Coba lagi besok.", "batas_laju");

  const data = await muatKonteksAsisten(ctx);
  const hasil = await jalankanAgen(ctx, {
    // Alamat lain hanya bila perusahaan memakai gerbang AI sendiri.
    alamat: (vars.GEMINI_BASE_URL ?? "https://generativelanguage.googleapis.com").replace(/\/+$/, ""),
    kunci,
    model,
    instruksi: `${INSTRUKSI_ASISTEN}\n\n# Tindakan yang bisa diusulkan (tanda ? = tidak wajib)\n${daftarTindakan(ctx)}\n\n# Ringkasan data perusahaan saat ini\n${data}`,
    isi: p.data.pesan.map((m) => ({ role: m.role === "assistant" ? ("model" as const) : ("user" as const), parts: [{ text: m.content }] })),
  });
  return NextResponse.json({ ok: true, ...hasil });
});
