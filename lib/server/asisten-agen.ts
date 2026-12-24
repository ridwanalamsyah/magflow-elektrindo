import { cariData, JENIS_CARI, lihatIsian, siapkanUsulan, type Usulan } from "@/lib/server/asisten-aksi";
import { catatGalatServer } from "@/lib/server/galat";
import { GalatApi, type Konteks } from "@/lib/server/konteks";

/**
 * Putaran kerja Asisten AI: model membaca data dan menyiapkan tindakan lewat alat, server yang menjalankan alatnya.
 * Tidak ada alat yang menyimpan data. Lihat asisten-aksi.ts.
 */

type Bagian = {
  text?: string;
  inlineData?: { mimeType: string; data: string };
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
    parametersJsonSchema: { type: "object", properties: { aksi: teks("Nama tindakan dari daftar"), data_json: teks('Isian tindakan sebagai teks JSON, contoh {"nama":"Budi"}'), lanjut: { type: "boolean", description: "true hanya bila permintaan pengguna masih punya langkah lain yang menunggu hasil tindakan ini" } }, required: ["aksi", "data_json", "lanjut"] },
  },
  {
    name: "buka_halaman",
    description: "Menampilkan tombol menuju halaman panel yang relevan.",
    parametersJsonSchema: { type: "object", properties: { href: teks("Alamat halaman, diawali /kantor"), label: teks("Tulisan tombol, singkat") }, required: ["href", "label"] },
  },
];

/** Batas menunggu tanda pertama dari Google sebelum pindah ke model yang lebih cepat. */
const TUNGGU_AWAL = 8_000;
const TUNGGU_LAMPIRAN = 20_000;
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
        hasil.tindakan.push({ ...u, ...(typeof args.lanjut === "boolean" ? { lanjut: args.lanjut } : {}) });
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

/** Mengirim permintaan ke Google. Langsung, atau lewat wilayah lain. */
export type Kirim = (url: string, init: { headers: Record<string, string>; body: string; signal: AbortSignal }) => Promise<Response>;
interface Opsi {
  alamat: string;
  kunci: string;
  model: string;
  /** Dipakai bila model utama penuh atau sudah dihentikan Google. */
  cadangan: string[];
  /** Urutan jalur; jalur berikutnya dipakai bila Google menolak lokasi server. */
  jalur: Kirim[];
  /** Jalur yang berhasil terakhir kali, diingat antarpermintaan supaya yang ditolak tidak dicoba lagi. */
  jalurAwal?: number;
  simpanJalur?: (jalur: number) => void;
  /** Kabar selama bekerja: langkah yang sedang dikerjakan dan jawaban yang sedang ditulis. */
  kabar?: (k: { langkah: string } | { teks: string }) => void;
  instruksi: string;
  isi: Isi[];
}

/** Jalur yang terakhir berhasil, supaya permintaan berikutnya tidak mencoba yang ditolak lagi. */
let jalurBaik = -1;

const LANGKAH: Record<string, string> = { cari_data: "Mencari data", lihat_isian: "Memeriksa isian", usulkan_tindakan: "Menyiapkan tindakan", buka_halaman: "Menyiapkan tautan" };

/** Membaca jawaban yang mengalir sepotong demi sepotong dan menggabungkannya. */
async function bacaAliran(res: Response, tiba: () => void, teks: (t: string) => void): Promise<JawabanGemini> {
  const parts: Bagian[] = [];
  const kandidat: { content: { role: string; parts: Bagian[] }; finishReason?: string } = { content: { role: "model", parts } };
  const jadi: JawabanGemini = { candidates: [kandidat] };
  let tulisan = "";
  const olah = (baris: string) => {
    if (!baris.startsWith("data:")) return;
    const j = JSON.parse(baris.slice(5)) as JawabanGemini;
    if (j.error) throw new Error(`${j.error.status} ${j.error.message}`);
    tiba();
    if (j.promptFeedback) jadi.promptFeedback = j.promptFeedback;
    const k = j.candidates?.[0];
    if (k?.finishReason) kandidat.finishReason = k.finishReason;
    for (const b of k?.content?.parts ?? []) {
      parts.push(b);
      if (b.text && !b.thought) teks((tulisan += b.text));
    }
  };
  const baca = res.body!.getReader();
  const urai = new TextDecoder();
  let sisa = "";
  for (;;) {
    const { done, value } = await baca.read();
    sisa += done ? urai.decode() : urai.decode(value, { stream: true });
    const baris = sisa.split(/\r?\n/);
    sisa = done ? "" : baris.pop()!;
    baris.forEach(olah);
    if (done) return jadi;
  }
}

/** Sebab asli dari Google dicatat di tab Gangguan, supaya bisa ditelusuri tanpa membuka log server. */
async function panggil(opsi: Opsi, badan: (model: string) => object, tenggat: number, tunggu: number): Promise<JawabanGemini> {
  const sebab = { teks: "" };
  try {
    return await cobaPanggil(opsi, badan, tenggat, tunggu, sebab);
  } catch (e) {
    const kode = e instanceof GalatApi ? e.kode : "ai";
    await catatGalatServer(new Error(`Asisten AI ${kode}: ${sebab.teks.replaceAll(opsi.kunci, "***")}`), "asisten");
    throw e;
  }
}

async function cobaPanggil(opsi: Opsi, badan: (model: string) => object, tenggat: number, tunggu: number, catatan: { teks: string }): Promise<JawabanGemini> {
  const model = [...new Set([opsi.model, ...opsi.cadangan])];
  let m = 0;
  const ingat = jalurBaik >= 0 ? jalurBaik : (opsi.jalurAwal ?? 0);
  let jalur = opsi.jalur[ingat] ? ingat : 0;
  const ditolak = new Set<number>();
  let ulang = 0;
  let akhir = new GalatApi(504, "Asisten AI tidak merespons. Coba lagi sebentar lagi.", "ai_waktu_habis");
  while (tenggat - Date.now() > 4_000) {
    let res: Response;
    // Belum ada tanda sama sekali dalam batas ini berarti modelnya sedang antre.
    const henti = new AbortController();
    const awal = setTimeout(() => henti.abort(new Error("terlalu lama tanpa jawaban")), tunggu);
    try {
      res = await opsi.jalur[jalur](`${opsi.alamat}/v1beta/models/${model[m]}:streamGenerateContent?alt=sse`, {
        headers: { "content-type": "application/json", "x-goog-api-key": opsi.kunci },
        body: JSON.stringify(badan(model[m])),
        signal: AbortSignal.any([henti.signal, AbortSignal.timeout(Math.min(45_000, tenggat - Date.now()))]),
      });
      if (res.ok) {
        const isi = await bacaAliran(res, () => clearTimeout(awal), (t) => opsi.kabar?.({ teks: t }));
        if (jalur !== (opsi.jalurAwal ?? 0)) opsi.simpanJalur?.(jalur);
        jalurBaik = jalur;
        return isi;
      }
    } catch (e) {
      catatan.teks = `${model[m]} ${e instanceof Error ? e.message : String(e)}`.slice(0, 200);
      if (++m < model.length) continue;
      throw akhir;
    } finally {
      clearTimeout(awal);
    }
    const isi = (await res.json().catch(() => null)) as JawabanGemini | null;
    const sebab = `${isi?.error?.status ?? ""} ${isi?.error?.message ?? ""}`;
    catatan.teks = `${res.status} ${model[m]} ${sebab}`.slice(0, 200);
    if (/location is not supported/i.test(sebab)) {
      ditolak.add(jalur);
      const lain = opsi.jalur.findIndex((_, i) => !ditolak.has(i));
      if (lain >= 0) {
        jalur = lain;
        continue;
      }
      throw new GalatApi(503, "Google menolak lokasi server Asisten AI. Coba lagi beberapa menit lagi.", "ai_lokasi");
    }
    if (res.status === 401 || res.status === 403 || /api[_ ]key|permission/i.test(sebab))
      throw new GalatApi(503, "Kunci Asisten AI ditolak Google. Buat kunci baru di Google AI Studio, lalu ganti GEMINI_API_KEY di Cloudflare.", "ai_kunci");
    if (res.status === 429) akhir = new GalatApi(429, "Kuota Asisten AI di akun Google sudah habis. Coba lagi nanti, atau aktifkan penagihan di Google AI Studio.", "ai_kuota");
    else if (res.status === 404) akhir = new GalatApi(503, "Model Asisten AI tidak tersedia di Google.", "ai_model");
    else if (res.status >= 500) akhir = new GalatApi(503, "Layanan AI Google sedang penuh. Coba lagi beberapa menit lagi.", "ai_penuh");
    else akhir = new GalatApi(502, `Asisten AI ditolak Google (kode ${res.status}). Tim teknis perlu memeriksanya di menu Situs web, tab Gangguan.`, `ai_${res.status}`);
    // Penuh atau galat sesaat: coba sekali lagi, lalu pindah ke model cadangan.
    if (res.status >= 500 && ulang++ < 1) {
      await new Promise((r) => setTimeout(r, 800));
      continue;
    }
    if (++m >= model.length) throw akhir;
  }
  throw akhir;
}

export async function jalankanAgen(ctx: Konteks, opsi: Opsi): Promise<HasilAgen> {
  const hasil: HasilAgen = { jawaban: "", tindakan: [], tautan: [] };
  const isi = [...opsi.isi];
  const mulai = Date.now();
  const adaLampiran = isi.some((x) => x.parts.some((b) => b.inlineData));
  // Berpikir seringan mungkin supaya cepat; dinaikkan untuk membaca lampiran atau setelah tindakannya ditolak pemeriksaan.
  let teliti = adaLampiran;
  for (let i = 0; i < PUTARAN; i++) {
    const sisa = BATAS_WAKTU - (Date.now() - mulai);
    if (sisa < 5_000) break;
    const terakhir = i === PUTARAN - 1;
    const j = await panggil(
      opsi,
      (model) => ({
        systemInstruction: { parts: [{ text: opsi.instruksi }] },
        contents: isi,
        tools: [{ functionDeclarations: ALAT }],
        toolConfig: { functionCallingConfig: { mode: terakhir ? "NONE" : "AUTO" } },
        generationConfig: { maxOutputTokens: 8192, ...(/^gemini-[12]/.test(model) ? {} : { thinkingConfig: { thinkingLevel: model === "gemini-helium" && !teliti ? "MINIMAL" : "LOW" } }) },
      }),
      mulai + BATAS_WAKTU,
      adaLampiran ? TUNGGU_LAMPIRAN : TUNGGU_AWAL,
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
    let beres = true;
    for (const b of panggilan) {
      const f = b.functionCall!;
      opsi.kabar?.({ langkah: `${LANGKAH[f.name!] ?? "Bekerja"}${f.name === "cari_data" ? ` ${String(f.args?.jenis ?? "").replaceAll("_", " ").slice(0, 30)}` : ""}` });
      const response = await pakaiAlat(ctx, f.name!, f.args ?? {}, hasil);
      teliti ||= Boolean(response.galat);
      beres &&= !response.galat && (f.name === "usulkan_tindakan" || f.name === "buka_halaman");
      balasan.push({ functionResponse: { ...(f.id ? { id: f.id } : {}), name: f.name!, response } });
    }
    // Kartu dan tautan sudah siap; menunggu satu putaran lagi hanya untuk kalimat penutup membuang waktu.
    if (beres) break;
    isi.push({ role: "user", parts: balasan });
  }
  hasil.jawaban ||= hasil.tindakan.length ? "Sudah saya siapkan. Periksa dulu, lalu tekan Jalankan." : hasil.tautan.length ? "Silakan buka halaman ini." : "Maaf, saya belum menemukan jawabannya. Coba tulis lebih rinci.";
  return hasil;
}
