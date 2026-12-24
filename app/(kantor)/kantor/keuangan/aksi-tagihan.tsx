import Link from "next/link";
import { TombolAksi } from "@/components/kantor/aksi";
import { Kelola } from "@/components/kantor/kelola";

interface Tagihan {
  id: string;
  status: string;
  batal: boolean;
  kontrakId: string | null;
  langsung: boolean;
}

/** Semua tindakan untuk satu tagihan sesuai statusnya. `rinci` menambah tindakan yang jarang dipakai. */
export function AksiTagihan({ t, rinci = false, utama = false }: { t: Tagihan; rinci?: boolean; utama?: boolean }) {
  const p = { id: t.id };
  const hapus = <TombolAksi aksi="termin_hapus" payload={p} label="Hapus" varian="bahaya" tahan />;
  if (t.batal)
    return (
      <>
        <TombolAksi aksi="tagihan_aktifkan" payload={p} label="Aktifkan lagi" />
        {hapus}
      </>
    );
  if (t.status === "lunas")
    return (
      <>
        <TombolAksi aksi="tagihan_mundur" payload={p} label="Batalkan tanda lunas" />
        {/* Ditolak server dengan penjelasan: tanda lunasnya dibatalkan dulu. */}
        <TombolAksi aksi="termin_hapus" payload={p} label="Hapus" varian="bahaya" />
      </>
    );
  if (t.status === "draf") {
    return (
      <>
        {t.kontrakId && !t.langsung ? (
          <Kelola jenis="tagihan" id={t.id} />
        ) : (
          <Link prefetch={false} href={`/kantor/keuangan/invoice?ubah=${t.id}`} className="tombol tombol-kedua !min-h-9 !px-3.5 text-label whitespace-nowrap">
            {t.kontrakId ? "Ubah" : "Lengkapi jadi invoice"}
          </Link>
        )}
        <TombolAksi aksi="invoice_status" payload={{ ...p, status: "terkirim" }} label="Tandai terkirim" varian={utama ? "utama" : "kedua"} />
        {hapus}
      </>
    );
  }
  const jarang = (
    <>
      {(rinci || !t.kontrakId) && <TombolAksi aksi="tagihan_mundur" payload={p} label="Kembalikan ke draf" />}
      <TombolAksi aksi="tagihan_batal" payload={p} label="Batalkan" varian="bahaya" alasan={{ label: "Alasan pembatalan", wajib: true }} />
    </>
  );
  return (
    <>
      <Kelola jenis="tagihan" id={t.id} />
      <TombolAksi aksi="invoice_status" payload={{ ...p, status: "lunas" }} label="Tandai lunas" tahan />
      {hapus}
      {rinci ? (
        jarang
      ) : (
        <details>
          <summary className="tombol tombol-kedua ml-auto !min-h-9 w-fit cursor-pointer list-none !px-3.5 text-label [&::-webkit-details-marker]:hidden">Lainnya</summary>
          <span className="mt-2 flex flex-wrap justify-end gap-2">{jarang}</span>
        </details>
      )}
    </>
  );
}
