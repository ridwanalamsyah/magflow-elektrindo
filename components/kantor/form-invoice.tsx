"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { kabari } from "@/components/kantor/kabar";
import { angkaId, DaftarItem, isiKlien, Isian, ITEM_KOSONG, KELAS, keBaris, useKirim, type BarisItem } from "@/components/kantor/penagihan";
import { PilihKlien } from "@/components/kantor/pilih-klien";
import { formatRupiah, formatTanggalPendek } from "@/lib/format";
import { kunciKlien, saranKode, type KlienTersimpan } from "@/lib/klien";
import { hitungTermin, nomorInvoice, totalKontrak } from "@/lib/tagihan";

export interface AwalInvoice {
  /** Draf yang sedang diubah atau dilengkapi. */
  id?: string;
  nilai: Record<string, string>;
  item: BarisItem[];
}

/** Invoice tanpa PO: pilih klien, isi barang atau jasa, simpan. Dokumennya terbit saat itu juga. */
export function FormInvoice({ klien, proyek, urut, awal, batalKe }: { klien: KlienTersimpan[]; proyek: { id: string; label: string }[]; urut: number; awal?: AwalInvoice; batalKe: string }) {
  const router = useRouter();
  const { kirim, sibuk, galat, setGalat } = useKirim();
  const hariIni = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
  const [v, setV] = useState<Record<string, string>>({ ppn: "12", dppA: "11", dppB: "12", hari: "30", urut: String(urut), tanggal: hariIni, ...awal?.nilai });
  const [item, setItem] = useState<BarisItem[]>(awal?.item.length ? awal.item : [{ ...ITEM_KOSONG }]);
  const [aktif, setAktif] = useState(() => (awal?.nilai.klienNama ? klien.findIndex((k) => kunciKlien(k.nama) === kunciKlien(awal.nilai.klienNama)) : -1));
  const ubah = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setV((x) => ({ ...x, [k]: e.target.value }));

  const total = totalKontrak(item.map((i) => ({ qty: angkaId(i.qty) || 0, hargaSatuan: angkaId(i.harga) || 0 })));
  const pajak = { ppnPersen: angkaId(v.ppn), dppPembilang: Math.round(angkaId(v.dppA)), dppPenyebut: Math.round(angkaId(v.dppB)) };
  const pajakBenar = pajak.ppnPersen >= 0 && pajak.dppPembilang > 0 && pajak.dppPenyebut > 0;
  const h = pajakBenar ? hitungTermin(total, pajak, { persen: 100 }) : null;
  const kode = (v.klienKode ?? "").toUpperCase();
  const tglBenar = /^\d{4}-\d{2}-\d{2}$/.test(v.tanggal);
  const nomor = /^\d+$/.test(v.urut) && kode.length >= 2 && tglBenar ? nomorInvoice(Number(v.urut), kode, 1, v.tanggal) : "–";
  const jatuh = useMemo(() => {
    const hari = Math.round(angkaId(v.hari));
    if (!tglBenar || !(hari >= 0)) return null;
    const d = new Date(`${v.tanggal}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + hari);
    return d.toISOString().slice(0, 10);
  }, [v.tanggal, v.hari, tglBenar]);

  async function simpan(e: React.FormEvent) {
    e.preventDefault();
    const label: Record<string, string> = { klienNama: "nama klien", klienKode: "kode klien", klienAlamat: "alamat penagihan", judul: "judul invoice", urut: "nomor urut", tanggal: "tanggal invoice" };
    const kurang = Object.keys(label).filter((k) => !(v[k] ?? "").trim());
    if (kurang.length) return setGalat(`Lengkapi dulu ${kurang.map((k) => label[k]).join(", ")}.`);
    if (!/^[A-Z0-9]{2,10}$/.test(kode)) return setGalat("Kode klien 2 sampai 10 huruf atau angka, tanpa spasi.");
    const it = item.filter((i) => i.judul.trim());
    if (!it.length) return setGalat("Isi minimal satu barang atau jasa.");
    if (item.some((i) => !i.judul.trim() && angkaId(i.harga) > 0)) return setGalat("Ada baris yang sudah berisi harga tetapi belum ada namanya.");
    if (it.some((i) => !(angkaId(i.qty) > 0) || !(angkaId(i.harga) >= 0))) return setGalat("Periksa jumlah dan harga barang atau jasa.");
    if (!pajakBenar || !jatuh) return setGalat("Periksa PPN, DPP, dan jatuh tempo.");
    const r = await kirim("tagihan_langsung", {
      id: awal?.id,
      projectId: v.proyek || null,
      klienNama: v.klienNama,
      klienKode: kode,
      klienAlamat: v.klienAlamat,
      klienNpwp: v.klienNpwp || undefined,
      kontakNama: v.kontakNama || undefined,
      kontakHp: v.kontakHp || undefined,
      urut: Number(v.urut),
      tanggal: v.tanggal,
      terminHari: Math.round(angkaId(v.hari)),
      judul: v.judul,
      pekerjaan: v.pekerjaan || undefined,
      lokasi: v.lokasi || undefined,
      referensi: v.referensi || undefined,
      ...pajak,
      item: it.map((i) => ({ judul: i.judul.trim(), uraian: i.uraian.trim() || undefined, qty: angkaId(i.qty), satuan: i.satuan.trim() || "Lot", hargaSatuan: Math.round(angkaId(i.harga)) })),
    });
    if (r) {
      kabari(`Invoice tersimpan (${r.nomor})`);
      router.push(`/kantor/keuangan/kontrak/${r.kontrakId}`);
    }
  }

  return (
    <form onSubmit={simpan} className="space-y-6">
      <fieldset className="space-y-3">
        <legend className="mb-2 text-isi font-semibold text-teks">Klien</legend>
        <PilihKlien
          klien={klien}
          aktif={aktif}
          onPilih={(n) => {
            setAktif(n);
            setV((x) => ({ ...x, ...(n < 0 ? { klienNama: "", klienKode: "", klienAlamat: "", klienNpwp: "", kontakNama: "", kontakHp: "", proyek: "" } : isiKlien(klien[n])) }));
          }}
          onUlang={(p) => {
            setV((x) => ({ ...x, judul: p.judul, pekerjaan: p.pekerjaan === p.judul ? "" : p.pekerjaan, lokasi: p.lokasi }));
            setItem(keBaris(p));
          }}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <Isian label="Nama perusahaan atau orang">
            <input className={KELAS} maxLength={160} value={v.klienNama ?? ""} onChange={ubah("klienNama")} onBlur={() => setV((x) => (x.klienKode ? x : { ...x, klienKode: saranKode(x.klienNama ?? "") }))} />
          </Isian>
          <Isian label="Kode klien di nomor invoice">
            <input className={`${KELAS} uppercase`} maxLength={10} value={v.klienKode ?? ""} onChange={ubah("klienKode")} />
          </Isian>
          <Isian label="Alamat penagihan (boleh beberapa baris)" lebar>
            <textarea rows={3} maxLength={500} className="w-full resize-none rounded-lg border border-garis px-3 py-2 text-isi focus:border-aksen focus:outline-none" value={v.klienAlamat ?? ""} onChange={ubah("klienAlamat")} />
          </Isian>
          <Isian label="Kontak (CP)" opsional>
            <input className={KELAS} maxLength={120} value={v.kontakNama ?? ""} onChange={ubah("kontakNama")} />
          </Isian>
          <Isian label="Telepon kontak" opsional>
            <input className={KELAS} type="tel" maxLength={40} value={v.kontakHp ?? ""} onChange={ubah("kontakHp")} />
          </Isian>
          <Isian label="NPWP klien" opsional>
            <input className={KELAS} maxLength={30} value={v.klienNpwp ?? ""} onChange={ubah("klienNpwp")} />
          </Isian>
          <Isian label="Proyek di sistem" opsional>
            <select className={KELAS} value={v.proyek ?? ""} onChange={ubah("proyek")}>
              <option value="">Tidak dikaitkan</option>
              {proyek.map((p) => (
                <option key={p.id} value={p.id}>{p.label}</option>
              ))}
            </select>
          </Isian>
        </div>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="mb-2 text-isi font-semibold text-teks">Invoice</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          <Isian label="Judul invoice" lebar>
            <input className={KELAS} maxLength={200} value={v.judul ?? ""} onChange={ubah("judul")} placeholder="Pengujian relai proteksi GI Cikarang" />
          </Isian>
          <Isian label="Tanggal invoice">
            <input type="date" className={KELAS} value={v.tanggal} onChange={ubah("tanggal")} />
          </Isian>
          <Isian label="Jatuh tempo (hari)">
            <input inputMode="numeric" className={KELAS} value={v.hari} onChange={ubah("hari")} />
          </Isian>
          <Isian label="Nomor urut">
            <input inputMode="numeric" className={KELAS} value={v.urut} onChange={(e) => setV((x) => ({ ...x, urut: e.target.value.replace(/\D/g, "").slice(0, 6) }))} />
          </Isian>
          <div className="space-y-1">
            <span className="text-label text-teks-2">Nomor invoice</span>
            <p className="flex h-10 items-center rounded-lg bg-latar px-3 text-isi font-medium break-all tabular-nums">{nomor}</p>
          </div>
          <Isian label="Nomor referensi klien" opsional>
            <input className={KELAS} maxLength={80} value={v.referensi ?? ""} onChange={ubah("referensi")} />
          </Isian>
          <Isian label="Lokasi" opsional>
            <input className={KELAS} maxLength={200} value={v.lokasi ?? ""} onChange={ubah("lokasi")} />
          </Isian>
        </div>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="mb-2 text-isi font-semibold text-teks">Barang atau jasa</legend>
        <DaftarItem item={item} setItem={setItem} label="Jumlah sebelum pajak" total={total} />
      </fieldset>

      <div className="grid gap-4 rounded-daftar bg-latar p-4 sm:grid-cols-2">
        <div className="grid grid-cols-2 content-start gap-3">
          <Isian label="PPN (%), isi 0 bila tanpa PPN">
            <input inputMode="decimal" className={KELAS} value={v.ppn} onChange={ubah("ppn")} />
          </Isian>
          <Isian label="DPP">
            <span className="flex items-center gap-1.5">
              <input inputMode="numeric" className={KELAS} value={v.dppA} onChange={ubah("dppA")} aria-label="Pembilang DPP" />
              <span className="text-teks-2">/</span>
              <input inputMode="numeric" className={KELAS} value={v.dppB} onChange={ubah("dppB")} aria-label="Penyebut DPP" />
            </span>
          </Isian>
        </div>
        <dl className="space-y-1.5 text-label">
          {[
            ["Jumlah", h?.nilaiProgres],
            [`PPN ${v.ppn}%`, h?.ppn],
          ].map(([a, b]) => (
            <div key={a as string} className="flex justify-between gap-4">
              <dt className="text-teks-2">{a}</dt>
              <dd className="tabular-nums">{b == null ? "–" : formatRupiah(b as number)}</dd>
            </div>
          ))}
          <div className="flex justify-between gap-4 border-t border-garis pt-2 text-isi font-semibold">
            <dt>Total tagihan</dt>
            <dd className="tabular-nums">{h ? formatRupiah(h.total) : "–"}</dd>
          </div>
          {jatuh && (
            <div className="flex justify-between gap-4 text-samar">
              <dt>Jatuh tempo</dt>
              <dd>{formatTanggalPendek(jatuh)}</dd>
            </div>
          )}
        </dl>
      </div>

      {galat && <p role="alert" className="text-label text-bahaya">{galat}</p>}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={sibuk} className="tombol tombol-utama !min-h-10 !px-4 text-label">
          {sibuk ? "Menyimpan…" : awal?.id ? "Simpan perubahan" : "Simpan invoice"}
        </button>
        <Link prefetch={false} href={batalKe} className="text-label text-teks-2 hover:text-teks">
          Batal
        </Link>
      </div>
    </form>
  );
}
