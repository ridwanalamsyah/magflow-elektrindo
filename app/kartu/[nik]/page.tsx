import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { LogoNama } from "@/components/logo";
import { buatKlienAnon } from "@/lib/cloudflare/client";
import { formatTanggal } from "@/lib/format";
import { cekBatasLajuPersisten } from "@/lib/server/batas-laju";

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
export const metadata: Metadata = { title: "Verifikasi kartu", robots: { index: false, follow: false } };

export default async function HalamanKartuIdentitas({
  params,
}: {
  params: Promise<{ nik: string }>;
}) {
  const { nik } = await params;
  const ip = (await headers()).get("cf-connecting-ip") ?? "lokal";
  // NIK berurutan; tanpa batas ini daftar karyawan bisa dikumpulkan dengan mencoba satu per satu.
  const boleh = await cekBatasLajuPersisten(`kartu:${ip}`, 20);
  let kode = nik;
  try {
    kode = decodeURIComponent(nik);
  } catch {
    // Alamat rusak diperlakukan sebagai NIK yang tidak dikenal.
  }
  const kartu = boleh ? await ambilKartu(kode) : null;

  return (
    <main className="mx-auto flex min-h-dvh max-w-[480px] flex-col gap-4 bg-latar px-4 py-6">
      <div className="flex items-center justify-between">
        <LogoNama />
        <span className="text-label text-samar">Verifikasi kartu</span>
      </div>

      {!kartu || !kartu.aktif ? (
        <section className="kartu p-5">
          <h1 className="text-isi-lg font-semibold text-teks">{boleh ? "Kartu tidak ditemukan" : "Terlalu banyak pemeriksaan"}</h1>
          <p className="mt-1 text-label text-teks-2">
            {boleh ? `NIK ${kode} tidak terdaftar atau sudah tidak aktif di PT. Magflow Elektrindo Persada.` : "Tunggu 10 menit, lalu pindai kartunya lagi."}
          </p>
        </section>
      ) : (
        <>
          <section className="kartu space-y-2 p-5">
            <span className="inline-block rounded-[6px] bg-[#E8F5EC] px-2.5 py-0.5 text-[12px] font-medium text-baik">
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

      <p className="mt-auto text-center text-label text-samar">
        Ragu dengan kartu ini? Hubungi kantor PT. Magflow Elektrindo Persada lewat{" "}
        <Link href="/kontak" className="text-aksen">
          halaman kontak
        </Link>
        .
      </p>
    </main>
  );
}
