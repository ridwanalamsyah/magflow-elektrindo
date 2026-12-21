import { NextResponse } from "next/server";
import { z } from "zod";
import Anthropic from "@anthropic-ai/sdk";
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

/**
 * POST /api/kantor/asisten — tanya jawab dengan Asisten AI (Claude) memakai ringkasan data yang
 * boleh dilihat pengguna. Riwayat dikirim ulang oleh klien; server tidak menyimpan isi percakapan.
 */
export const POST = tangani(async (req: Request) => {
  const ctx = await bacaKonteks(req);
  wajibInternal(ctx);
  const p = PESAN.safeParse(await req.json().catch(() => null));
  if (!p.success) throw new GalatApi(422, p.error.issues[0]?.message ?? "Pesan tidak valid.", "data_tidak_valid");

  const { env } = await getCloudflareContext({ async: true });
  const apiKey = (env as unknown as Record<string, string | undefined>).ANTHROPIC_API_KEY;
  if (!apiKey) throw new GalatApi(503, "Asisten AI belum diaktifkan. Direktur perlu menambahkan kunci ANTHROPIC_API_KEY di pengaturan server.", "ai_belum_aktif");

  if (!(await cekBatasLajuPersisten(`asisten:${ctx.pegawai.id}`, 30)))
    throw new GalatApi(429, "Terlalu banyak pertanyaan dalam 10 menit. Coba lagi sebentar lagi.", "batas_laju");

  const data = await muatKonteksAsisten(ctx);
  const client = new Anthropic({ apiKey });

  try {
    const res = await client.beta.messages.create({
      model: "claude-opus-5-5",
      max_tokens: 16000,
      output_config: { effort: "low" },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: [
        // Instruksi tetap di depan (bisa di-cache), data yang berubah di belakangnya.
        { type: "text", text: INSTRUKSI_ASISTEN, cache_control: { type: "ephemeral" } },
        { type: "text", text: `# Data perusahaan saat ini\n${data}` },
      ],
      messages: p.data.pesan,
    });

    if (res.stop_reason === "refusal") {
      return NextResponse.json({ ok: true, jawaban: "Maaf, permintaan ini tidak bisa saya bantu. Coba ubah pertanyaannya." });
    }
    const jawaban = res.content
      .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
      .map((b) => b.text)
      .join("")
      .trim();
    return NextResponse.json({ ok: true, jawaban: jawaban || "Maaf, belum ada jawaban. Coba tanyakan lagi." });
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) throw new GalatApi(503, "Kunci Asisten AI tidak valid. Hubungi direktur.", "ai_kunci");
    if (e instanceof Anthropic.RateLimitError) throw new GalatApi(429, "Asisten AI sedang sibuk. Coba lagi sebentar lagi.", "ai_sibuk");
    if (e instanceof Anthropic.APIError) throw new GalatApi(502, "Asisten AI sedang bermasalah. Coba lagi sebentar lagi.", "ai_galat");
    throw e;
  }
});
