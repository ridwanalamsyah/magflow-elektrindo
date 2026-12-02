import Link from "next/link";
import { LogoNama } from "@/components/logo";
import { buatClientServer } from "@/lib/supabase/server";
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

const DEMO_KARTU: Record<string, KartuPublik> = {
  "MEP-0142": {
    nik: "MEP-0142",
    nama: "Andi Saputra",
    jabatan: "Teknisi T&C",
    aktif: true,
    sertifikat: [
      {
        jenis: "AK3 Listrik",
        nomor: "AK3-0002",
        berlaku_sampai: "2027-03-31",
        berlaku: true,
      },
    ],
    proyek_hari_ini: {
      proyek: "Testing dan commissioning GI 150 kV Sukarame",
      kode: "MEP-2026-014",
      klien: "PT PLN (Persero) UIP",
      site: "GI 150 kV Sukarame",
      shift: "pagi",
    },
  },
};

async function ambilKartu(nik: string): Promise<KartuPublik | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key || url.includes("xxxxxxxxxxxx")) {
    return DEMO_KARTU[nik] ?? DEMO_KARTU["MEP-0142"];
  }
  const supabase = await buatClientServer();
  const { data } = await supabase.rpc("kartu_identitas_publik", { p_nik: nik });
  return (data as KartuPublik | null) ?? null;
}

/**
 * Halaman verifikasi QR kartu identitas teknisi untuk petugas gardu / klien.
 * Hanya menampilkan nama, sertifikat aktif, dan proyek hari ini (tanpa data pribadi).
 */
export default async function HalamanKartuIdentitas({
  params,
}: {
  params: Promise<{ nik: string }>;
}) {
  const { nik } = await params;
  const kartu = await ambilKartu(decodeURIComponent(nik));

  return (
    <main className="mx-auto flex min-h-dvh max-w-[480px] flex-col gap-4 bg-latar px-4 py-6">
      <div className="flex items-center justify-between">
        <LogoNama />
        <span className="text-label text-samar">Verifikasi kartu</span>
      </div>

      {!kartu ? (
        <section className="kartu p-5">
          <h1 className="text-isi-lg font-semibold text-teks">Kartu tidak ditemukan</h1>
          <p className="mt-1 text-label text-teks-2">
            NIK {nik} tidak terdaftar atau sudah tidak aktif di PT. Magflow Elektrindo Persada.
          </p>
        </section>
      ) : (
        <>
          <section className="kartu space-y-2 p-5">
            <span className="inline-block rounded-full bg-[#E8F5EC] px-2.5 py-0.5 text-[12px] font-medium text-baik">
              Karyawan aktif
            </span>
            <h1 className="text-[24px] leading-8 font-semibold text-teks">{kartu.nama}</h1>
            <p className="text-isi text-teks-2">
              {kartu.jabatan ?? "Teknisi"} · NIK {kartu.nik}
            </p>
          </section>

          <section>
            <h2 className="mb-1.5 px-1 text-label text-samar">Proyek hari ini</h2>
            <div className="kartu p-4">
              {kartu.proyek_hari_ini ? (
                <div className="space-y-1">
                  <p className="text-isi font-semibold text-teks">{kartu.proyek_hari_ini.site}</p>
                  <p className="text-label text-teks-2">{kartu.proyek_hari_ini.proyek}</p>
                  <p className="text-label text-samar">
                    {kartu.proyek_hari_ini.kode}
                    {kartu.proyek_hari_ini.klien ? ` · ${kartu.proyek_hari_ini.klien}` : ""} · Shift{" "}
                    {kartu.proyek_hari_ini.shift}
                  </p>
                </div>
              ) : (
                <p className="text-label text-samar">Tidak ada penugasan site hari ini.</p>
              )}
            </div>
          </section>

          <section>
            <h2 className="mb-1.5 px-1 text-label text-samar">Sertifikat</h2>
            <div className="daftar">
              {kartu.sertifikat.length === 0 ? (
                <p className="p-4 text-label text-samar">Belum ada sertifikat tercatat.</p>
              ) : (
                kartu.sertifikat.map((s) => (
                  <div
                    key={`${s.jenis}-${s.nomor ?? ""}`}
                    className="flex items-center justify-between gap-3 px-4 py-3.5"
                  >
                    <div>
                      <p className="text-isi font-medium text-teks">{s.jenis}</p>
                      <p className="text-label text-samar">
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
                      className={`shrink-0 text-label font-medium ${
                        s.berlaku ? "text-baik" : "text-bahaya"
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

      <Link href="/akun" className="mt-auto text-center text-label text-aksen">
        Kembali ke aplikasi
      </Link>
    </main>
  );
}
