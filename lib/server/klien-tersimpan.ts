import { kunciKlien, type KlienTersimpan } from "@/lib/klien";
import type { Konteks } from "@/lib/server/konteks";
import { formatTanggalPendek } from "@/lib/format";

const kosong = (nama: string): KlienTersimpan => ({
  nama, kode: "", alamat: "", npwp: "", kontakNama: "", kontakHp: "", ppn: null, dppA: null, dppB: null, hari: null, projectId: "", pesanan: [], belumBayar: [],
});

/**
 * Semua klien yang sudah dikenal: dari invoice dan kontrak (data lengkap), proyek, dan penawaran (nama saja).
 * Data penagihan memakai catatan terbaru. Pemanggil sudah memastikan peran finance atau direktur.
 */
export async function muatKlienTersimpan(ctx: Konteks): Promise<KlienTersimpan[]> {
  const hariIni = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
  const [{ data: kontrak }, { data: proyek }, { data: qt }, { data: inv }] = await Promise.all([
    ctx.admin
      .from("kontrak_klien")
      .select("id, project_id, klien_nama, klien_kode, klien_alamat, klien_npwp, kontak_nama, kontak_hp, nomor_po, tanggal_po, judul, pekerjaan, lokasi, ppn_persen, dpp_pembilang, dpp_penyebut, termin_hari, created_at, kontrak_item(judul, uraian, qty, satuan, harga_satuan, urut)")
      .order("created_at", { ascending: false }),
    ctx.admin.from("projects").select("id, klien, created_at").order("created_at", { ascending: false }),
    ctx.admin.from("quotations").select("klien, created_at").order("created_at", { ascending: false }),
    ctx.admin.from("invoices").select("id, nomor, nominal, jatuh_tempo, projects(klien), kontrak_klien(klien_nama)").in("status", ["terkirim", "lewat_tempo"]).order("jatuh_tempo"),
  ]);
  const peta = new Map<string, KlienTersimpan>();
  const ambil = (nama: unknown) => {
    const n = String(nama ?? "").trim();
    const kunci = kunciKlien(n);
    if (!kunci) return null;
    let k = peta.get(kunci);
    if (!k) peta.set(kunci, (k = kosong(n)));
    return k;
  };
  for (const r of kontrak ?? []) {
    const k = ambil(r.klien_nama);
    if (!k) continue;
    if (!k.kode) {
      Object.assign(k, {
        nama: r.klien_nama, kode: r.klien_kode, alamat: r.klien_alamat, npwp: r.klien_npwp ?? "", kontakNama: r.kontak_nama ?? "", kontakHp: r.kontak_hp ?? "",
        ppn: Number(r.ppn_persen), dppA: Number(r.dpp_pembilang), dppB: Number(r.dpp_penyebut), hari: Number(r.termin_hari), projectId: r.project_id ?? "",
      });
    } else {
      // Catatan terbaru yang kosong dilengkapi dari catatan sebelumnya.
      k.npwp ||= (r.klien_npwp as string | null) ?? "";
      k.kontakNama ||= (r.kontak_nama as string | null) ?? "";
      k.kontakHp ||= (r.kontak_hp as string | null) ?? "";
    }
    if (k.pesanan.length < 10) {
      const item = ((r.kontrak_item as Record<string, unknown>[] | null) ?? []).slice().sort((a, b) => Number(a.urut) - Number(b.urut));
      k.pesanan.push({
        id: r.id as string,
        label: `${formatTanggalPendek(r.tanggal_po as string)} · ${r.judul}`,
        judul: r.judul as string,
        pekerjaan: r.pekerjaan as string,
        lokasi: (r.lokasi as string | null) ?? "",
        item: item.map((i) => ({ judul: String(i.judul), uraian: (i.uraian as string | null) ?? "", qty: Number(i.qty), satuan: String(i.satuan), harga: Number(i.harga_satuan) })),
      });
    }
  }
  for (const p of proyek ?? []) {
    const k = ambil(p.klien);
    if (k && !k.projectId) k.projectId = p.id as string;
  }
  for (const q of qt ?? []) ambil(q.klien);
  for (const i of inv ?? []) {
    const nama = (i.kontrak_klien as unknown as { klien_nama?: string } | null)?.klien_nama ?? (i.projects as unknown as { klien?: string } | null)?.klien;
    ambil(nama)?.belumBayar.push({ id: i.id as string, nomor: i.nomor as string, nominal: Number(i.nominal), jatuhTempo: i.jatuh_tempo as string, lewat: (i.jatuh_tempo as string) < hariIni });
  }
  return [...peta.values()].sort((a, b) => a.nama.localeCompare(b.nama, "id"));
}

const unik = (baris: unknown[]) => {
  const m = new Map<string, string>();
  for (const b of baris) {
    const n = String(b ?? "").trim();
    if (n && !m.has(kunciKlien(n))) m.set(kunciKlien(n), n);
  }
  return [...m.values()].sort((a, b) => a.localeCompare(b, "id"));
};

/** Nama klien yang pernah dicatat, untuk saran saat mengetik. */
export async function saranKlien(ctx: Konteks): Promise<string[]> {
  const [p, k, q] = await Promise.all([ctx.sb.from("projects").select("klien"), ctx.sb.from("kontrak_klien").select("klien_nama"), ctx.sb.from("quotations").select("klien")]);
  return unik([...(k.data ?? []).map((x) => x.klien_nama), ...(p.data ?? []).map((x) => x.klien), ...(q.data ?? []).map((x) => x.klien)]);
}

/** Nama vendor yang pernah dipakai di PO atau hutang. */
export async function saranVendor(ctx: Konteks): Promise<string[]> {
  const [p, b] = await Promise.all([ctx.sb.from("purchase_orders").select("vendor"), ctx.sb.from("vendor_bills").select("vendor")]);
  return unik([...(p.data ?? []), ...(b.data ?? [])].map((x) => x.vendor));
}
