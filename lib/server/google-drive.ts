import type { D1Database } from "@cloudflare/workers-types";

/**
 * Sambungan ke Google Drive milik perusahaan. Izinnya `drive.file`: aplikasi hanya melihat berkas yang dibuatnya
 * sendiri, bukan isi Drive lainnya. Token disimpan terenkripsi di `_magflow_meta`, tabel yang tidak ikut ke cadangan.
 */
export const IZIN_DRIVE = "https://www.googleapis.com/auth/drive.file";
const NAMA_META = "sambungan_drive";

export interface KonfigGoogle {
  id: string;
  rahasia: string;
  masuk: string;
  token: string;
  api: string;
}
export function konfigGoogle(env: Record<string, unknown>): KonfigGoogle | null {
  const b = (k: string) => (typeof env[k] === "string" ? (env[k] as string).trim() : "");
  const [id, rahasia, uji] = [b("GOOGLE_CLIENT_ID"), b("GOOGLE_CLIENT_SECRET"), b("DRIVE_ALAMAT_UJI")];
  if (!id || !rahasia) return null;
  // Hanya untuk pengujian di komputer sendiri; alamat lain diabaikan.
  if (/^http:\/\/127\.0\.0\.1:\d+$/.test(uji)) return { id, rahasia, masuk: `${uji}/masuk`, token: `${uji}/token`, api: uji };
  return { id, rahasia, masuk: "https://accounts.google.com/o/oauth2/v2/auth", token: "https://oauth2.googleapis.com/token", api: "https://www.googleapis.com" };
}

export interface Sambungan {
  email: string;
  tokenRahasia: string;
  akar: string;
  kelompok: string[];
  sejak: string;
  oleh: string;
  /** Terisi bila Google menolak: arsip berhenti sampai disambungkan ulang. */
  putus?: string;
  /** Kendala terakhir yang bisa pulih sendiri, misalnya Drive penuh. */
  kendala?: string;
}
export async function bacaSambungan(db: D1Database): Promise<Sambungan | null> {
  const r = await db.prepare("SELECT v FROM _magflow_meta WHERE k = ?").bind(NAMA_META).first<{ v: string }>();
  try {
    return r?.v ? (JSON.parse(r.v) as Sambungan) : null;
  } catch {
    return null;
  }
}
export const simpanSambungan = (db: D1Database, s: Sambungan) => db.prepare("INSERT OR REPLACE INTO _magflow_meta (k, v) VALUES (?, ?)").bind(NAMA_META, JSON.stringify(s)).run();
export const hapusSambungan = (db: D1Database) => db.prepare("DELETE FROM _magflow_meta WHERE k = ?").bind(NAMA_META).run();

const enc = new TextEncoder();
const kunciAes = async (rahasia: string) => crypto.subtle.importKey("raw", await crypto.subtle.digest("SHA-256", enc.encode(`drive:${rahasia}`)), "AES-GCM", false, ["encrypt", "decrypt"]);
const b64 = (b: Uint8Array) => btoa(String.fromCharCode(...b));
const dariB64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
export async function sandikan(teks: string, rahasia: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const isi = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await kunciAes(rahasia), enc.encode(teks)));
  return `${b64(iv)}.${b64(isi)}`;
}
export async function bukaSandi(teks: string, rahasia: string): Promise<string> {
  const [iv, isi] = teks.split(".").map(dariB64);
  return new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv }, await kunciAes(rahasia), isi));
}

/** Google menolak izinnya: hanya bisa diperbaiki dengan menyambungkan ulang. */
export class IzinDitolak extends Error {}
export class GalatDrive extends Error {
  status: number;
  constructor(status: number, pesan: string) {
    super(pesan);
    this.status = status;
  }
}

async function mintaToken(g: KonfigGoogle, isi: Record<string, string>) {
  const r = await fetch(g.token, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ client_id: g.id, client_secret: g.rahasia, ...isi }).toString(), signal: AbortSignal.timeout(15_000) });
  const d = (await r.json().catch(() => ({}))) as { access_token?: string; refresh_token?: string; expires_in?: number; scope?: string; error?: string };
  if (!r.ok || !d.access_token) {
    if (d.error === "invalid_grant") throw new IzinDitolak("Izin Google Drive sudah dicabut atau kedaluwarsa.");
    if (d.error === "invalid_client" || d.error === "unauthorized_client") throw new IzinDitolak("GOOGLE_CLIENT_ID atau GOOGLE_CLIENT_SECRET tidak cocok.");
    throw new GalatDrive(r.status, `Google tidak memberi akses (${r.status}).`);
  }
  return d;
}
export const tukarKode = (g: KonfigGoogle, kode: string, alamatKembali: string) => mintaToken(g, { grant_type: "authorization_code", code: kode, redirect_uri: alamatKembali });

let simpananToken: { sumber: string; akses: string; sampai: number } | null = null;
export async function tokenAkses(g: KonfigGoogle, s: Sambungan, rahasia: string): Promise<string> {
  if (simpananToken && simpananToken.sumber === s.tokenRahasia && simpananToken.sampai > Date.now()) return simpananToken.akses;
  const penyegar = await bukaSandi(s.tokenRahasia, rahasia).catch(() => {
    throw new IzinDitolak("Kunci panel sudah berganti, jadi Google Drive perlu disambungkan ulang.");
  });
  const d = await mintaToken(g, { grant_type: "refresh_token", refresh_token: penyegar });
  simpananToken = { sumber: s.tokenRahasia, akses: d.access_token!, sampai: Date.now() + ((d.expires_in ?? 3600) - 120) * 1000 };
  return simpananToken.akses;
}
/** Izin dicabut juga di sisi Google. Gagal pun sambungan di panel tetap dihapus. */
export async function cabutIzin(g: KonfigGoogle, s: Sambungan, rahasia: string): Promise<void> {
  const penyegar = await bukaSandi(s.tokenRahasia, rahasia).catch(() => null);
  if (!penyegar) return;
  const alamat = g.token.replace(/\/token$/, "/revoke");
  await fetch(alamat, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ token: penyegar }).toString(), signal: AbortSignal.timeout(10_000) }).catch(() => undefined);
}

export class Drive {
  private readonly api: string;
  private readonly token: string;
  constructor(api: string, token: string) {
    this.api = api;
    this.token = token;
  }

  private async panggil(url: string, opsi: RequestInit = {}): Promise<Response> {
    const r = await fetch(url.startsWith("http") ? url : `${this.api}${url}`, { ...opsi, headers: { ...(opsi.headers as Record<string, string>), Authorization: `Bearer ${this.token}` }, signal: AbortSignal.timeout(28_000) });
    if (r.ok) return r;
    const d = (await r.json().catch(() => null)) as { error?: { errors?: { reason?: string }[] } } | null;
    const alasan = d?.error?.errors?.[0]?.reason ?? "";
    if (r.status === 401) {
      simpananToken = null;
      throw new GalatDrive(401, "Sesi Google Drive berakhir. Dicoba lagi pada giliran berikutnya.");
    }
    if (alasan === "storageQuotaExceeded") throw new GalatDrive(507, "Ruang Google Drive penuh.");
    if (alasan === "accessNotConfigured") throw new GalatDrive(503, "Google Drive API belum diaktifkan di Google Cloud.");
    throw new GalatDrive(r.status, `Google Drive menolak permintaan (${r.status}${alasan ? `, ${alasan}` : ""}).`);
  }

  async email(): Promise<string> {
    const d = (await (await this.panggil("/drive/v3/about?fields=user(emailAddress)")).json()) as { user?: { emailAddress?: string } };
    return d.user?.emailAddress ?? "Google Drive";
  }
  async buatFolder(nama: string, induk?: string): Promise<string> {
    const r = await this.panggil("/drive/v3/files?fields=id", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: nama, mimeType: "application/vnd.google-apps.folder", ...(induk ? { parents: [induk] } : {}) }) });
    return ((await r.json()) as { id: string }).id;
  }
  /** Masih ada dan tidak di tempat sampah. */
  async ada(id: string): Promise<boolean> {
    try {
      const d = (await (await this.panggil(`/drive/v3/files/${encodeURIComponent(id)}?fields=id,trashed`)).json()) as { trashed?: boolean };
      return !d.trashed;
    } catch (e) {
      if (e instanceof GalatDrive && e.status === 404) return false;
      throw e;
    }
  }
  /** Unggah berkas baru, atau perbarui isi berkas yang sudah ada (`id`). Riwayat versinya disimpan Google. */
  async unggah(b: { nama: string; mime: string; isi: Uint8Array; induk: string; id?: string | null }): Promise<string> {
    const meta = JSON.stringify(b.id ? { name: b.nama } : { name: b.nama, parents: [b.induk] });
    const mulai = await this.panggil(`/upload/drive/v3/files${b.id ? `/${encodeURIComponent(b.id)}` : ""}?uploadType=resumable&fields=id`, {
      method: b.id ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json; charset=UTF-8", "X-Upload-Content-Type": b.mime, "X-Upload-Content-Length": String(b.isi.byteLength) },
      body: meta,
    });
    const tujuan = mulai.headers.get("location");
    // Token hanya dikirim ke alamat milik Google.
    if (!tujuan || !(tujuan.startsWith(`${this.api}/`) || /^https:\/\/[a-z0-9.-]+\.googleapis\.com\//.test(tujuan))) throw new GalatDrive(502, "Google Drive tidak memberi alamat unggah.");
    const r = await this.panggil(tujuan, { method: "PUT", headers: { "Content-Type": b.mime }, body: b.isi as BodyInit });
    return ((await r.json()) as { id: string }).id;
  }
}
