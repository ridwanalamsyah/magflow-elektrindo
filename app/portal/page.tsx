"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { KanvasTtd } from "@/components/kanvas-ttd";
import { OdometerAngka, ProgresMiring } from "@/components/ui-moments";
import { bacaState23, sinkronDariServer23, ubahState23, type StateFase23 } from "@/lib/fase23/store";

/** Layar W-Klien (Portal klien: progres, tanda tangan BAST, dokumen QR, tiket gangguan) — hal-24. */
export default function PortalKlien() {
  const router = useRouter();
  const [state, setState] = useState<StateFase23 | null>(null);
  const [namaKlien, setNamaKlien] = useState("PT Garmen Cikarang · Bu Lestari");
  const [stafInternal, setStafInternal] = useState(false);
  const [bukaBast, setBukaBast] = useState(false);
  const [ttd, setTtd] = useState<string | null>(null);
  const [bukaTiket, setBukaTiket] = useState(false);
  const [judulTiket, setJudulTiket] = useState("");
  const [pesan, setPesan] = useState<string | null>(null);

  useEffect(() => {
    const muat = () => setState(bacaState23());
    muat();
    void sinkronDariServer23().then((s) => setState(s));
    window.addEventListener("magflow-sync-fase23", muat);
    fetch("/api/auth/portal", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { masuk?: boolean; profil?: { nama?: string; jenis?: string } }) => {
        if (d.masuk && d.profil?.nama) {
          setNamaKlien(d.profil.nama);
          setStafInternal(d.profil.jenis === "internal");
        }
      })
      .catch(() => {});
    return () => window.removeEventListener("magflow-sync-fase23", muat);
  }, []);

  async function keluarPortal() {
    await fetch("/api/auth/portal", { method: "DELETE" }).catch(() => {});
    router.push("/portal-masuk");
    router.refresh();
  }

  if (!state) return null;

  async function simpanBastKlien() {
    if (!ttd) return;
    let infoInv = "";
    try {
      const res = await fetch("/api/db/mutasi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          aksi: "bast_ttd",
          payload: {
            judul: "BAST Material On Site — PLTS Atap 500 kWp (910 modul + 5 inverter)",
            terminPersen: 30,
            nilaiTermin: 1920000000,
            penandatangan: namaKlien,
          },
        }),
      });
      if (res.ok) {
        const d = (await res.json()) as { bastNomor?: string; invoiceNomor?: string };
        if (d.bastNomor) {
          infoInv = ` (${d.bastNomor}${d.invoiceNomor ? ` · Draf invoice ${d.invoiceNomor} dibuat otomatis` : ""})`;
        }
      }
    } catch {
      // Tetap lanjut sinkron lokal saat offline
    }
    setState(ubahState23((s) => ({ ...s, bastKlienPortalSelesai: true })));
    setBukaBast(false);
    setPesan(`BAST material on site telah ditandatangani${infoInv}.`);
  }

  async function kirimTiket(e: React.FormEvent) {
    e.preventDefault();
    if (!judulTiket.trim()) return;
    const judulBersih = judulTiket.trim();
    let serverId: string | null = null;
    try {
      const res = await fetch("/api/db/mutasi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          aksi: "tiket_buat",
          payload: { klien: namaKlien, judul: judulBersih },
        }),
      });
      if (res.ok) {
        const d = (await res.json()) as { id?: string };
        if (d.id) serverId = d.id;
      }
    } catch {
      // Fallback lokal saat offline
    }
    setState(
      ubahState23((s) => ({
        ...s,
        tiket: [
          {
            id: serverId ?? `tk-${Date.now()}`,
            judul: judulBersih,
            klien: namaKlien,
            batasRespons: "Sisa 4 jam",
            status: "Terbuka",
            catatan: "Dilaporkan langsung melalui Portal Klien.",
          },
          ...s.tiket,
        ],
      })),
    );
    setJudulTiket("");
    setBukaTiket(false);
    setPesan("Tiket gangguan berhasil dikirim. Batas respons maksimal 4 jam (otomatis naik ke PM bila terlewat).");
  }

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-5 py-6">
      <div className="flex flex-wrap items-center justify-between gap-2 text-label">
        <span className="text-samar">Portal klien · {namaKlien}</span>
        <div className="flex items-center gap-3">
          {stafInternal && (
            <Link href="/kantor/proyek" className="text-aksen underline">
              Kembali ke Web Kantor
            </Link>
          )}
          <Link href="/" className="text-teks-2 hover:underline">
            Website utama
          </Link>
          <button
            type="button"
            onClick={keluarPortal}
            className="rounded-md border border-garis px-3 py-1 text-[12px] font-medium text-bahaya hover:bg-[#FEF2F2]"
          >
            Keluar
          </button>
        </div>
      </div>

      {pesan && (
        <div role="status" className="rounded-daftar border border-baik/25 bg-[#E8F5EC] px-4 py-3 text-label text-baik">
          {pesan}
        </div>
      )}

      {/* Hero gelap progres proyek (hal-24) */}
      <section className="rounded-kartu bg-pita p-6 text-white sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-lg space-y-2">
            <h1 className="text-[28px] font-semibold">PLTS atap 500 kWp</h1>
            <p className="text-label text-white/80">
              Panel di atap gedung B sudah terpasang. Berikutnya penarikan kabel ke panel utama,
              mulai 3 Desember.
            </p>
          </div>
          <div className="w-48 text-right">
            <p className="text-[40px] leading-none font-semibold">
              <OdometerAngka nilai={64} format={(n) => `${Math.round(n)}%`} />
            </p>
            <ProgresMiring persen={64} className="mt-2 bg-white/15" />
            <p className="mt-1.5 text-[11px] text-white/70">progres, diperbarui hari ini 16.10</p>
          </div>
        </div>
      </section>

      {/* 3 Kartu utama portal klien */}
      <div className="grid gap-5 md:grid-cols-3">
        {/* Menunggu tanda tangan */}
        <section className="kartu flex flex-col justify-between space-y-4 border-aksen/50 p-5">
          <div className="space-y-1.5">
            <h2 className="text-isi font-semibold text-teks">
              {state.bastKlienPortalSelesai ? "BAST sudah ditandatangani" : "Menunggu tanda tangan Anda"}
            </h2>
            <p className="text-label text-teks-2">
              BAST material on site: 910 modul surya dan 5 inverter sudah tiba dan diperiksa bersama.
            </p>
          </div>
          {state.bastKlienPortalSelesai ? (
            <span className="inline-block rounded-tombol bg-[#E8F5EC] py-2.5 text-center text-label font-medium text-baik">
              Ditandatangani
            </span>
          ) : (
            <button type="button" onClick={() => setBukaBast(true)} className="tombol tombol-utama w-full">
              Baca dan tanda tangani
            </button>
          )}
        </section>

        {/* Dokumen PDF ber-QR */}
        <section className="kartu space-y-3 p-5">
          <h2 className="text-isi font-semibold text-teks">Dokumen</h2>
          <div className="divide-y divide-garis text-label">
            {[
              { n: "Laporan uji inverter 1 sampai 5", href: "/verifikasi/UJI-2026-079" },
              { n: "Laporan mingguan 48", href: "/verifikasi/UJI-2026-081" },
              { n: "Invoice material on site", href: "/verifikasi/UJI-2026-082" },
            ].map((d) => (
              <div key={d.n} className="flex items-center justify-between gap-2 py-2.5">
                <span className="text-teks">{d.n}</span>
                <Link href={d.href} className="font-medium text-aksen hover:underline">
                  PDF / QR
                </Link>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-samar">
            Setiap PDF punya kode QR untuk memeriksa keasliannya.
          </p>
        </section>

        {/* Kabar dari lapangan & tiket */}
        <section className="kartu flex flex-col justify-between space-y-4 p-5">
          <div className="space-y-3">
            <h2 className="text-isi font-semibold text-teks">Kabar dari lapangan</h2>
            <div className="space-y-2.5 text-label">
              <div>
                <p className="font-semibold text-teks">Panel gedung B selesai</p>
                <p className="text-[12px] text-samar">Hari ini, laporan harian Hendra</p>
              </div>
              <div>
                <p className="font-semibold text-teks">Survei ruang panel utama</p>
                <p className="text-[12px] text-samar">28 Nov · 6 foto berwatermark</p>
              </div>
            </div>
          </div>
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setBukaTiket(true)}
              className="tombol tombol-kedua w-full text-label"
            >
              Laporkan gangguan (tiket SLA)
            </button>
          </div>
        </section>
      </div>

      {/* Laporan produksi PLTS bulanan untuk klien (Fase 4) */}
      <section className="kartu space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-isi font-semibold text-teks">Produksi PLTS bulanan (estimasi)</h2>
            <p className="text-[12px] text-samar">
              Total 6 bulan: {state.produksiPlts.reduce((a, b) => a + b.aktualKwh, 0).toLocaleString("id-ID")} kWh · Hemat ~Rp496,6 jt · 292,9 ton CO₂
            </p>
          </div>
          <span className="rounded-md bg-[#E8F5EC] px-2.5 py-1 text-[12px] font-medium text-baik">
            104% di atas target
          </span>
        </div>
        <div className="grid h-36 grid-cols-6 items-end gap-3 pt-1">
          {state.produksiPlts.map((b) => (
            <div key={b.bulan} className="flex h-full flex-col items-center justify-end gap-1">
              <span className="text-[11px] font-medium text-teks tabular-nums">
                {(b.aktualKwh / 1000).toFixed(1)}k
              </span>
              <div
                className="w-6 rounded-t bg-aksen"
                style={{ height: `${Math.round((b.aktualKwh / 65000) * 90)}px` }}
              />
              <span className="text-[11px] text-samar">{b.bulan}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Modal Tanda tangan BAST */}
      {bukaBast && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          onClick={() => setBukaBast(false)}
        >
          <div className="kartu w-full max-w-md space-y-4 p-6" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-isi-lg font-semibold text-teks">Tanda tangan BAST material on site</h2>
            <p className="text-label text-teks-2">
              Menyatakan 910 modul surya 550 Wp dan 5 inverter 100 kW telah diterima dalam kondisi
              baik di PT Garmen Cikarang.
            </p>
            <KanvasTtd onUbah={setTtd} />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setBukaBast(false)} className="tombol tombol-kedua">
                Batal
              </button>
              <button type="button" disabled={!ttd} onClick={simpanBastKlien} className="tombol tombol-utama">
                Sah &amp; tanda tangani
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Tiket Gangguan */}
      {bukaTiket && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          onClick={() => setBukaTiket(false)}
        >
          <form
            onSubmit={kirimTiket}
            onClick={(e) => e.stopPropagation()}
            className="kartu w-full max-w-md space-y-4 p-6"
          >
            <h2 className="text-isi-lg font-semibold text-teks">Laporkan gangguan instalasi</h2>
            <input
              type="text"
              required
              value={judulTiket}
              onChange={(e) => setJudulTiket(e.target.value)}
              placeholder="mis. Inverter 2 menampilkan alarm tegangan AC"
              className="h-11 w-full rounded-tombol border border-garis px-3.5 text-isi"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setBukaTiket(false)} className="tombol tombol-kedua">
                Batal
              </button>
              <button type="submit" className="tombol tombol-utama">
                Kirim tiket
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
