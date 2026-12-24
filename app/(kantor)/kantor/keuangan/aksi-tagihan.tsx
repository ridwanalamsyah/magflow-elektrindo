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
  if (t.batal) return <TombolAksi aksi="tagihan_aktifkan" payload={p} label="Aktifkan lagi" />;
  if (t.status === "lunas") return <TombolAksi aksi="tagihan_mundur" payload={p} label="Batalkan tanda lunas" tahan varian="bahaya" />;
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
        <TombolAksi aksi="termin_hapus" payload={p} label="Hapus" varian="bahaya" tahan />
      </>
    );
  }
  return (
    <>
      <Kelola jenis="tagihan" id={t.id} />
      <TombolAksi aksi="invoice_status" payload={{ ...p, status: "lunas" }} label="Tandai lunas" tahan />
      {(rinci || !t.kontrakId) && <TombolAksi aksi="tagihan_mundur" payload={p} label="Kembalikan ke draf" />}
      <TombolAksi aksi="tagihan_batal" payload={p} label="Batalkan" varian="bahaya" alasan={{ label: "Alasan pembatalan", wajib: true }} />
    </>
  );
}
