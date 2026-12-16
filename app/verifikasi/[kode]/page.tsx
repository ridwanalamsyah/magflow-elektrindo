import Link from "next/link";
import { LogoNama } from "@/components/logo";
import { KodeQr } from "@/components/kode-qr";
import { TombolCetakSertifikat } from "@/components/tombol-cetak";
import { buatKlienAdmin } from "@/lib/cloudflare/client";
import { urlDasarSitus } from "@/lib/cloudflare/env";

export const dynamic = "force-dynamic";

interface DataVerifikasi {
  kode: string;
  judul: string;
  site: string;
  tanggal: string;
  alat: string;
  saksi: string;
  lulus: boolean;
}

async function cariRekamUjiNyata(kode: string): Promise<DataVerifikasi | null> {
  let admin;
  try {
    admin = await buatKlienAdmin();
  } catch {
    return null;
  }

  const { data } = await admin
    .from("test_records")
    .select("kode_verif, judul, alat_ukur, saksi_klien, lulus, tanggal, sites(nama)")
    .eq("kode_verif", kode)
    .maybeSingle();

  if (!data) return null;

  const siteRel = data.sites as { nama?: string } | { nama?: string }[] | null;
  const siteNama = Array.isArray(siteRel) ? siteRel[0]?.nama : siteRel?.nama;
  const tanggalTeks = data.tanggal
    ? new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric" }).format(
        new Date(data.tanggal as string),
      )
    : "-";

  return {
    kode: data.kode_verif as string,
    judul: data.judul as string,
    site: siteNama ?? "PT. Magflow Elektrindo Persada",
    tanggal: tanggalTeks,
    alat: (data.alat_ukur as string | null) ?? "-",
    saksi: (data.saksi_klien as string | null) ?? "-",
    lulus: Boolean(data.lulus),
  };
}

/**
 * Halaman verifikasi publik QR untuk laporan uji & dokumen PDF (PRD Fase 2):
 * Membaca langsung dari tabel test_records di Cloudflare D1 (tanpa data palsu).
 */
export default async function HalamanVerifikasiPublik({
  params,
}: {
  params: Promise<{ kode: string }>;
}) {
  const { kode } = await params;
  const bersih = decodeURIComponent(kode).trim();
  const dok = await cariRekamUjiNyata(bersih);
  const siteBase = urlDasarSitus();

  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col gap-5 bg-[#F4F2ED] px-4 py-10">
      <div className="flex items-center justify-between border-b border-[#111111]/14 pb-4">
        <Link href="/">
          <LogoNama />
        </Link>
        <span className="font-mono text-[11px] tracking-wider text-[#6E6E68] uppercase">
          QR LEDGER
        </span>
      </div>

      {!dok ? (
        <section className="space-y-3 border border-[#111111]/18 bg-white p-6">
          <span className="inline-block border border-bahaya/30 bg-[#FEF2F2] px-2.5 py-1 font-mono text-[11px] font-semibold text-bahaya uppercase">
            Dokumen tidak ditemukan
          </span>
          <h1 className="text-[20px] leading-7 font-semibold text-[#111111]">
            Kode {bersih} belum terdaftar pada catatan pengujian resmi
          </h1>
          <p className="text-label text-[#444440]">
            Pastikan kode QR berasal dari dokumen resmi PT. Magflow Elektrindo Persada. Hubungi tim
            komisioning bila diperlukan konfirmasi manual.
          </p>
        </section>
      ) : (
        <section className="space-y-5 border border-[#111111]/18 bg-white p-6">
          <div className="flex items-center justify-between gap-2 border-b border-[#111111]/12 pb-3.5">
            <span className="bg-[#111111] px-2.5 py-1 font-mono text-[11px] font-medium text-white uppercase">
              ✓ Dokumen asli terverifikasi
            </span>
            <span className="font-mono text-[12px] font-semibold text-[#111111]">{dok.kode}</span>
          </div>

          <h1 className="text-[21px] leading-7 font-semibold text-[#111111]">{dok.judul}</h1>

          <dl className="divide-y divide-[#111111]/12 border border-[#111111]/15 bg-[#FAFAFA] text-label">
            <div className="flex items-start justify-between gap-4 px-4 py-3">
              <dt className="shrink-0 whitespace-nowrap text-[#6E6E68]">Nomor laporan</dt>
              <dd className="text-right font-mono font-semibold text-[#111111]">{dok.kode}</dd>
            </div>
            <div className="flex items-start justify-between gap-4 px-4 py-3">
              <dt className="shrink-0 whitespace-nowrap text-[#6E6E68]">Tanggal uji</dt>
              <dd className="text-right font-medium text-[#111111]">{dok.tanggal}</dd>
            </div>
            <div className="flex items-start justify-between gap-4 px-4 py-3">
              <dt className="shrink-0 whitespace-nowrap text-[#6E6E68]">Lokasi</dt>
              <dd className="text-right text-[#111111]">{dok.site}</dd>
            </div>
            <div className="flex items-start justify-between gap-4 px-4 py-3">
              <dt className="shrink-0 whitespace-nowrap text-[#6E6E68]">Alat uji</dt>
              <dd className="text-right text-[#111111]">{dok.alat}</dd>
            </div>
            <div className="flex items-start justify-between gap-4 px-4 py-3">
              <dt className="shrink-0 whitespace-nowrap text-[#6E6E68]">Saksi</dt>
              <dd className="text-right text-[#111111]">{dok.saksi}</dd>
            </div>
            <div className="flex items-start justify-between gap-4 px-4 py-3">
              <dt className="shrink-0 whitespace-nowrap text-[#6E6E68]">Hasil</dt>
              <dd className={`text-right font-semibold ${dok.lulus ? "text-baik" : "text-bahaya"}`}>
                {dok.lulus ? "Lulus standar" : "Perlu tindak lanjut"}
              </dd>
            </div>
          </dl>

          <div className="flex justify-center pt-1">
            <KodeQr
              nilai={`${siteBase}/verifikasi/${dok.kode}`}
              ukuran={112}
            />
          </div>

          <TombolCetakSertifikat kode={dok.kode} />
        </section>
      )}

      <div className="flex items-center justify-between border-t border-[#111111]/14 pt-4 text-label font-medium text-[#111111] print:hidden">
        <Link href="/#verifikasi" className="hover:underline">
          ← Cek laporan uji lain
        </Link>
        <Link href="/portal-masuk" className="hover:underline">
          Masuk Portal →
        </Link>
      </div>
    </main>
  );
}
