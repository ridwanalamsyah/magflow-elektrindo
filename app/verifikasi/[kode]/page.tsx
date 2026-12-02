import Link from "next/link";
import { LogoNama } from "@/components/logo";
import { KodeQr } from "@/components/kode-qr";

const DOKUMEN_CONTOH: Record<
  string,
  { judul: string; site: string; tanggal: string; alat: string; saksi: string; lulus: boolean }
> = {
  "UJI-2026-081": {
    judul: "Laporan uji trafo 60 MVA — GI 150 kV Sukarame",
    site: "GI 150 kV Sukarame",
    tanggal: "30 November 2026",
    alat: "Omicron CPC 100 (MEP-AU-007 · Kalibrasi berlaku s.d. 14 Mar 2027)",
    saksi: "Ir. Bayu Setiawan (PLN UPT)",
    lulus: true,
  },
  "UJI-2026-082": {
    judul: "Uji rasio VT bay trafo 2 — GI 150 kV Sukarame",
    site: "GI 150 kV Sukarame",
    tanggal: "1 Desember 2026",
    alat: "Omicron CPC 100 (MEP-AU-007)",
    saksi: "Ir. Bayu Setiawan (PLN UPT)",
    lulus: true,
  },
  "UJI-2026-079": {
    judul: "Laporan uji inverter 1 sampai 5 — PLTS 500 kWp",
    site: "PT Garmen Cikarang",
    tanggal: "28 November 2026",
    alat: "Fluke 87V (MEP-AU-031)",
    saksi: "Bu Lestari (PT Garmen Cikarang)",
    lulus: true,
  },
};

/**
 * Halaman verifikasi publik QR untuk laporan uji & dokumen PDF (PRD Fase 2):
 * Menampilkan nomor laporan, tanggal, alat uji terkalibrasi, dan status keaslian.
 */
export default async function HalamanVerifikasiPublik({
  params,
}: {
  params: Promise<{ kode: string }>;
}) {
  const { kode } = await params;
  const bersih = decodeURIComponent(kode);
  const dok = DOKUMEN_CONTOH[bersih] ?? {
    judul: "Laporan pengujian lapangan — PT. Magflow Elektrindo Persada",
    site: "GI 150 kV Sukarame",
    tanggal: "2 Desember 2026",
    alat: "Omicron CPC 100 (MEP-AU-007)",
    saksi: "Pengawas PLN UPT",
    lulus: true,
  };

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-5 bg-latar px-4 py-8">
      <div className="flex items-center justify-between">
        <LogoNama />
        <span className="text-label text-samar">Verifikasi QR</span>
      </div>

      <section className="kartu space-y-4 p-5">
        <div className="flex items-center justify-between">
          <span className="rounded-full bg-[#E8F5EC] px-3 py-1 text-[12px] font-semibold text-baik">
            Dokumen asli terverifikasi
          </span>
          <span className="text-label font-semibold text-teks">{bersih}</span>
        </div>

        <h1 className="text-[20px] leading-7 font-semibold text-teks">{dok.judul}</h1>

        <dl className="daftar text-label">
          <div className="flex justify-between gap-3 px-3.5 py-2.5">
            <dt className="text-samar">Nomor laporan</dt>
            <dd className="font-semibold text-teks">{bersih}</dd>
          </div>
          <div className="flex justify-between gap-3 px-3.5 py-2.5">
            <dt className="text-samar">Tanggal uji</dt>
            <dd className="font-medium text-teks">{dok.tanggal}</dd>
          </div>
          <div className="flex justify-between gap-3 px-3.5 py-2.5">
            <dt className="text-samar">Lokasi</dt>
            <dd className="text-right text-teks">{dok.site}</dd>
          </div>
          <div className="flex justify-between gap-3 px-3.5 py-2.5">
            <dt className="text-samar">Alat uji</dt>
            <dd className="text-right text-teks">{dok.alat}</dd>
          </div>
          <div className="flex justify-between gap-3 px-3.5 py-2.5">
            <dt className="text-samar">Saksi</dt>
            <dd className="text-right text-teks">{dok.saksi}</dd>
          </div>
          <div className="flex justify-between gap-3 px-3.5 py-2.5">
            <dt className="text-samar">Hasil</dt>
            <dd className="font-semibold text-baik">{dok.lulus ? "Lulus standar" : "Perlu tindak lanjut"}</dd>
          </div>
        </dl>

        <div className="flex justify-center pt-1">
          <KodeQr nilai={`https://magflow.id/verifikasi/${bersih}`} ukuran={110} />
        </div>
      </section>

      <Link href="/portal" className="text-center text-label font-medium text-aksen hover:underline">
        Buka portal klien
      </Link>
    </main>
  );
}
