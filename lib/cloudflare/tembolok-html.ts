import type { ExecutionContext, KVNamespace } from "@cloudflare/workers-types";

/**
 * Salinan siap kirim halaman situs publik, supaya pengunjung tidak menunggu server menyusun halaman.
 * Pengunjung menerima salinan terakhir seketika; bila umurnya lebih dari satu menit, halaman disusun ulang
 * di belakang layar untuk pengunjung berikutnya. Panel, portal, API, dan siapa pun yang sedang masuk tidak pernah lewat sini.
 */

const SEGAR_MS = 60_000;
const SIMPAN_ULANG_MS = 12 * 3_600_000;
const UMUR_KV_DETIK = 86_400;
const AWALAN = "html/";
const HALAMAN = /^\/(?:$|(?:tentang|sektor|di-dalam-trafo|tc|kontak|kalkulator|privasi|tanya-jawab|perjalanan-listrik|karier|unduhan|aplikasi)$|(?:layanan|proyek|panduan)(?:\/[\w-]{1,80})?$)/;

interface Salinan { isi: string; kepala: [string, string][]; dibuat: number }
type Penyaji = (r: Request) => Promise<Response>;
interface Alat { kv: KVNamespace; versi: string; ctx: Pick<ExecutionContext, "waitUntil">; sajikan: Penyaji }

const memori = new Map<string, Salinan>();
const sedang = new Map<string, Promise<Response>>();
const tersimpan = new Map<string, { isi: string; pada: number }>();

/** Hanya kunjungan biasa tanpa sesi: bukan pratinjau, bukan pindah halaman di dalam aplikasi, tanpa parameter. */
export function bolehTembolok(r: Request, cookieSesi: string): boolean {
  if (r.method !== "GET") return false;
  const u = new URL(r.url);
  if (u.search || !HALAMAN.test(u.pathname)) return false;
  if (["rsc", "next-router-prefetch", "next-router-state-tree", "next-action", "range"].some((h) => r.headers.has(h))) return false;
  return !(r.headers.get("cookie") ?? "").split(";").some((c) => c.trim().startsWith(cookieSesi));
}

const layakDisimpan = (r: Response) => r.status === 200 && (r.headers.get("content-type") ?? "").startsWith("text/html") && !r.headers.has("set-cookie");

function keluar(s: Salinan, asal: string): Response {
  const h = new Headers(s.kepala);
  // Peramban tetap bertanya ke server tiap kunjungan, tetapi tombol kembali boleh memakai halaman yang sudah dibuka.
  h.set("cache-control", "public, max-age=0, must-revalidate");
  h.set("x-salinan", asal);
  return new Response(s.isi, { status: 200, headers: h });
}

async function susun(r: Request, jalur: string, a: Alat): Promise<Response> {
  const kunci = `${AWALAN}${a.versi}${jalur}`;
  const berjalan = sedang.get(kunci);
  if (berjalan) return (await berjalan).clone();
  const kerja = (async () => {
    // Permintaan bersih: tidak ada kepala pengunjung yang bisa ikut tersimpan di salinan bersama.
    const res = await a.sajikan(new Request(new URL(jalur, r.url), { headers: { accept: "text/html", "user-agent": r.headers.get("user-agent") ?? "" } }));
    if (!layakDisimpan(res)) return res;
    const s: Salinan = { isi: await res.text(), kepala: [...res.headers].filter(([k]) => !["content-length", "content-encoding", "transfer-encoding"].includes(k)), dibuat: Date.now() };
    memori.set(kunci, s);
    const lama = tersimpan.get(kunci);
    if (!lama || lama.isi !== s.isi || Date.now() - lama.pada > SIMPAN_ULANG_MS) {
      tersimpan.set(kunci, { isi: s.isi, pada: Date.now() });
      a.ctx.waitUntil(a.kv.put(kunci, JSON.stringify(s), { expirationTtl: UMUR_KV_DETIK }).catch(() => undefined));
    }
    return keluar(s, "baru");
  })();
  sedang.set(kunci, kerja);
  try {
    return (await kerja).clone();
  } finally {
    sedang.delete(kunci);
  }
}

export async function sajikanHalaman(r: Request, a: Alat): Promise<Response> {
  const jalur = new URL(r.url).pathname;
  const kunci = `${AWALAN}${a.versi}${jalur}`;
  let s = memori.get(kunci);
  if (!s) {
    const kv = (await a.kv.get(kunci, "json").catch(() => null)) as Salinan | null;
    if (kv) {
      s = kv;
      memori.set(kunci, kv);
      tersimpan.set(kunci, { isi: kv.isi, pada: kv.dibuat });
    }
  }
  if (!s || Date.now() - s.dibuat > UMUR_KV_DETIK * 1000) return susun(r, jalur, a);
  if (Date.now() - s.dibuat > SEGAR_MS) a.ctx.waitUntil(susun(r, jalur, a).then(() => undefined).catch(() => undefined));
  return keluar(s, "simpan");
}

/** Dipanggil setelah isi situs diubah dari panel. */
export async function buangSalinan(kv: KVNamespace): Promise<void> {
  memori.clear();
  tersimpan.clear();
  const { keys } = await kv.list({ prefix: AWALAN });
  await Promise.all(keys.map((k) => kv.delete(k.name)));
}
/** Untuk pengujian. */
export const kosongkanMemori = () => { memori.clear(); tersimpan.clear(); sedang.clear(); };
