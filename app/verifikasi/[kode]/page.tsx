import { createClient } from "@supabase/supabase-js";
import Link from "next/link";
import { LogoNama } from "@/components/logo";
import { KodeQr } from "@/components/kode-qr";
import { TombolCetakSertifikat } from "@/components/tombol-cetak";

export const dynamic = "force-dynamic";

interface DataVerifikasi {
  kode: string;
  judul: string;
  site: string;
  tanggal: string;
  alat: string;
  saksi: string;
  lulus: boolean;
  sumber: "supabase";
}

async function cariRekamUjiNyata(kode: string): Promise<DataVerifikasi | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;

  const admin = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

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
    sumber: "supabase",
  };
}

/**
 * Halaman verifikasi publik QR untuk laporan uji & dokumen PDF (PRD Fase 2):
 * Membaca langsung dari tabel public.test_records di Supabase PostgreSQL (tanpa data palsu).
 */
export default async function HalamanVerifikasiPublik({
  params,
}: {
  params: Promise<{ kode: string }>;
}) {
  const { kode } = await params;
  const bersih = decodeURIComponent(kode).trim();
  const dok = await cariRekamUjiNyata(bersih);

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-5 bg-latar px-4 py-8">
      <div className="flex items-center justify-between">
        <LogoNama />
        <span className="text-label text-samar">Verifikasi QR</span>
      </div>

      {!dok ? (
        <section className="kartu space-y-3 p-5">
          <span className="inline-block rounded-full bg-[#FEF2F2] px-3 py-1 text-[12px] font-semibold text-bahaya">
            Dokumen tidak ditemukan
          </span>
          <h1 className="text-[20px] leading-7 font-semibold text-teks">
            Kode {bersih} belum terdaftar pada catatan pengujian resmi
          </h1>
          <p className="text-label text-teks-2">
            Pastikan kode QR berasal dari dokumen resmi PT. Magflow Elektrindo Persada. Hubungi tim
            komisioning bila diperlukan konfirmasi manual.
          </p>
        </section>
      ) : (
        <section className="kartu space-y-4 p-5">
          <div className="flex items-center justify-between">
            <span className="rounded-full bg-[#E8F5EC] px-3 py-1 text-[12px] font-semibold text-baik">
              Dokumen asli terverifikasi
            </span>
            <span className="text-label font-semibold text-teks">{dok.kode}</span>
          </div>

          <h1 className="text-[20px] leading-7 font-semibold text-teks">{dok.judul}</h1>

          <dl className="daftar text-label">
            <div className="flex justify-between gap-3 px-3.5 py-2.5">
              <dt className="text-samar">Nomor laporan</dt>
              <dd className="font-semibold text-teks">{dok.kode}</dd>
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
              <dd className={`font-semibold ${dok.lulus ? "text-baik" : "text-bahaya"}`}>
                {dok.lulus ? "Lulus standar" : "Perlu tindak lanjut"}
              </dd>
            </div>
          </dl>

          <div className="flex justify-center pt-1">
            <KodeQr nilai={`https://magflow-elektrindo.vercel.app/verifikasi/${dok.kode}`} ukuran={110} />
          </div>

          <TombolCetakSertifikat kode={dok.kode} />
        </section>
      )}

      <div className="flex items-center justify-center gap-5 text-label font-medium text-aksen print:hidden">
        <Link href="/tc" className="hover:underline">
          ← Cek laporan uji lain
        </Link>
        <Link href="/portal-masuk" className="hover:underline">
          Masuk Portal
        </Link>
      </div>
    </main>
  );
}
