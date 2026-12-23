import { NextResponse } from "next/server";
import { z } from "zod";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { bacaKonteks, GalatApi, tangani, wajibInternal } from "@/lib/server/konteks";
import { cekBatasLajuPersisten } from "@/lib/server/batas-laju";
import { INSTRUKSI_ASISTEN, muatKonteksAsisten } from "@/lib/server/asisten";

export const dynamic = "force-dynamic";

const PESAN = z.object({
  pesan: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().trim().min(1).max(6000) }))
    .min(1)
    .max(30)
    .refine((p) => p[0].role === "user" && p[p.length - 1].role === "user", "Percakapan harus diawali dan diakhiri pesan Anda."),
});

/** Model cepat tanpa beban thinking berlebih; bisa diganti lewat variabel GEMINI_MODEL. */
const MODEL_BAWAAN = "gemini-2.5-flash";

interface JawabanGemini {
  candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] }; finishReason?: string }[];
  promptFeedback?: { blockReason?: string };
  error?: { code?: number; status?: string; message?: string };
}

/**
 * POST /api/kantor/asisten — tanya jawab dengan Asisten AI (Google Gemini) memakai ringkasan data
 * yang boleh dilihat pengguna. Riwayat dikirim ulang oleh klien; server tidak menyimpan percakapan.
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

  if (!(await cekBatasLajuPersisten(`asisten:${ctx.pegawai.id}`, 30)))
    throw new GalatApi(429, "Terlalu banyak pertanyaan dalam 10 menit. Coba lagi sebentar lagi.", "batas_laju");

  // Batas harian: biaya AI tidak bisa membengkak walau satu akun disalahgunakan.
  if (!(await cekBatasLajuPersisten(`asisten-hari:${ctx.pegawai.id}`, 150, 24 * 60 * 60_000)))
    throw new GalatApi(429, "Batas pertanyaan hari ini sudah tercapai. Coba lagi besok.", "batas_laju");

  const data = await muatKonteksAsisten(ctx);

  let res: Response;
  try {
    res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": kunci },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: `${INSTRUKSI_ASISTEN}\n\n# Data perusahaan saat ini\n${data}` }] },
        contents: p.data.pesan.map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] })),
        generationConfig: {
          maxOutputTokens: 1536,
          temperature: 0.4,
          ...(model.startsWith("gemini-2.5") ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
        },
      }),
      signal: AbortSignal.timeout(60_000),
    });
  } catch {
    throw new GalatApi(504, "Asisten AI tidak merespons. Coba lagi sebentar lagi.", "ai_waktu_habis");
  }

  const isi = (await res.json().catch(() => null)) as JawabanGemini | null;
  if (!res.ok) {
    const status = isi?.error?.status ?? "";
    if (res.status === 429) throw new GalatApi(429, "Kuota Asisten AI sedang habis. Coba lagi beberapa menit lagi.", "ai_sibuk");
    if (res.status === 403 || /api[_ ]key|permission/i.test(`${status} ${isi?.error?.message ?? ""}`))
      throw new GalatApi(503, "Kunci Asisten AI tidak valid. Hubungi direktur.", "ai_kunci");
    if (res.status === 404) throw new GalatApi(503, "Model Asisten AI tidak ditemukan. Periksa GEMINI_MODEL.", "ai_model");
    throw new GalatApi(502, "Asisten AI sedang bermasalah. Coba lagi sebentar lagi.", "ai_galat");
  }

  const kandidat = isi?.candidates?.[0];
  if (isi?.promptFeedback?.blockReason || kandidat?.finishReason === "SAFETY" || kandidat?.finishReason === "PROHIBITED_CONTENT")
    return NextResponse.json({ ok: true, jawaban: "Maaf, permintaan ini tidak bisa saya bantu. Coba ubah pertanyaannya." });
  const jawaban = (kandidat?.content?.parts ?? [])
    .filter((b) => !b.thought && b.text)
    .map((b) => b.text)
    .join("")
    .trim();
  return NextResponse.json({ ok: true, jawaban: jawaban || "Maaf, belum ada jawaban. Coba tanyakan lagi." });
});
