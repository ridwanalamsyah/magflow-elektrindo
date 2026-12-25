import { nilaiRetensi } from "@/lib/barang";
import { formatRupiah } from "@/lib/format";
import { totalKontrak } from "@/lib/tagihan";
import { GalatApi, type Konteks } from "@/lib/server/konteks";

type Baris = Record<string, unknown>;

/** Nilai kontrak terkini: item PO ditambah pekerjaan tambah kurang yang sudah disetujui klien. */
export const nilaiKontrakKini = (item: { qty: unknown; harga_satuan: unknown }[] | null | undefined, nilaiUbah: unknown) =>
  totalKontrak((item ?? []).map((i) => ({ qty: Number(i.qty), hargaSatuan: Number(i.harga_satuan) }))) + Number(nilaiUbah ?? 0);

/** Nilai, retensi, dan yang sudah ditagih dari satu kontrak. Tagihan yang dibatalkan tidak dihitung. */
export async function posisiKontrak(ctx: Konteks, kontrakId: string) {
  const [{ data: k }, { data: item }, { data: inv }] = await Promise.all([
    ctx.admin.from("kontrak_klien").select("nilai_ubah, retensi_persen, retensi_sampai").eq("id", kontrakId).maybeSingle(),
    ctx.admin.from("kontrak_item").select("qty, harga_satuan").eq("kontrak_id", kontrakId),
    ctx.admin.from("invoices").select("id, progres_ke, nilai_progres, retensi, batal_at").eq("kontrak_id", kontrakId),
  ]);
  const hidup = (inv ?? []).filter((i) => !i.batal_at);
  const jumlah = (r: Baris[]) => r.reduce((n, i) => n + Number(i.nilai_progres ?? 0), 0);
  const total = nilaiKontrakKini(item, k?.nilai_ubah);
  return {
    total,
    retensi: nilaiRetensi(total, k?.retensi_persen),
    retensiSampai: (k?.retensi_sampai as string | null) ?? null,
    ditagih: jumlah(hidup),
    ditagihBiasa: jumlah(hidup.filter((i) => !Number(i.retensi))),
    sudahRetensi: hidup.some((i) => Number(i.retensi)),
    progresTerakhir: Math.max(0, ...(inv ?? []).map((i) => Number(i.progres_ke))),
  };
}

/** Kontrak tidak boleh turun di bawah yang sudah ditagih, termasuk bagian yang ditahan. */
export function pastikanCukup(total: number, retensi: number, p: { ditagih: number; ditagihBiasa: number; sudahRetensi: boolean }) {
  if (total < p.ditagih) throw new GalatApi(409, `Sudah ditagih ${formatRupiah(p.ditagih)}, lebih besar dari nilai kontrak yang baru (${formatRupiah(total)}). Batalkan dulu tagihannya.`, "data_tidak_valid");
  if (!p.sudahRetensi && p.ditagihBiasa > total - retensi) throw new GalatApi(409, `Sudah ditagih ${formatRupiah(p.ditagihBiasa)}, jadi sisa kontrak tidak cukup untuk retensi ${formatRupiah(retensi)}.`, "data_tidak_valid");
}

/** Persetujuan (arah 1) atau pembatalannya (arah -1) ikut mengubah nilai dan target selesai proyek. */
export async function geserProyek(ctx: Konteks, kontrakId: string, nilai: number, hari: number, arah: 1 | -1) {
  const { data: k } = await ctx.admin.from("kontrak_klien").select("project_id").eq("id", kontrakId).maybeSingle();
  if (!k?.project_id) return;
  const { data: p } = await ctx.admin.from("projects").select("nilai_kontrak, selesai").eq("id", k.project_id as string).maybeSingle();
  if (!p) return;
  const isi: Baris = {};
  if (Number(p.nilai_kontrak) > 0) isi.nilai_kontrak = Math.max(0, Number(p.nilai_kontrak) + arah * nilai);
  if (p.selesai && hari) isi.selesai = new Date(Date.parse(`${String(p.selesai).slice(0, 10)}T00:00:00Z`) + arah * hari * 86_400_000).toISOString().slice(0, 10);
  if (Object.keys(isi).length) await ctx.admin.from("projects").update(isi).eq("id", k.project_id as string);
}

/** Membatalkan persetujuan tambah kurang hanya bila tagihan yang sudah ada masih muat di nilai kontrak lama. */
export async function pastikanBisaTarikUbah(ctx: Konteks, u: Baris) {
  const p = await posisiKontrak(ctx, String(u.kontrak_id));
  const { data: k } = await ctx.admin.from("kontrak_klien").select("retensi_persen").eq("id", String(u.kontrak_id)).maybeSingle();
  const total = p.total - Number(u.nilai);
  pastikanCukup(total, nilaiRetensi(total, k?.retensi_persen), p);
}
