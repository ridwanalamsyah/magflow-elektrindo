"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { kirimMutasiDb } from "@/lib/db-mutasi";
import { formatRupiah } from "@/lib/format";
import { PilihKlien } from "@/components/kantor/pilih-klien";
import { saranKode, type KlienTersimpan, type PesananLama } from "@/lib/klien";
import { hitungTermin, JENIS_ARSIP, nomorInvoice, totalKontrak } from "@/lib/tagihan";

export const KELAS = "h-10 w-full rounded-lg border border-garis bg-kartu px-3 text-isi focus:border-aksen focus:outline-none";
const KELAS_KECIL = "h-9 w-full rounded-lg border border-garis bg-kartu px-2.5 text-label tabular-nums focus:border-aksen focus:outline-none";
const KELAS_BERKAS =
  "block w-full text-label text-teks-2 file:mr-3 file:rounded-lg file:border file:border-garis file:bg-kartu file:px-3 file:py-2 file:text-label file:text-teks";

/** "5,45" → 5.45; "1.250.000" → 1250000; "0.4" → 0.4 */
export function angkaId(s: string): number {
  const t = s.trim().replace(/\s|Rp/gi, "");
  if (!t) return NaN;
  if (t.includes(",")) return Number(t.replace(/\./g, "").replace(",", "."));
  if (/^\d{1,3}(\.\d{3})+$/.test(t)) return Number(t.replace(/\./g, ""));
  return Number(t);
}

export function Isian({ label, children, opsional, lebar }: { label: string; children: React.ReactNode; opsional?: boolean; lebar?: boolean }) {
  return (
    <label className={`block space-y-1 ${lebar ? "sm:col-span-2" : ""}`}>
      <span className="text-label text-teks-2">
        {label}
        {opsional && <span className="text-samar"> (opsional)</span>}
      </span>
      {children}
    </label>
  );
}

export function useKirim() {
  const router = useRouter();
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  async function kirim(aksi: string, payload: Record<string, unknown>) {
    setSibuk(true);
    setGalat(null);
    const h = await kirimMutasiDb<Record<string, unknown>>(aksi, payload);
    setSibuk(false);
    if (!h.ok) {
      setGalat(h.galat ?? "Gagal menyimpan. Coba lagi.");
      return null;
    }
    router.refresh();
    return h.data ?? {};
  }
  return { kirim, sibuk, galat, setGalat };
}

// ---------------------------------------------------------------------
// Kontrak baru
// ---------------------------------------------------------------------

export interface BarisItem {
  judul: string;
  uraian: string;
  qty: string;
  satuan: string;
  harga: string;
}
export const ITEM_KOSONG: BarisItem = { judul: "", uraian: "", qty: "1", satuan: "Lot", harga: "" };

/** Baris barang atau jasa yang bisa ditambah dan dikurangi, dipakai PO klien dan invoice langsung. */
export function DaftarItem({ item, setItem, label, total }: { item: BarisItem[]; setItem: React.Dispatch<React.SetStateAction<BarisItem[]>>; label: string; total: number }) {
  return (
    <>
      <div className="space-y-3">
        {item.map((it, i) => {
          const set = (k: keyof BarisItem) => (e: React.ChangeEvent<HTMLInputElement>) => setItem((a) => a.map((x, j) => (j === i ? { ...x, [k]: e.target.value } : x)));
          return (
            <div key={i} className="grid grid-cols-6 gap-2 rounded-daftar border border-garis p-3 sm:grid-cols-12">
              <input className={`${KELAS_KECIL} col-span-6 sm:col-span-4`} placeholder="Judul, mis. INSTALLATION" value={it.judul} onChange={set("judul")} aria-label="Judul item" />
              <input className={`${KELAS_KECIL} col-span-6 sm:col-span-4`} placeholder="Uraian, mis. Panel Remote end" value={it.uraian} onChange={set("uraian")} aria-label="Uraian item" />
              <input className={`${KELAS_KECIL} col-span-1 sm:col-span-1`} inputMode="decimal" value={it.qty} onChange={set("qty")} aria-label="Jumlah" />
              <input className={`${KELAS_KECIL} col-span-2 sm:col-span-1`} value={it.satuan} onChange={set("satuan")} aria-label="Satuan" />
              <input className={`${KELAS_KECIL} col-span-3 sm:col-span-2`} inputMode="numeric" placeholder="Harga satuan" value={it.harga ? (angkaId(it.harga) || 0).toLocaleString("id-ID") : ""} onChange={(e) => setItem((a) => a.map((x, j) => (j === i ? { ...x, harga: e.target.value.replace(/\D/g, "") } : x)))} aria-label="Harga satuan" />
              {item.length > 1 && (
                <button type="button" onClick={() => setItem((a) => a.filter((_, j) => j !== i))} className="col-span-6 justify-self-start text-[12px] text-bahaya sm:col-span-12">
                  Hapus item
                </button>
              )}
            </div>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={() => setItem((a) => [...a, { ...ITEM_KOSONG }])} className="tombol tombol-kedua !min-h-9 text-label">
          Tambah item
        </button>
        <p className="text-label text-teks-2">
          {label} <span className="font-semibold text-teks tabular-nums">{formatRupiah(total)}</span>
        </p>
      </div>
    </>
  );
}

export const keBaris = (p: PesananLama): BarisItem[] => p.item.map((i) => ({ judul: i.judul, uraian: i.uraian, qty: String(i.qty).replace(".", ","), satuan: i.satuan, harga: String(i.harga) }));

/** Isian form dari klien yang dipilih; yang belum pernah dicatat dikosongkan supaya data klien lain tidak terbawa. */
export const isiKlien = (k: KlienTersimpan): Record<string, string> => ({
  klienNama: k.nama,
  klienKode: k.kode || saranKode(k.nama),
  klienAlamat: k.alamat,
  klienNpwp: k.npwp,
  kontakNama: k.kontakNama,
  kontakHp: k.kontakHp,
  proyek: k.projectId,
  ...(k.ppn != null ? { ppn: String(k.ppn).replace(".", ","), dppA: String(k.dppA), dppB: String(k.dppB), hari: String(k.hari) } : {}),
});

/** Kontrak dari penawaran yang menang: klien, judul, dan barangnya sudah terisi. */
export interface AwalKontrak {
  nomor: string;
  klien: string;
  judul: string;
  proyek: string;
  item: BarisItem[];
}
const BAWAAN = { ppn: "12", dppA: "11", dppB: "12", hari: "45" };
const samakan = (s: string) => s.toLowerCase().replace(/^pt\.?\s+/, "").replace(/\s+/g, " ").trim();

export function FormKontrak({ proyek, klien, awal }: { proyek: { id: string; label: string }[]; klien: KlienTersimpan[]; awal?: AwalKontrak }) {
  const cocok = awal ? klien.findIndex((k) => samakan(k.nama) === samakan(awal.klien)) : -1;
  const [aktif, setAktif] = useState(cocok);
  const { kirim, sibuk, galat, setGalat } = useKirim();
  const [buka, setBuka] = useState(Boolean(awal));
  const [v, setV] = useState<Record<string, string>>(() =>
    awal ? { ...BAWAAN, ...(cocok >= 0 ? isiKlien(klien[cocok]) : { klienNama: awal.klien, klienKode: saranKode(awal.klien) }), judul: awal.judul, pekerjaan: awal.judul, ...(awal.proyek ? { proyek: awal.proyek } : {}) } : { ...BAWAAN },
  );
  const [item, setItem] = useState<BarisItem[]>(awal?.item.length ? awal.item : [{ ...ITEM_KOSONG }]);
  const [sukses, setSukses] = useState<string | null>(null);
  const ubah = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setV((x) => ({ ...x, [k]: e.target.value }));

  const total = totalKontrak(item.map((i) => ({ qty: angkaId(i.qty) || 0, hargaSatuan: angkaId(i.harga) || 0 })));

  async function simpan(e: React.FormEvent) {
    e.preventDefault();
    const it = item.filter((i) => i.judul.trim());
    if (!it.length) return setGalat("Isi minimal satu item PO.");
    if (it.some((i) => !(angkaId(i.qty) > 0) || !(angkaId(i.harga) >= 0))) return setGalat("Periksa jumlah dan harga item.");
    const r = await kirim("kontrak_buat", {
      projectId: v.proyek || null,
      klienNama: v.klienNama,
      klienKode: (v.klienKode ?? "").toUpperCase(),
      klienAlamat: v.klienAlamat,
      klienNpwp: v.klienNpwp || undefined,
      kontakNama: v.kontakNama || undefined,
      kontakHp: v.kontakHp || undefined,
      nomorPo: v.nomorPo,
      tanggalPo: v.tanggalPo,
      judul: v.judul,
      pekerjaan: v.pekerjaan,
      lokasi: v.lokasi || undefined,
      ppnPersen: angkaId(v.ppn),
      dppPembilang: Math.round(angkaId(v.dppA)),
      dppPenyebut: Math.round(angkaId(v.dppB)),
      terminHari: Math.round(angkaId(v.hari)),
      ...(angkaId(v.retensi ?? "") > 0 ? { retensiPersen: angkaId(v.retensi), retensiSampai: v.retensiSampai || null } : {}),
      item: it.map((i) => ({ judul: i.judul.trim(), uraian: i.uraian.trim() || undefined, qty: angkaId(i.qty), satuan: i.satuan.trim() || "Lot", hargaSatuan: Math.round(angkaId(i.harga)) })),
    });
    if (r) {
      setSukses(`Kontrak PO ${v.nomorPo} tersimpan.`);
      setV({ ...BAWAAN });
      setItem([{ ...ITEM_KOSONG }]);
      setAktif(-1);
      setBuka(false);
    }
  }

  if (!buka)
    return (
      <div className="space-y-2">
        {sukses && <p role="status" className="text-label text-baik">{sukses}</p>}
        <button type="button" onClick={() => { setBuka(true); setSukses(null); }} className="tombol tombol-kedua !min-h-9 !px-3.5 text-label">
          Catat PO / kontrak klien
        </button>
      </div>
    );

  const wajib = ["klienNama", "klienKode", "klienAlamat", "nomorPo", "tanggalPo", "judul", "pekerjaan"].every((k) => (v[k] ?? "").trim());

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
            setV((x) => ({ ...x, judul: p.judul, pekerjaan: p.pekerjaan, lokasi: p.lokasi }));
            setItem(keBaris(p));
          }}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <Isian label="Nama perusahaan klien">
            <input className={KELAS} value={v.klienNama ?? ""} onChange={ubah("klienNama")} onBlur={() => setV((x) => (x.klienKode ? x : { ...x, klienKode: saranKode(x.klienNama ?? "") }))} placeholder="PT. Siemens Energy Indonesia" />
          </Isian>
          <Isian label="Kode klien di nomor invoice">
            <input className={`${KELAS} uppercase`} maxLength={10} value={v.klienKode ?? ""} onChange={ubah("klienKode")} placeholder="SEI" />
          </Isian>
          <Isian label="Alamat penagihan (boleh beberapa baris)" lebar>
            <textarea rows={3} className="w-full resize-none rounded-lg border border-garis px-3 py-2 text-isi focus:border-aksen focus:outline-none" value={v.klienAlamat ?? ""} onChange={ubah("klienAlamat")} placeholder={"Arkadia Office Park, Tower F, 18th Floor\nJl. TB. Simatupang Kav.88\n12520 Jakarta"} />
          </Isian>
          <Isian label="Kontak (CP)" opsional>
            <input className={KELAS} value={v.kontakNama ?? ""} onChange={ubah("kontakNama")} />
          </Isian>
          <Isian label="Telepon kontak" opsional>
            <input className={KELAS} value={v.kontakHp ?? ""} onChange={ubah("kontakHp")} />
          </Isian>
          <Isian label="NPWP klien" opsional>
            <input className={KELAS} value={v.klienNpwp ?? ""} onChange={ubah("klienNpwp")} />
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
        <legend className="mb-2 text-isi font-semibold text-teks">PO / SPK / WO</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          <Isian label="Nomor PO">
            <input className={KELAS} value={v.nomorPo ?? ""} onChange={ubah("nomorPo")} placeholder="4500119414" />
          </Isian>
          <Isian label="Tanggal PO">
            <input type="date" className={KELAS} value={v.tanggalPo ?? ""} onChange={ubah("tanggalPo")} />
          </Isian>
          <Isian label="Judul di invoice">
            <input className={KELAS} value={v.judul ?? ""} onChange={ubah("judul")} placeholder="Relay Panel & Telcom Installation" />
          </Isian>
          <Isian label="Lokasi proyek" opsional>
            <input className={KELAS} value={v.lokasi ?? ""} onChange={ubah("lokasi")} placeholder="GI 150 kV Tanjung Sauh" />
          </Isian>
          <Isian label="Nama pekerjaan di surat permohonan" lebar>
            <input className={KELAS} value={v.pekerjaan ?? ""} onChange={ubah("pekerjaan")} placeholder="Additional Relay Panel & Telcom Installation – Project GI 150 kV Tanjung Sauh" />
          </Isian>
          <div className="grid grid-cols-3 gap-3 sm:col-span-2 sm:grid-cols-4">
            <Isian label="PPN (%)">
              <input inputMode="decimal" className={KELAS} value={v.ppn} onChange={ubah("ppn")} />
            </Isian>
            <Isian label="DPP">
              <span className="flex items-center gap-1.5">
                <input inputMode="numeric" className={KELAS} value={v.dppA} onChange={ubah("dppA")} aria-label="Pembilang DPP" />
                <span className="text-teks-2">/</span>
                <input inputMode="numeric" className={KELAS} value={v.dppB} onChange={ubah("dppB")} aria-label="Penyebut DPP" />
              </span>
            </Isian>
            <Isian label="Jatuh tempo (hari)">
              <input inputMode="numeric" className={KELAS} value={v.hari} onChange={ubah("hari")} />
            </Isian>
          </div>
          <Isian label="Retensi (%)" opsional>
            <input inputMode="decimal" className={KELAS} value={v.retensi ?? ""} onChange={ubah("retensi")} placeholder="5" />
            <span className="block text-[12px] text-samar">Bagian yang ditahan klien sampai masa pemeliharaan selesai</span>
          </Isian>
          <Isian label="Masa pemeliharaan sampai" opsional>
            <input type="date" className={KELAS} value={v.retensiSampai ?? ""} onChange={ubah("retensiSampai")} />
            <span className="block text-[12px] text-samar">Anda diingatkan saat retensi bisa ditagih</span>
          </Isian>
        </div>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="mb-2 text-isi font-semibold text-teks">Item PO</legend>
        <DaftarItem item={item} setItem={setItem} label="Nilai PO sebelum pajak" total={total} />
      </fieldset>

      {galat && <p role="alert" className="text-label text-bahaya">{galat}</p>}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={!wajib || sibuk} className="tombol tombol-utama !min-h-9 !px-3.5 text-label">
          {sibuk ? "Menyimpan…" : "Simpan kontrak"}
        </button>
        <button type="button" onClick={() => setBuka(false)} className="text-label text-teks-2 hover:text-teks">
          Batal
        </button>
      </div>
    </form>
  );
}

// ---------------------------------------------------------------------
// Termin baru
// ---------------------------------------------------------------------

export function FormTermin({
  kontrakId,
  kodeKlien,
  progresKe,
  saranUrut,
  total,
  pajak,
  sisa,
  retensi = 0,
}: {
  kontrakId: string;
  kodeKlien: string;
  progresKe: number;
  saranUrut: number;
  total: number;
  pajak: { ppnPersen: number; dppPembilang: number; dppPenyebut: number };
  /** Yang masih bisa ditagih sekarang, di luar retensi. */
  sisa: number;
  retensi?: number;
}) {
  const { kirim, sibuk, galat } = useKirim();
  const hariIni = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
  const [buka, setBuka] = useState(false);
  const [urut, setUrut] = useState(String(saranUrut));
  const [tanggal, setTanggal] = useState(hariIni);
  const [persen, setPersen] = useState("");
  const [nilai, setNilai] = useState("");

  const h = useMemo(() => {
    const p = persen ? angkaId(persen) : undefined;
    const n = nilai ? Math.round(angkaId(nilai)) : undefined;
    if ((p == null || !Number.isFinite(p)) && n == null) return null;
    return hitungTermin(total, pajak, { persen: p, nilai: n });
  }, [persen, nilai, total, pajak]);

  const nomor = /^\d+$/.test(urut) && /^\d{4}-\d{2}-\d{2}$/.test(tanggal) ? nomorInvoice(Number(urut), kodeKlien, progresKe, tanggal) : "–";
  const lebih = h ? h.nilaiProgres > sisa : false;
  const siap = h && h.nilaiProgres > 0 && !lebih && /^\d+$/.test(urut);

  async function simpan(e: React.FormEvent) {
    e.preventDefault();
    if (!siap) return;
    const r = await kirim("termin_buat", {
      kontrakId,
      urut: Number(urut),
      tanggal,
      ...(persen ? { persen: angkaId(persen) } : {}),
      ...(nilai ? { nilai: Math.round(angkaId(nilai)) } : {}),
    });
    if (r) {
      setBuka(false);
      setPersen("");
      setNilai("");
    }
  }

  if (!buka)
    return (
      <button type="button" onClick={() => setBuka(true)} className="tombol tombol-utama !min-h-9 !px-3.5 text-label">
        Buat tagihan progres {progresKe}
      </button>
    );

  return (
    <form onSubmit={simpan} className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-3">
        <Isian label="Nomor urut invoice">
          <input inputMode="numeric" className={KELAS} value={urut} onChange={(e) => setUrut(e.target.value.replace(/\D/g, ""))} />
        </Isian>
        <Isian label="Tanggal invoice">
          <input type="date" className={KELAS} value={tanggal} onChange={(e) => setTanggal(e.target.value)} />
        </Isian>
        <div className="space-y-1">
          <span className="text-label text-teks-2">Nomor invoice</span>
          <p className="flex h-10 items-center rounded-lg bg-latar px-3 text-isi font-medium tabular-nums">{nomor}</p>
        </div>
        <Isian label="Progres termin ini (%) sesuai BAPP">
          <input inputMode="decimal" className={KELAS} value={persen} onChange={(e) => setPersen(e.target.value)} placeholder="19,62" />
        </Isian>
        <Isian label="atau nilai progres (Rp)" opsional>
          <input
            inputMode="numeric"
            className={KELAS}
            value={nilai ? (angkaId(nilai) || 0).toLocaleString("id-ID") : ""}
            onChange={(e) => setNilai(e.target.value.replace(/\D/g, ""))}
            placeholder={h && !nilai ? h.nilaiProgres.toLocaleString("id-ID") : "116.984.250"}
          />
        </Isian>
        <div className="space-y-1">
          <span className="text-label text-teks-2">Bisa ditagih</span>
          <p className="flex h-10 items-center text-isi tabular-nums">{formatRupiah(sisa)}</p>
          {retensi > 0 && <p className="text-[12px] text-samar">Retensi {formatRupiah(retensi)} ditagih terpisah</p>}
        </div>
      </div>
      <p className="-mt-2 text-[12px] text-samar">Bila nilai rupiah diisi, nilai itu yang dipakai dan persen dihitung ulang darinya.</p>

      <div className="rounded-daftar bg-latar p-4">
        {h ? (
          <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-label sm:grid-cols-5">
            <div>
              <dt className="text-samar">Progres</dt>
              <dd className="font-semibold tabular-nums">{h.persen.toLocaleString("id-ID", { maximumFractionDigits: 2 })}%</dd>
            </div>
            <div>
              <dt className="text-samar">Nilai progres</dt>
              <dd className="font-semibold tabular-nums">{formatRupiah(h.nilaiProgres)}</dd>
            </div>
            <div>
              <dt className="text-samar">DPP {pajak.dppPembilang}/{pajak.dppPenyebut}</dt>
              <dd className="tabular-nums">{formatRupiah(h.dpp)}</dd>
            </div>
            <div>
              <dt className="text-samar">PPN {pajak.ppnPersen.toLocaleString("id-ID")}%</dt>
              <dd className="tabular-nums">{formatRupiah(h.ppn)}</dd>
            </div>
            <div>
              <dt className="text-samar">Grand total</dt>
              <dd className="text-isi font-semibold text-aksen tabular-nums">{formatRupiah(h.total)}</dd>
            </div>
          </dl>
        ) : (
          <p className="text-label text-teks-2">Isi persen atau nilai progres untuk melihat nilai tagihan.</p>
        )}
        {lebih && <p className="mt-2 text-label text-bahaya">Melebihi yang bisa ditagih ({formatRupiah(sisa)}).</p>}
      </div>

      {galat && <p role="alert" className="text-label text-bahaya">{galat}</p>}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={!siap || sibuk} className="tombol tombol-utama !min-h-9 !px-3.5 text-label">
          {sibuk ? "Menyimpan…" : "Simpan dan terbitkan dokumen"}
        </button>
        <button type="button" onClick={() => setBuka(false)} className="text-label text-teks-2 hover:text-teks">
          Batal
        </button>
      </div>
    </form>
  );
}

// ---------------------------------------------------------------------
// Unggah arsip
// ---------------------------------------------------------------------


export function UnggahArsip({
  kontrakId,
  invoiceId,
  jenis,
  label = "Unggah dokumen",
  varian = "kedua",
}: {
  kontrakId?: string;
  invoiceId?: string;
  jenis: string[];
  label?: string;
  varian?: "utama" | "kedua";
}) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const [buka, setBuka] = useState(false);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [pilih, setPilih] = useState(jenis[0]);

  async function kirim(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSibuk(true);
    setGalat(null);
    const fd = new FormData(e.currentTarget);
    if (kontrakId) fd.set("kontrakId", kontrakId);
    if (invoiceId) fd.set("invoiceId", invoiceId);
    const res = await fetch("/api/kantor/arsip", { method: "POST", body: fd }).catch(() => null);
    const d = (await res?.json().catch(() => null)) as { ok?: boolean; galat?: string } | null;
    setSibuk(false);
    if (!res?.ok || !d?.ok) return setGalat(d?.galat ?? "Unggah gagal. Coba lagi.");
    form.current?.reset();
    setBuka(false);
    router.refresh();
  }

  if (!buka)
    return (
      <button type="button" onClick={() => setBuka(true)} className={`tombol ${varian === "utama" ? "tombol-utama" : "tombol-kedua"} !min-h-9 !px-3.5 text-label whitespace-nowrap`}>
        {label}
      </button>
    );

  return (
    <form ref={form} onSubmit={kirim} className="w-full space-y-3 rounded-daftar border border-garis p-3 text-left">
      <div className="grid gap-3 sm:grid-cols-2">
        {jenis.length > 1 ? (
          <Isian label="Jenis dokumen">
            <select name="jenis" className={KELAS} value={pilih} onChange={(e) => setPilih(e.target.value)}>
              {jenis.map((j) => (
                <option key={j} value={j}>{JENIS_ARSIP[j] ?? j}</option>
              ))}
            </select>
          </Isian>
        ) : (
          <input type="hidden" name="jenis" value={jenis[0]} />
        )}
        <Isian label={pilih === "faktur_pajak" ? "Nomor seri faktur" : "Nomor dokumen"} opsional>
          <input name="nomor" className={KELAS} placeholder={pilih === "faktur_pajak" ? "04002600523150594" : ""} />
        </Isian>
        <Isian label="Judul" opsional>
          <input name="judul" className={KELAS} placeholder={JENIS_ARSIP[pilih]} />
        </Isian>
        <Isian label="Tanggal dokumen" opsional>
          <input name="tanggal" type="date" className={KELAS} />
        </Isian>
        <Isian label="Berkas PDF, JPG, atau PNG (maks. 15 MB)" lebar>
          <input name="berkas" type="file" required accept="application/pdf,image/jpeg,image/png" className={KELAS_BERKAS} />
        </Isian>
      </div>
      {galat && <p role="alert" className="text-label text-bahaya">{galat}</p>}
      <div className="flex gap-3">
        <button type="submit" disabled={sibuk} className="tombol tombol-utama !min-h-9 !px-3.5 text-label">
          {sibuk ? "Mengunggah…" : "Simpan ke arsip"}
        </button>
        <button type="button" onClick={() => setBuka(false)} className="text-label text-teks-2">
          Batal
        </button>
      </div>
    </form>
  );
}

/** Unggah gambar cap + tanda tangan direktur untuk dokumen terbitan sistem. */
export function UnggahTtd({ ada }: { ada: boolean }) {
  const router = useRouter();
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  return (
    <div className="space-y-2">
      <label className="tombol tombol-kedua !min-h-9 !px-3.5 cursor-pointer text-label">
        {sibuk ? "Mengunggah…" : ada ? "Ganti cap dan tanda tangan" : "Unggah cap dan tanda tangan"}
        <input
          type="file"
          accept="image/png,image/jpeg"
          className="sr-only"
          disabled={sibuk}
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            setSibuk(true);
            setGalat(null);
            const fd = new FormData();
            fd.set("jenis", "ttd");
            fd.set("berkas", f);
            const res = await fetch("/api/kantor/arsip", { method: "POST", body: fd }).catch(() => null);
            const d = (await res?.json().catch(() => null)) as { ok?: boolean; galat?: string } | null;
            setSibuk(false);
            e.target.value = "";
            if (!res?.ok || !d?.ok) return setGalat(d?.galat ?? "Unggah gagal.");
            router.refresh();
          }}
        />
      </label>
      <p className="text-[12px] text-samar">PNG latar transparan paling rapi. Gambar ini ditempel di invoice, surat permohonan, dan kwitansi.</p>
      {galat && <p role="alert" className="text-label text-bahaya">{galat}</p>}
    </div>
  );
}
