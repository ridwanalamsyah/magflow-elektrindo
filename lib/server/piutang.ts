import { susunUmur } from "@/lib/barang";
import { dipungutPembeli } from "@/lib/buku";
import type { KlienCloudflare } from "@/lib/cloudflare/client";
import { hariIniWib } from "@/lib/server/buku";

type R = Record<string, unknown>;
const satu = (v: unknown) => ((Array.isArray(v) ? v[0] : v) ?? null) as R | null;

/** Piutang per klien menurut umur. Sisa tagihan = nilai invoice dikurangi potongan pajak dan transfer yang sudah masuk. */
export async function muatPiutang(db: KlienCloudflare, projectId?: string) {
  const terbuka = db.from("invoices").select("id, nomor, nominal, ppn, jatuh_tempo, projects(klien), kontrak_klien(klien_nama, kode_faktur, kontak_nama, kontak_hp)").in("status", ["terkirim", "lewat_tempo"]).is("batal_at", null);
  const [{ data: inv }, { data: bank }, { data: potong }] = await Promise.all([
    projectId ? terbuka.eq("project_id", projectId) : terbuka,
    db.from("bank_transactions").select("referensi_no, nominal").eq("arah", "masuk").not("referensi_no", "is", null),
    db.from("pajak_potong").select("invoice_id, nilai").not("invoice_id", "is", null),
  ]);
  const jumlah = (r: R[] | null, kolom: string, kunci: unknown, isi: string) => (r ?? []).filter((x) => x[kolom] === kunci).reduce((n, x) => n + Number(x[isi]), 0);
  const kontak = new Map<string, { nama: string | null; hp: string | null }>();
  const hariIni = hariIniWib();
  const baris = ((inv ?? []) as R[]).map((i) => {
      const k = satu(i.kontrak_klien);
      const klien = String(k?.klien_nama ?? satu(i.projects)?.klien ?? "Klien");
      if (k) kontak.set(String(i.id), { nama: (k.kontak_nama as string) ?? null, hp: (k.kontak_hp as string) ?? null });
      return {
        id: String(i.id), nomor: String(i.nomor), klien, jatuhTempo: String(i.jatuh_tempo),
        nominal: Number(i.nominal),
        sisa: Number(i.nominal) - (k && dipungutPembeli(k) ? Number(i.ppn ?? 0) : 0) - jumlah(potong as R[], "invoice_id", i.id, "nilai") - jumlah(bank as R[], "referensi_no", i.nomor, "nominal"),
      };
  });
  const daftar = susunUmur(baris, hariIni);
  /** Sisa tiap invoice yang belum lunas, tidak pernah minus. */
  const sisa = new Map(baris.map((b) => [b.id, Math.max(0, b.sisa)]));
  return { hariIni, daftar, kontak, sisa };
}
