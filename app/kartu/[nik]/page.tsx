import Link from "next/link";
import { MagflowBrandLockup } from "@/components/logo";
import { buatKlienAnon } from "@/lib/cloudflare/client";
import { formatTanggal } from "@/lib/format";

interface KartuPublik {
  nik: string;
  nama: string;
  jabatan: string | null;
  aktif: boolean;
  sertifikat: {
    jenis: string;
    nomor: string | null;
    berlaku_sampai: string | null;
    berlaku: boolean;
  }[];
  proyek_hari_ini: {
    proyek: string;
    kode: string;
    klien: string | null;
    site: string;
    shift: string;
  } | null;
}

async function ambilKartu(nik: string): Promise<KartuPublik | null> {
  if (!/^[A-Za-z0-9-]{3,32}$/.test(nik)) return null;
  try {
    const db = await buatKlienAnon();
    const { data } = await db.rpc("kartu_identitas_publik", { p_nik: nik });
    return (data as KartuPublik | null) ?? null;
  } catch {
    return null;
  }
}

/**
 * Halaman verifikasi QR kartu identitas teknisi untuk petugas gardu / klien.
 * Hanya menampilkan nama, sertifikat aktif, dan proyek hari ini (tanpa data pribadi).
 */
export const dynamic = "force-dynamic";

export default async function HalamanKartuIdentitas({
  params,
}: {
  params: Promise<{ nik: string }>;
}) {
  const { nik } = await params;
  const kartu = await ambilKartu(decodeURIComponent(nik));

  return (
    <div className="flex min-h-dvh flex-col bg-[#F4F6FA] text-[#0B192F]">
      <header className="border-b border-white/12 bg-[#0B1A33] text-white">
        <div className="mx-auto flex h-[58px] max-w-2xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="inline-flex min-h-[44px] items-center">
            <MagflowBrandLockup mode="navy-surface" size="header" />
          </Link>
          <span className="border border-[#8AB8FF]/35 bg-[#15499A]/35 px-2.5 py-1 text-[11px] font-semibold tracking-wider text-[#8AB8FF] uppercase">
            Identitas Personel
          </span>
        </div>
      </header>

      <main className="animasi-masuk mx-auto flex w-full max-w-[520px] flex-1 flex-col gap-5 px-4 py-8 sm:py-10">
        {!kartu || !kartu.aktif ? (
          <section className="space-y-2.5 border border-[#15499A]/20 bg-white p-6">
            <span className="inline-block border border-bahaya/30 bg-[#FEF2F2] px-2.5 py-1 text-[11px] font-semibold tracking-wide text-bahaya uppercase">
              Personel tidak terdaftar
            </span>
            <h1 className="text-[20px] leading-7 font-semibold text-[#0B192F]">
              Kartu identitas tidak aktif
            </h1>
            <p className="text-label leading-relaxed text-[#243247]">
              NIK <span className="font-mono font-semibold tabular-nums">{nik}</span> tidak terdaftar
              atau sudah tidak aktif di PT. Magflow Elektrindo Persada.
            </p>
          </section>
        ) : (
          <>
            <section className="border border-[#15499A]/22 bg-white p-6 shadow-[0_16px_40px_-24px_rgba(11,26,51,0.22)]">
              <div className="flex items-center justify-between gap-2 border-b border-[#15499A]/14 pb-3.5">
                <span className="inline-flex items-center gap-1.5 bg-[#E8F5EC] px-2.5 py-1 text-[11.5px] font-semibold text-baik uppercase">
                  <span className="size-1.5 bg-baik" aria-hidden="true" />
                  Personel Aktif Terverifikasi
                </span>
                <span className="font-mono text-[12.5px] font-semibold text-[#15499A] tabular-nums">
                  {kartu.nik}
                </span>
              </div>
              <h1 className="mt-4 text-[24px] leading-8 font-semibold text-[#0B192F]">
                {kartu.nama}
              </h1>
              <p className="mt-1 text-isi text-[#243247]">
                {kartu.jabatan ?? "Teknisi Lapangan"} · PT. Magflow Elektrindo Persada
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-[12px] font-semibold tracking-wider text-[#15499A] uppercase">
                Penugasan Site Hari Ini
              </h2>
              <div className="border border-[#15499A]/18 bg-white p-5">
                {kartu.proyek_hari_ini ? (
                  <div className="space-y-1">
                    <p className="text-isi font-semibold text-[#0B192F]">
                      {kartu.proyek_hari_ini.site}
                    </p>
                    <p className="text-label text-[#243247]">{kartu.proyek_hari_ini.proyek}</p>
                    <p className="pt-1 font-mono text-[12px] text-[#475569] tabular-nums">
                      {kartu.proyek_hari_ini.kode}
                      {kartu.proyek_hari_ini.klien ? ` · ${kartu.proyek_hari_ini.klien}` : ""} ·
                      Shift {kartu.proyek_hari_ini.shift}
                    </p>
                  </div>
                ) : (
                  <p className="text-label text-[#475569]">Tidak ada penugasan gardu/site hari ini.</p>
                )}
              </div>
            </section>

            <section className="space-y-2">
              <h2 className="text-[12px] font-semibold tracking-wider text-[#15499A] uppercase">
                Sertifikasi Kompetensi &amp; K3
              </h2>
              <div className="divide-y divide-[#15499A]/12 border border-[#15499A]/18 bg-white">
                {kartu.sertifikat.length === 0 ? (
                  <p className="p-5 text-label text-[#475569]">Belum ada sertifikat tercatat.</p>
                ) : (
                  kartu.sertifikat.map((s) => (
                    <div
                      key={`${s.jenis}-${s.nomor ?? ""}`}
                      className="flex items-center justify-between gap-3 px-5 py-3.5"
                    >
                      <div>
                        <p className="text-isi font-medium text-[#0B192F]">{s.jenis}</p>
                        <p className="text-label text-[#475569] tabular-nums">
                          {s.nomor ? `No. ${s.nomor}` : "Terdaftar"}
                          {s.berlaku_sampai
                            ? ` · s.d. ${formatTanggal(s.berlaku_sampai, "Asia/Jakarta", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              })}`
                            : ""}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 px-2.5 py-0.5 text-[12px] font-semibold ${
                          s.berlaku ? "bg-[#E8F5EC] text-baik" : "bg-[#FEF2F2] text-bahaya"
                        }`}
                      >
                        {s.berlaku ? "Berlaku" : "Kedaluwarsa"}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </section>
          </>
        )}

        <p className="mt-auto border-t border-[#15499A]/14 pt-4 text-center text-label text-[#475569]">
          Konfirmasi penugasan personel dapat dihubungi melalui{" "}
          <Link href="/kontak" className="font-medium text-[#15499A] hover:underline">
            kantor pusat PT. Magflow Elektrindo Persada
          </Link>
          .
        </p>
      </main>
    </div>
  );
}
