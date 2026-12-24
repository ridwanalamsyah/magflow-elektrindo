import Link from "next/link";
import { notFound } from "next/navigation";
import { FormInvoice, type AwalInvoice } from "@/components/kantor/form-invoice";
import { Bagian, Kepala, TanpaAkses } from "@/components/kantor/ui";
import { urutBerikutnya } from "@/lib/server/aksi-tagihan";
import { konteksKantor, punyaGlobal } from "@/lib/server/kantor";
import { muatKlienTersimpan } from "@/lib/server/klien-tersimpan";
import { kunciKlien, saranKode } from "@/lib/klien";
import { urutDariNomor } from "@/lib/tagihan";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f-]{36}$/i;
const t = (v: unknown) => (v == null ? "" : String(v));
const des = (v: unknown) => t(v).replace(".", ",");

/** Invoice tanpa PO. ?ubah=<invoice> mengubah draf atau melengkapi draf dari BAST, ?ulang=<kontrak> menyalin pesanan lama. */
export default async function InvoiceLangsung({ searchParams }: { searchParams: Promise<{ ubah?: string; ulang?: string }> }) {
  const ctx = await konteksKantor();
  if (!punyaGlobal(ctx, ["finance", "direktur"])) return <TanpaAkses />;
  const { ubah, ulang } = await searchParams;
  if ((ubah && !UUID.test(ubah)) || (ulang && !UUID.test(ulang))) notFound();
  const [klien, { data: proyek }, urut] = await Promise.all([muatKlienTersimpan(ctx), ctx.sb.from("projects").select("id, kode, nama").order("kode"), urutBerikutnya(ctx)]);

  let awal: AwalInvoice | undefined;
  let kunci: string | null = null;
  let kembali = "/kantor/keuangan";
  const dariKontrak = async (id: string) => {
    const [{ data: k }, { data: item }] = await Promise.all([
      ctx.sb.from("kontrak_klien").select("*").eq("id", id).maybeSingle(),
      ctx.sb.from("kontrak_item").select("judul, uraian, qty, satuan, harga_satuan").eq("kontrak_id", id).order("urut"),
    ]);
    if (!k) notFound();
    return {
      nilai: {
        klienNama: t(k.klien_nama), klienKode: t(k.klien_kode), klienAlamat: t(k.klien_alamat), klienNpwp: t(k.klien_npwp), kontakNama: t(k.kontak_nama), kontakHp: t(k.kontak_hp),
        proyek: t(k.project_id), judul: t(k.judul), pekerjaan: k.pekerjaan === k.judul ? "" : t(k.pekerjaan), lokasi: t(k.lokasi),
        ppn: des(k.ppn_persen), dppA: t(k.dpp_pembilang), dppB: t(k.dpp_penyebut), hari: t(k.termin_hari),
      } as Record<string, string>,
      referensi: t(k.referensi),
      item: (item ?? []).map((i) => ({ judul: t(i.judul), uraian: t(i.uraian), qty: des(i.qty), satuan: t(i.satuan), harga: t(i.harga_satuan) })),
    };
  };
  if (ubah) {
    const { data: inv } = await ctx.sb.from("invoices").select("id, nomor, tanggal, status, batal_at, keterangan, nominal, project_id, kontrak_id, projects(klien), kontrak_klien(langsung)").eq("id", ubah).maybeSingle();
    if (!inv) notFound();
    const langsung = Boolean((inv.kontrak_klien as unknown as { langsung?: boolean } | null)?.langsung);
    if (inv.status !== "draf" || inv.batal_at) kunci = "Invoice ini sudah terkirim, lunas, atau dibatalkan. Kembalikan ke draf dulu untuk mengubah isinya.";
    else if (inv.kontrak_id && !langsung) kunci = "Tagihan ini berasal dari PO. Ubah lewat halaman kontraknya.";
    else if (inv.kontrak_id) {
      const k = await dariKontrak(inv.kontrak_id as string);
      kembali = `/kantor/keuangan/kontrak/${inv.kontrak_id}`;
      awal = { id: ubah, item: k.item, nilai: { ...k.nilai, referensi: k.referensi, tanggal: t(inv.tanggal), urut: t(urutDariNomor(inv.nomor as string) ?? urut) } };
    } else {
      const nama = t((inv.projects as unknown as { klien?: string } | null)?.klien);
      const k = klien.find((x) => kunciKlien(x.nama) === kunciKlien(nama));
      awal = {
        id: ubah,
        item: [{ judul: t(inv.keterangan).slice(0, 200), uraian: "", qty: "1", satuan: "Lot", harga: t(inv.nominal) }],
        nilai: {
          klienNama: k?.nama ?? nama, klienKode: k?.kode || saranKode(nama), klienAlamat: k?.alamat ?? "", klienNpwp: k?.npwp ?? "", kontakNama: k?.kontakNama ?? "", kontakHp: k?.kontakHp ?? "",
          proyek: t(inv.project_id), judul: t(inv.keterangan).slice(0, 200), ...(k?.ppn != null ? { ppn: des(k.ppn), dppA: t(k.dppA), dppB: t(k.dppB), hari: t(k.hari) } : {}),
        },
      };
    }
  } else if (ulang) {
    const k = await dariKontrak(ulang);
    awal = { item: k.item, nilai: k.nilai };
  }

  return (
    <>
      <Kepala
        atas={<Link prefetch={false} href="/kantor/keuangan">Tagihan</Link>}
        judul={awal?.id ? "Ubah invoice" : "Buat invoice"}
        keterangan="Tidak perlu PO. Pilih klien lama agar datanya terisi sendiri, atau isi klien baru sekali saja."
      />
      <Bagian>
        {kunci ? <p className="text-isi text-teks-2">{kunci}</p> : <FormInvoice klien={klien} proyek={(proyek ?? []).map((p) => ({ id: p.id as string, label: `${p.kode} · ${p.nama}` }))} urut={urut} awal={awal} batalKe={kembali} />}
      </Bagian>
    </>
  );
}
