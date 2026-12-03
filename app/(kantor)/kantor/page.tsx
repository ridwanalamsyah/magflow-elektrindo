"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  bacaStateFase1,
  ubahStateFase1,
  type AntreanKantorItem,
  type StateFase1,
} from "@/lib/fase1/store";
import { kirimMutasiDb } from "@/lib/db-mutasi";

/** Layar A-Admin (Hari ini — antrean tindakan kantor) mengikuti kanvas hal-10. */
export default function HariIniKantor() {
  const [state, setState] = useState<StateFase1 | null>(null);
  const [waktuTeks, setWaktuTeks] = useState("");

  useEffect(() => {
    const muat = () => setState(bacaStateFase1());
    muat();
    const perbaruiJam = () => {
      const now = new Date();
      const tgl = new Intl.DateTimeFormat("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
        timeZone: "Asia/Jakarta",
      }).format(now);
      const jam = new Intl.DateTimeFormat("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Asia/Jakarta",
      }).format(now);
      setWaktuTeks(`${tgl}, ${jam} WIB`);
    };
    perbaruiJam();
    const t = setInterval(perbaruiJam, 30_000);
    window.addEventListener("magflow-sync-fase1", muat);
    return () => {
      clearInterval(t);
      window.removeEventListener("magflow-sync-fase1", muat);
    };
  }, []);

  if (!state) return null;

  const aktif = state.antreanKantor.filter((a) => !a.selesai);
  const selesai = state.antreanKantor.filter((a) => a.selesai);
  const sites = state.sitesRingkas ?? [];
  const namaAktor = state.profilAktif?.nama ?? "Staf Kantor";

  function selesaikan(item: AntreanKantorItem, labelAksi: string) {
    const baru = ubahStateFase1((s) => ({
      ...s,
      antreanKantor: s.antreanKantor.map((a) =>
        a.id === item.id ? { ...a, selesai: true, hasil: labelAksi } : a,
      ),
      riwayatAudit: [
        {
          id: `au-${Date.now()}`,
          judul: `${namaAktor} (${labelAksi}): ${item.judul}`,
          waktu: "Baru saja",
        },
        ...s.riwayatAudit,
      ],
    }));
    setState(baru);
    if (item.jenis === "luar_area" || item.jenis === "kasbon") {
      void kirimMutasiDb("pengajuan_putuskan", {
        id: item.id,
        objek: item.jenis === "luar_area" ? "attendance" : "requests",
        keputusan: labelAksi.toLowerCase().includes("tolak") ? "ditolak" : "disetujui",
        catatan: labelAksi,
      });
    }
  }

  return (
    <main className="grid gap-6 lg:grid-cols-12">
      {/* Kolom kiri: Antrean tindakan hari ini */}
      <section className="space-y-4 lg:col-span-8">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="text-judul font-semibold text-teks">
            Perlu tindakan, {aktif.length} hal
          </h1>
          <span className="text-label text-samar">{waktuTeks}</span>
        </div>

        {aktif.length === 0 ? (
          <div className="kartu p-8 text-center">
            <p className="text-isi-lg font-semibold text-baik">Semua antrean hari ini selesai</p>
            <p className="mt-1 text-label text-samar">
              Seluruh keputusan telah tercatat di riwayat persetujuan dan audit log.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {aktif.map((item) => {
              const sos = item.jenis === "sos";
              return (
                <article
                  key={item.id}
                  className={`kartu flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center ${
                    sos ? "border-bahaya/60 ring-1 ring-bahaya/20" : ""
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    <span
                      className={`mt-0.5 inline-flex min-w-[78px] shrink-0 items-center justify-center rounded-tombol px-2.5 py-1.5 text-[12px] font-semibold ${
                        sos ? "bg-bahaya text-white" : "bg-latar text-teks-2"
                      }`}
                    >
                      {item.tag}
                    </span>
                    <div>
                      <h2 className="text-isi font-semibold text-teks">{item.judul}</h2>
                      <p className="mt-0.5 text-label text-teks-2">{item.deskripsi}</p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2 sm:justify-end">
                    <button
                      type="button"
                      onClick={() => selesaikan(item, item.aksiUtama)}
                      className={`inline-flex min-h-[40px] items-center justify-center rounded-tombol px-4 text-label font-medium text-white ${
                        sos ? "bg-bahaya" : "bg-aksen"
                      }`}
                    >
                      {item.aksiUtama}
                    </button>
                    {item.aksiKedua && (
                      <button
                        type="button"
                        onClick={() => selesaikan(item, item.aksiKedua!)}
                        className="inline-flex min-h-[40px] items-center justify-center rounded-tombol px-3 text-label font-medium text-teks-2 hover:bg-latar"
                      >
                        {item.aksiKedua}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {selesai.length > 0 && (
          <section className="space-y-2 pt-2">
            <h2 className="text-label text-samar">Sudah ditangani hari ini ({selesai.length})</h2>
            <div className="daftar">
              {selesai.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 px-4 py-3 text-label"
                >
                  <span className="text-teks-2">{item.judul}</span>
                  <span className="font-medium text-baik">{item.hasil}</span>
                </div>
              ))}
            </div>
          </section>
        )}
      </section>

      {/* Kolom kanan: Site hari ini & pintasan payroll */}
      <aside className="space-y-4 lg:col-span-4">
        <div className="kartu space-y-4 p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-isi font-semibold text-teks">Site hari ini</h2>
            <Link href="/kantor/tim" className="text-label font-medium text-aksen hover:underline">
              Tim & sertifikat
            </Link>
          </div>

          <div className="space-y-3.5">
            {sites.length === 0 ? (
              <p className="text-label text-samar">Memuat ringkasan kehadiran site...</p>
            ) : (
              sites.map((site) => {
                const warna =
                  site.tingkat === "bahaya"
                    ? "text-bahaya"
                    : site.tingkat === "baik"
                      ? "text-baik"
                      : "text-peringatan";
                const bar = site.tingkat === "baik" ? "bg-baik" : "bg-aksen";
                const pct = site.total > 0 ? Math.min(100, (site.hadir / site.total) * 100) : 0;
                return (
                  <div key={site.id} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-isi font-medium text-teks">{site.nama}</p>
                      <span className={`text-[12px] font-medium ${warna}`}>{site.status}</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-latar">
                      <div className={`h-full rounded-full ${bar}`} style={{ width: `${pct}%` }} />
                    </div>
                    <p className="text-[12px] text-samar">
                      {site.hadir} dari {site.total} masuk
                    </p>
                  </div>
                );
              })
            )}
          </div>

          <Link href="/kantor/payroll" className="tombol tombol-kedua w-full text-label">
            Rekap payroll bulan ini
          </Link>
        </div>
      </aside>
    </main>
  );
}
