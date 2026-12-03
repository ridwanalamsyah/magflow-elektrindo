"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LogoNama } from "@/components/logo";
import { NavBawahHp } from "@/components/nav-bawah-hp";
import { bacaStateFase1, type PesertaSite, type StateFase1 } from "@/lib/fase1/store";
import { ambilDataAbsen, type DataLayarAbsen } from "@/lib/absen/layanan";
import { ambilOffsetJamServer } from "@/lib/lokasi";
import { formatJam, formatTanggal } from "@/lib/format";

/**
 * Layar Main (Beranda HP) mengikuti kanvas hal-02:
 * jam server, cuaca & peringatan hujan petir, sisa jam shift, waktu salat,
 * kartu biru lokasi kerja + absen, 4 pintasan, peta site dengan titik orang yang
 * bisa diketuk, daftar "Perlu kamu kerjakan", dan ringkasan bulanan.
 */
export default function BerandaHp() {
  const [state, setState] = useState<StateFase1 | null>(null);
  const [absen, setAbsen] = useState<DataLayarAbsen | null>(null);
  const [offsetMs, setOffsetMs] = useState(0);
  const [kini, setKini] = useState(() => Date.now());
  const [terpilih, setTerpilih] = useState<PesertaSite | null>(null);
  const [daftarHadirBuka, setDaftarHadirBuka] = useState(false);

  useEffect(() => {
    const muat = () => setState(bacaStateFase1());
    muat();
    void ambilDataAbsen().then(setAbsen);
    void ambilOffsetJamServer().then((r) => setOffsetMs(r.offsetMs));
    const t = setInterval(() => setKini(Date.now()), 15000);
    window.addEventListener("magflow-sync-fase1", muat);
    return () => {
      clearInterval(t);
      window.removeEventListener("magflow-sync-fase1", muat);
    };
  }, []);

  const waktu = new Date(kini + offsetMs);
  const namaAktif = state?.profilAktif?.nama ?? "Teknisi Lapangan";
  const siteAktif = absen?.site.nama ?? state?.profilAktif?.siteNama ?? "Site Aktif";
  const belumDibaca = state?.notifikasi.filter((n) => !n.dibaca).length ?? 0;
  const sudahAbsenList = state?.pesertaSite.filter((p) => p.sudahAbsen) ?? [];
  const belumAbsenList = state?.pesertaSite.filter((p) => !p.sudahAbsen) ?? [];
  const lapSaya = state?.laporanTim[0];

  const areaPeta: { nama: PesertaSite["area"]; label: string }[] = [
    { nama: "Switchyard", label: "Switchyard" },
    { nama: "Ruang kontrol", label: "Ruang kontrol" },
    { nama: "Pos K3", label: "Pos K3" },
  ];

  return (
    <main className="min-h-dvh bg-latar pb-24">
      {/* Header: Logo, lonceng notifikasi, tombol darurat SOS */}
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-garis bg-kartu px-4 py-2.5">
        <LogoNama />
        <div className="flex items-center gap-2">
          <Link
            href="/notifikasi"
            aria-label="Notifikasi"
            className="relative flex h-11 w-11 items-center justify-center rounded-tombol text-teks-2 active:bg-latar"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
            {belumDibaca > 0 && (
              <span className="absolute top-2 right-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-bahaya px-1 text-[10px] font-semibold text-white">
                {belumDibaca}
              </span>
            )}
          </Link>
          <Link
            href="/k3/sos"
            className="flex h-9 items-center rounded-tombol border border-bahaya/40 bg-[#FEF2F2] px-3 text-label font-semibold text-bahaya active:bg-bahaya active:text-white"
          >
            SOS
          </Link>
        </div>
      </header>

      <div className="space-y-4 px-4 pt-4">
        {/* Jam, tanggal, cuaca site */}
        <section className="space-y-1.5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-label text-samar">{formatTanggal(waktu, "Asia/Jakarta")}</p>
              <p className="text-[34px] leading-tight font-semibold tracking-tight text-teks tabular-nums">
                {formatJam(waktu, "Asia/Jakarta")}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[20px] font-semibold text-teks">29°</p>
              <p className="text-label text-samar">Berawan, Sukarame</p>
            </div>
          </div>

          <p className="text-isi font-semibold text-teks">
            {namaAktif} · {siteAktif}
          </p>
          <div className="flex items-center justify-between text-label text-samar">
            <span>Shift 07.30 sampai 16.30</span>
            <span className="shrink-0 text-right">Zuhur 11.45</span>
          </div>
        </section>

        {/* Peringatan cuaca hujan petir */}
        <section className="rounded-daftar border border-peringatan/25 bg-[#FFFBEB] px-3.5 py-2.5 text-label text-teks">
          <p className="font-medium text-peringatan">Waspada cuaca lapangan.</p>
          <p className="text-teks-2">Hentikan pekerjaan di switchyard bila terjadi hujan petir.</p>
        </section>

        {/* Kartu lokasi kerja biru + tombol Absen (hal-02) */}
        <section className="rounded-kartu bg-aksen p-4 text-white">
          <p className="text-[12px] text-white/75">Lokasi kerja hari ini</p>
          <p className="mt-0.5 text-[18px] font-semibold">{siteAktif}</p>
          <p className="text-label text-white/80">Shift 07.30 sampai 16.30</p>
          <p className="mt-2.5 text-label text-white/90">
            Di dalam area kerja, 42 m dari titik pusat
          </p>
          <Link
            href="/absen"
            className="tombol mt-3.5 w-full bg-white text-aksen active:bg-white/90"
          >
            {absen?.sudahMasukHariIni && !absen.sudahPulangHariIni ? "Absen pulang" : "Absen masuk"}
          </Link>
        </section>

        {/* 4 Pintasan cepat: Laporan, TBM, Siap kerja, Pengajuan */}
        <section className="grid grid-cols-4 gap-2">
          {[
            { href: "/laporan", label: "Laporan" },
            { href: "/k3/tbm", label: "TBM" },
            { href: "/k3/jsa", label: "Siap kerja" },
            { href: "/pengajuan", label: "Pengajuan" },
          ].map((p) => (
            <Link
              key={p.href}
              href={p.href}
              className="kartu flex min-h-[68px] flex-col items-center justify-center gap-1.5 px-2 py-2.5 text-center active:bg-latar"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-aksen/10 text-aksen">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                  {p.label === "Laporan" && <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M8 13h8M8 17h5" /></>}
                  {p.label === "TBM" && <><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /></>}
                  {p.label === "Siap kerja" && <><path d="M9 11l3 3L22 4" /><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" /></>}
                  {p.label === "Pengajuan" && <><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></>}
                </svg>
              </span>
              <span className="text-[12px] font-medium text-teks">{p.label}</span>
            </Link>
          ))}
        </section>

        {/* Peta site: titik tiap orang yang sudah absen bisa diketuk (PRD 1.3) */}
        <section className="kartu space-y-3 p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-isi font-semibold text-teks">Di site hari ini</h2>
            <span className="text-label font-medium text-aksen">
              {sudahAbsenList.length} dari {state?.pesertaSite.length ?? 14} sudah absen
            </span>
          </div>

          <div className="grid grid-cols-5 gap-2">
            {/* Switchyard (kiri, 3 kolom) */}
            {areaPeta.slice(0, 1).map((a) => {
              const orang = sudahAbsenList.filter((p) => p.area === a.nama);
              return (
                <div
                  key={a.nama}
                  className="relative col-span-3 h-[126px] rounded-daftar border border-garis bg-latar/70 p-2"
                >
                  <div className="flex items-center justify-between text-[11px] text-samar">
                    <span>{a.label}</span>
                    <span>{orang.length}</span>
                  </div>
                  {orang.map((p) => {
                    const aktif = terpilih?.id === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setTerpilih(p)}
                        aria-label={`${p.nama}, masuk ${p.jamMasuk}`}
                        style={{ left: `${p.x}%`, top: `${p.y}%` }}
                        className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full p-2 ${
                          aktif ? "bg-aksen/20" : ""
                        }`}
                      >
                        <span
                          className={`block h-2.5 w-2.5 rounded-full ${
                            aktif ? "bg-aksen ring-2 ring-white" : "bg-aksen/80"
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
              );
            })}

            {/* Ruang kontrol & Pos K3 (kanan, 2 kolom bertumpuk) */}
            <div className="col-span-2 flex flex-col gap-2">
              {areaPeta.slice(1).map((a) => {
                const orang = sudahAbsenList.filter((p) => p.area === a.nama);
                return (
                  <div
                    key={a.nama}
                    className="relative h-[59px] rounded-daftar border border-garis bg-latar/70 p-2"
                  >
                    <div className="flex items-center justify-between text-[11px] text-samar">
                      <span>{a.label}</span>
                      <span>{orang.length}</span>
                    </div>
                    {orang.map((p) => {
                      const aktif = terpilih?.id === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setTerpilih(p)}
                          aria-label={`${p.nama}, masuk ${p.jamMasuk}`}
                          style={{ left: `${p.x}%`, top: `${p.y}%` }}
                          className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full p-2 ${
                            aktif ? "bg-aksen/20" : ""
                          }`}
                        >
                          <span
                            className={`block h-2.5 w-2.5 rounded-full ${
                              aktif ? "bg-aksen ring-2 ring-white" : "bg-aksen/80"
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Info orang terpilih saat titik diketuk */}
          {terpilih ? (
            <div className="flex items-center justify-between rounded-tombol bg-latar px-3 py-2 text-label">
              <div>
                <p className="font-semibold text-teks">{terpilih.nama}</p>
                <p className="text-samar">
                  {terpilih.jabatan} · {terpilih.area} · Masuk {terpilih.jamMasuk} WIB
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTerpilih(null)}
                className="px-2 text-samar"
              >
                Tutup
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2 text-label text-samar">
              <span>
                Belum absen: {belumAbsenList.map((b) => b.namaPendek).join(", ")}. Ketuk titik untuk
                nama.
              </span>
              <button
                type="button"
                onClick={() => setDaftarHadirBuka((v) => !v)}
                className="shrink-0 font-medium text-aksen"
              >
                {daftarHadirBuka ? "Tutup" : "Daftar hadir"}
              </button>
            </div>
          )}

          {daftarHadirBuka && (
            <div className="daftar text-label">
              {(state?.pesertaSite ?? []).map((p) => (
                <div key={p.id} className="flex items-center justify-between px-3 py-2">
                  <div>
                    <p className="font-medium text-teks">{p.nama}</p>
                    <p className="text-samar">{p.area}</p>
                  </div>
                  <span className={p.sudahAbsen ? "font-medium text-baik" : "text-samar"}>
                    {p.sudahAbsen ? `Masuk ${p.jamMasuk}` : "Belum absen"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Perlu kamu kerjakan */}
        <section className="space-y-1.5">
          <h2 className="px-1 text-isi font-semibold text-teks">Perlu kamu kerjakan</h2>
          <div className="daftar">
            <Link
              href="/laporan"
              className="flex min-h-[54px] items-center justify-between gap-3 px-4 py-3 active:bg-latar"
            >
              <div>
                <p className="text-isi font-medium text-teks">Laporan harian</p>
                <p
                  className={`text-label ${
                    lapSaya?.status === "dikembalikan" ? "text-bahaya" : "text-peringatan"
                  }`}
                >
                  {lapSaya?.status === "dikembalikan"
                    ? `Dikembalikan site lead: ${lapSaya.alasanPengembalian}`
                    : "Batas hari ini 16.30"}
                </p>
              </div>
              <span className="text-samar">›</span>
            </Link>

            <Link
              href="/k3/jsa"
              className="flex min-h-[54px] items-center justify-between gap-3 px-4 py-3 active:bg-latar"
            >
              <div>
                <p className="text-isi font-medium text-teks">Fit to work sebelum TBM</p>
                <p className="text-label text-samar">
                  {state?.fitToWorkHariIni ? "Sudah diisi hari ini" : "4 pertanyaan, 2 menit"}
                </p>
              </div>
              <span className="text-samar">›</span>
            </Link>

            <Link
              href="/akun"
              className="flex min-h-[54px] items-center justify-between gap-3 px-4 py-3 active:bg-latar"
            >
              <div>
                <p className="text-isi font-medium text-teks">Slip gaji November terbit</p>
                <p className="text-label text-samar">Ketuk untuk melihat dengan PIN</p>
              </div>
              <span className="text-samar">›</span>
            </Link>
          </div>
        </section>

        {/* Ringkasan angka bulan ini */}
        <section className="kartu grid grid-cols-3 divide-x divide-garis py-3.5 text-center">
          <div>
            <p className="text-[20px] font-semibold text-teks">20</p>
            <p className="text-[12px] text-samar">hari masuk Nov</p>
          </div>
          <div>
            <p className="text-[20px] font-semibold text-teks">18 jam</p>
            <p className="text-[12px] text-samar">lembur Nov</p>
          </div>
          <div>
            <p className="text-[20px] font-semibold text-teks">8 hari</p>
            <p className="text-[12px] text-samar">sisa cuti</p>
          </div>
        </section>
      </div>

      <NavBawahHp />
    </main>
  );
}
