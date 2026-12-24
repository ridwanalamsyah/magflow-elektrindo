import { cariData, JENIS_CARI, lihatIsian, siapkanUsulan, type Usulan } from "@/lib/server/asisten-aksi";
import { GalatApi, type Konteks } from "@/lib/server/konteks";

/**
 * Putaran kerja Asisten AI: model membaca data dan menyiapkan tindakan lewat alat, server yang menjalankan alatnya.
 * Tidak ada alat yang menyimpan data. Lihat asisten-aksi.ts.
 */

type Bagian = {
  text?: string;
  thought?: boolean;
  functionCall?: { id?: string; name?: string; args?: Record<string, unknown> };
  functionResponse?: { id?: string; name: string; response: Record<string, unknown> };
  /** Dikembalikan apa adanya; model menolak panggilan alat yang tanda tangannya hilang. */
  thoughtSignature?: string;
};
export type Isi = { role: "user" | "model"; parts: Bagian[] };
interface JawabanGemini {
  candidates?: { content?: { role?: string; parts?: Bagian[] }; finishReason?: string }[];
  promptFeedback?: { blockReason?: string };
  error?: { status?: string; message?: string };
}
export interface HasilAgen {
  jawaban: string;
  tindakan: Usulan[];
  tautan: { href: string; label: string }[];
}

const teks = (description: string) => ({ type: "string", description });
const ALAT = [
  {
    name: "cari_data",
    description: `Mencari data panel yang boleh dilihat pengguna, termasuk id-nya. Jenis: ${JENIS_CARI.join(", ")}. "klien" berisi pesanan lama dan invoice yang belum dibayar.`,
    parametersJsonSchema: {
      type: "object",
      properties: { jenis: { type: "string", enum: JENIS_CARI }, kata: teks("Kata kunci, kosongkan untuk melihat yang terbaru"), status: teks("Saring status persis, misalnya menunggu"), projectId: teks("Saring satu proyek") },
      required: ["jenis"],
    },
  },
  {
    name: "lihat_isian",
    description: "Melihat isian, pilihan, dan nilai saat ini sebelum kelola_buat, kelola_ubah, atau kelola_hapus.",
    parametersJsonSchema: { type: "object", properties: { jenis: teks("Jenis kelola"), id: teks("Id data yang diubah atau dihapus; kosongkan untuk data baru") }, required: ["jenis"] },
  },
  {
    name: "usulkan_tindakan",
    description: "Menyiapkan satu tindakan untuk disetujui pengguna. Belum menyimpan apa pun.",
    parametersJsonSchema: { type: "object", properties: { aksi: teks("Nama tindakan dari daftar"), data_json: teks('Isian tindakan sebagai teks JSON, contoh {"nama":"Budi"}') }, required: ["aksi", "data_json"] },
  },
  {
    name: "buka_halaman",
    description: "Menampilkan tombol menuju halaman panel yang relevan.",
    parametersJsonSchema: { type: "object", properties: { href: teks("Alamat halaman, diawali /kantor"), label: teks("Tulisan tombol, singkat") }, required: ["href", "label"] },
  },
];

const PUTARAN = 8;
const BATAS_WAKTU = 80_000;
const MAKS_TINDAKAN = 8;

async function pakaiAlat(ctx: Konteks, nama: string, args: Record<string, unknown>, hasil: HasilAgen): Promise<Record<string, unknown>> {
  try {
    switch (nama) {
      case "cari_data":
        return await cariData(ctx, args);
      case "lihat_isian":
        return await lihatIsian(ctx, String(args.jenis ?? ""), args.id ? String(args.id) : null);
      case "usulkan_tindakan": {
        if (hasil.tindakan.length >= MAKS_TINDAKAN) return { galat: `Maksimal ${MAKS_TINDAKAN} tindakan sekaligus. Lanjutkan setelah pengguna menjalankannya.` };
        let data: unknown;
        try {
          data = typeof args.data_json === "string" ? JSON.parse(args.data_json || "{}") : args.data_json;
        } catch {
          return { galat: "data_json bukan JSON yang benar." };
        }
        if (!data || typeof data !== "object" || Array.isArray(data)) return { galat: "data_json harus berupa objek." };
        const u = await siapkanUsulan(ctx, String(args.aksi ?? ""), data as Record<string, unknown>);
        const sama = (x: Usulan) => x.aksi === u.aksi && JSON.stringify(x.payload) === JSON.stringify(u.payload);
        if (hasil.tindakan.some(sama)) return { status: "Tindakan yang sama sudah disiapkan." };
        // Dua draf invoice sekaligus tidak boleh memakai nomor yang sama.
        if (u.aksi === "tagihan_langsung" && hasil.tindakan.some((x) => x.aksi === u.aksi)) return { galat: "Siapkan satu invoice dulu, lanjutkan setelah tersimpan." };
        hasil.tindakan.push(u);
        return { status: "Menunggu pengguna menekan Jalankan. Belum tersimpan.", rincian: u.rincian };
      }
      case "buka_halaman": {
        const href = String(args.href ?? "");
        if (!/^\/kantor(\/[a-z0-9-]+)*(\?[a-z0-9=&_-]*)?$/.test(href)) return { galat: "Alamat halaman tidak dikenal." };
        if (hasil.tautan.length < 3 && !hasil.tautan.some((t) => t.href === href)) hasil.tautan.push({ href, label: String(args.label || "Buka halaman").slice(0, 40) });
        return { status: "Tombol ditampilkan." };
      }
      default:
        return { galat: "Alat tidak dikenal." };
    }
  } catch (e) {
    if (e instanceof GalatApi) return { galat: e.message };
    throw e;
  }
}

async function panggil(alamat: string, kunci: string, model: string, badan: object, sisa: number): Promise<JawabanGemini> {
  let res: Response;
  try {
    res = await fetch(`${alamat}/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": kunci },
      body: JSON.stringify(badan),
      signal: AbortSignal.timeout(Math.max(5_000, Math.min(45_000, sisa))),
    });
  } catch {
    throw new GalatApi(504, "Asisten AI tidak merespons. Coba lagi sebentar lagi.", "ai_waktu_habis");
  }
  const isi = (await res.json().catch(() => null)) as JawabanGemini | null;
  if (res.ok && isi) return isi;
  if (res.status === 429) throw new GalatApi(429, "Kuota Asisten AI sedang habis. Coba lagi beberapa menit lagi.", "ai_sibuk");
  if (res.status === 403 || res.status === 401 || /api[_ ]key|permission/i.test(`${isi?.error?.status ?? ""} ${isi?.error?.message ?? ""}`))
    throw new GalatApi(503, "Kunci Asisten AI tidak valid. Hubungi direktur.", "ai_kunci");
  if (res.status === 404) throw new GalatApi(503, "Model Asisten AI tidak ditemukan. Periksa GEMINI_MODEL.", "ai_model");
  console.error("asisten", res.status, isi?.error?.status, isi?.error?.message?.slice(0, 200));
  throw new GalatApi(502, "Asisten AI sedang bermasalah. Coba lagi sebentar lagi.", "ai_galat");
}

export async function jalankanAgen(ctx: Konteks, opsi: { alamat: string; kunci: string; model: string; instruksi: string; isi: Isi[] }): Promise<HasilAgen> {
  const hasil: HasilAgen = { jawaban: "", tindakan: [], tautan: [] };
  const isi = [...opsi.isi];
  const mulai = Date.now();
  for (let i = 0; i < PUTARAN; i++) {
    const sisa = BATAS_WAKTU - (Date.now() - mulai);
    if (sisa < 5_000) break;
    const terakhir = i === PUTARAN - 1;
    const j = await panggil(
      opsi.alamat,
      opsi.kunci,
      opsi.model,
      {
        systemInstruction: { parts: [{ text: opsi.instruksi }] },
        contents: isi,
        tools: [{ functionDeclarations: ALAT }],
        toolConfig: { functionCallingConfig: { mode: terakhir ? "NONE" : "AUTO" } },
        generationConfig: { maxOutputTokens: 4096, ...(/^gemini-[3-9]/.test(opsi.model) ? { thinkingConfig: { thinkingLevel: "LOW" } } : {}) },
      },
      sisa,
    );
    const kandidat = j.candidates?.[0];
    if (j.promptFeedback?.blockReason || kandidat?.finishReason === "SAFETY" || kandidat?.finishReason === "PROHIBITED_CONTENT") {
      hasil.jawaban = "Maaf, permintaan ini tidak bisa saya bantu. Coba ubah kalimatnya.";
      return hasil;
    }
    const bagian = kandidat?.content?.parts ?? [];
    const tulisan = bagian.filter((b) => b.text && !b.thought).map((b) => b.text).join("").trim();
    const panggilan = bagian.filter((b) => b.functionCall?.name);
    if (tulisan) hasil.jawaban = tulisan;
    if (!panggilan.length) break;
    isi.push({ role: "model", parts: bagian });
    const balasan: Bagian[] = [];
    for (const b of panggilan) {
      const f = b.functionCall!;
      balasan.push({ functionResponse: { ...(f.id ? { id: f.id } : {}), name: f.name!, response: await pakaiAlat(ctx, f.name!, f.args ?? {}, hasil) } });
    }
    isi.push({ role: "user", parts: balasan });
  }
  hasil.jawaban ||= hasil.tindakan.length ? "Sudah saya siapkan. Periksa dulu, lalu tekan Jalankan." : hasil.tautan.length ? "Silakan buka halaman ini." : "Maaf, saya belum menemukan jawabannya. Coba tulis lebih rinci.";
  return hasil;
}
