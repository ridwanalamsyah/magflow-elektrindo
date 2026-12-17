import Link from "next/link";
import { MagflowBrandLockup } from "@/components/logo";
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
 * Membaca langsung dari tabel test_records di Cloudflare SQLite DO (tanpa data palsu).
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
    <div className="flex min-h-dvh flex-col bg-[#F4F6FA] text-[#0B192F]">
      <header className="border-b border-white/12 bg-[#0B1A33] text-white print:hidden">
        <div className="mx-auto flex h-[58px] max-w-3xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="inline-flex min-h-[44px] items-center">
            <MagflowBrandLockup mode="navy-surface" size="header" />
          </Link>
          <span className="border border-[#8AB8FF]/35 bg-[#15499A]/35 px-2.5 py-1 text-[11px] font-semibold tracking-wider text-[#8AB8FF] uppercase">
            Sertifikat Uji QR
          </span>
        </div>
      </header>

      <main className="animasi-masuk mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-4 py-8 sm:py-12">
        {!dok ? (
          <section className="space-y-3 border border-[#15499A]/20 bg-white p-6 sm:p-8">
            <span className="inline-block border border-bahaya/30 bg-[#FEF2F2] px-2.5 py-1 text-[11px] font-semibold tracking-wide text-bahaya uppercase">
              Dokumen tidak ditemukan
            </span>
            <h1 className="text-[21px] leading-7 font-semibold text-[#0B192F]">
              Kode {bersih} belum terdaftar pada arsip pengujian resmi
            </h1>
            <p className="text-label leading-relaxed text-[#243247]">
              Pastikan kode QR berasal dari lembar hasil uji resmi PT. Magflow Elektrindo Persada.
              Hubungi tim komisioning bila diperlukan pemeriksaan manual.
            </p>
          </section>
        ) : (
          <section className="space-y-6 border border-[#15499A]/22 bg-white p-6 shadow-[0_16px_40px_-24px_rgba(11,26,51,0.22)] sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#15499A]/14 pb-4">
              <span className="inline-flex items-center gap-1.5 bg-[#15499A] px-3 py-1 text-[11.5px] font-semibold tracking-wide text-white uppercase">
                <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                  <path d="M3 8.5l3.2 3.2L13 4.8" />
                </svg>
                Dokumen asli terverifikasi
              </span>
              <span className="font-mono text-[12.5px] font-semibold text-[#15499A] tabular-nums">
                {dok.kode}
              </span>
            </div>

            <h1 className="text-[22px] leading-7 font-semibold text-[#0B192F]">{dok.judul}</h1>

            <dl className="divide-y divide-[#15499A]/12 border border-[#15499A]/16 bg-[#F8FAFD] text-label">
              <div className="flex items-start justify-between gap-4 px-4 py-3">
                <dt className="shrink-0 whitespace-nowrap text-[#475569]">Nomor laporan</dt>
                <dd className="text-right font-mono font-semibold text-[#0B192F] tabular-nums">
                  {dok.kode}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-4 px-4 py-3">
                <dt className="shrink-0 whitespace-nowrap text-[#475569]">Tanggal uji</dt>
                <dd className="text-right font-medium text-[#0B192F] tabular-nums">{dok.tanggal}</dd>
              </div>
              <div className="flex items-start justify-between gap-4 px-4 py-3">
                <dt className="shrink-0 whitespace-nowrap text-[#475569]">Lokasi gardu / site</dt>
                <dd className="text-right text-[#0B192F]">{dok.site}</dd>
              </div>
              <div className="flex items-start justify-between gap-4 px-4 py-3">
                <dt className="shrink-0 whitespace-nowrap text-[#475569]">Instrumen uji</dt>
                <dd className="text-right text-[#0B192F]">{dok.alat}</dd>
              </div>
              <div className="flex items-start justify-between gap-4 px-4 py-3">
                <dt className="shrink-0 whitespace-nowrap text-[#475569]">Saksi lapangan</dt>
                <dd className="text-right text-[#0B192F]">{dok.saksi}</dd>
              </div>
              <div className="flex items-start justify-between gap-4 px-4 py-3">
                <dt className="shrink-0 whitespace-nowrap text-[#475569]">Status hasil</dt>
                <dd className={`text-right font-semibold ${dok.lulus ? "text-baik" : "text-bahaya"}`}>
                  {dok.lulus ? "Lulus standar IEC / SPLN" : "Perlu tindak lanjut"}
                </dd>
              </div>
            </dl>

            <div className="flex justify-center border border-[#15499A]/12 bg-[#F6F5F0] py-4">
              <KodeQr nilai={`${siteBase}/verifikasi/${dok.kode}`} ukuran={116} />
            </div>

            <TombolCetakSertifikat kode={dok.kode} />
          </section>
        )}

        <div className="mt-auto flex items-center justify-between border-t border-[#15499A]/16 pt-4 text-label font-medium text-[#15499A] print:hidden">
          <Link href="/#verifikasi" className="inline-flex min-h-[40px] items-center hover:text-[#0B1A33]">
            ← Cek nomor laporan lain
          </Link>
          <Link href="/portal-masuk" className="inline-flex min-h-[40px] items-center hover:text-[#0B1A33]">
            Masuk Portal →
          </Link>
        </div>
      </main>
    </div>
  );
}
