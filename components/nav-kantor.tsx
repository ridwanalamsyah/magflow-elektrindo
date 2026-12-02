"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Logo } from "@/components/logo";
import { bacaStateFase1, sinkronDariServerFase1 } from "@/lib/fase1/store";
import { bacaState23, sinkronDariServer23 } from "@/lib/fase23/store";

interface TabUtama {
  id: string;
  label: string;
  href: string;
  cocok: (p: string) => boolean;
  badge?: number;
}

/**
 * Bilah navigasi atas lengkap Web Kantor (Fase 1–3) mengikuti kanvas hal-10 s.d. hal-41.
 */
export function NavKantor() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const tabQuery = searchParams.get("tab") ?? "";

  const [counts, setCounts] = useState({ hariIni: 5, layanan: 2, tim: 2, keuangan: 1, dokumen: 3 });
  const [labelUser, setLabelUser] = useState("Staf Kantor");

  useEffect(() => {
    const segarkan = () => {
      const s1 = bacaStateFase1();
      const s23 = bacaState23();
      setCounts({
        hariIni: s1.antreanKantor.filter((a) => !a.selesai).length,
        layanan: s23.tiket.filter((t) => t.status === "Terbuka").length,
        tim: s1.tim.filter((t) => t.ak3Habis || t.sertifikat.some((c) => c.status === "peringatan")).length,
        keuangan: s23.invoices.filter((i) => i.statusTempo === "draf_bast" || i.statusTempo === "lewat").length,
        dokumen: s23.dokumen.filter((d) => d.status !== "aman").length,
      });
    };

    const tarikCloud = async () => {
      await Promise.all([sinkronDariServerFase1(), sinkronDariServer23()]);
      segarkan();
    };

    segarkan();
    void tarikCloud();

    fetch("/api/auth/portal", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { masuk?: boolean; profil?: { nama?: string; jabatan?: string } }) => {
        if (d.masuk && d.profil?.nama) {
          setLabelUser(
            d.profil.jabatan ? `${d.profil.nama} · ${d.profil.jabatan}` : d.profil.nama,
          );
        }
      })
      .catch(() => {});

    window.addEventListener("magflow-sync-fase1", segarkan);
    window.addEventListener("magflow-sync-fase23", segarkan);
    const t = setInterval(segarkan, 4000);
    return () => {
      clearInterval(t);
      window.removeEventListener("magflow-sync-fase1", segarkan);
      window.removeEventListener("magflow-sync-fase23", segarkan);
    };
  }, [pathname]);

  async function keluarKantor() {
    await fetch("/api/auth/portal", { method: "DELETE" }).catch(() => {});
    router.push("/portal-masuk?tab=karyawan");
    router.refresh();
  }

  const tabUtama: TabUtama[] = [
    { id: "hari_ini", label: "Hari ini", href: "/kantor", cocok: (p) => p === "/kantor" || p === "/kantor/ringkasan", badge: counts.hariIni },
    { id: "proyek", label: "Proyek", href: "/kantor/proyek", cocok: (p) => p.startsWith("/kantor/proyek") },
    { id: "penjualan", label: "Penjualan", href: "/kantor/penjualan", cocok: (p) => p.startsWith("/kantor/penjualan") },
    { id: "layanan", label: "Layanan", href: "/kantor/layanan", cocok: (p) => p.startsWith("/kantor/layanan"), badge: counts.layanan },
    {
      id: "tim",
      label: "Tim",
      href: "/kantor/tim",
      cocok: (p) =>
        p.startsWith("/kantor/tim") ||
        p.startsWith("/kantor/karyawan") ||
        p.startsWith("/kantor/payroll") ||
        p.startsWith("/kantor/pengembangan"),
      badge: counts.tim,
    },
    { id: "keuangan", label: "Keuangan", href: "/kantor/keuangan", cocok: (p) => p.startsWith("/kantor/keuangan"), badge: counts.keuangan },
    { id: "gudang", label: "Gudang", href: "/kantor/gudang", cocok: (p) => p.startsWith("/kantor/gudang") },
    { id: "dokumen", label: "Dokumen", href: "/kantor/dokumen", cocok: (p) => p.startsWith("/kantor/dokumen"), badge: counts.dokumen },
    { id: "k3", label: "K3", href: "/kantor/k3", cocok: (p) => p.startsWith("/kantor/k3") },
    { id: "pengaturan", label: "Pengaturan", href: "/kantor/akses", cocok: (p) => p.startsWith("/kantor/akses") || p.startsWith("/kantor/sistem") },
  ];

  const aktifId = tabUtama.find((t) => t.cocok(pathname))?.id ?? "hari_ini";

  const subTabs: Record<string, { label: string; href: string; aktif: boolean }[]> = {
    hari_ini: [
      { label: "Hari ini", href: "/kantor", aktif: pathname === "/kantor" },
      { label: "Ringkasan", href: "/kantor/ringkasan", aktif: pathname === "/kantor/ringkasan" },
    ],
    proyek: [
      { label: "Proyek", href: "/kantor/proyek", aktif: !tabQuery },
      { label: "Papan site", href: "/kantor/proyek?tab=papan", aktif: tabQuery === "papan" },
      { label: "Jadwal", href: "/kantor/proyek?tab=jadwal", aktif: tabQuery === "jadwal" },
      { label: "Progres", href: "/kantor/proyek?tab=progres", aktif: tabQuery === "progres" },
      { label: "Rapat dan risiko", href: "/kantor/proyek?tab=rapat", aktif: tabQuery === "rapat" },
      { label: "Mutu dan ITP", href: "/kantor/proyek?tab=itp", aktif: tabQuery === "itp" },
      { label: "Mutu lapangan", href: "/kantor/proyek?tab=mutu", aktif: tabQuery === "mutu" },
      { label: "Subkon", href: "/kantor/proyek?tab=subkon", aktif: tabQuery === "subkon" },
    ],
    penjualan: [
      { label: "Penjualan", href: "/kantor/penjualan", aktif: pathname === "/kantor/penjualan" },
      { label: "Penawaran", href: "/kantor/penjualan/penawaran", aktif: pathname === "/kantor/penjualan/penawaran" },
    ],
    layanan: [
      { label: "Purna jual", href: "/kantor/layanan", aktif: !tabQuery || tabQuery === "purna" },
      { label: "Laporan klien", href: "/kantor/layanan?tab=laporan", aktif: tabQuery === "laporan" },
    ],
    tim: [
      { label: "Tim", href: "/kantor/tim", aktif: pathname === "/kantor/tim" },
      { label: "Karyawan", href: "/kantor/karyawan", aktif: pathname === "/kantor/karyawan" },
      { label: "Payroll", href: "/kantor/payroll", aktif: pathname === "/kantor/payroll" },
      { label: "Pengembangan", href: "/kantor/pengembangan", aktif: pathname === "/kantor/pengembangan" },
    ],
    keuangan: [
      { label: "Tagihan", href: "/kantor/keuangan", aktif: !tabQuery },
      { label: "Hutang vendor", href: "/kantor/keuangan?tab=hutang", aktif: tabQuery === "hutang" },
      { label: "Jaminan dan asuransi", href: "/kantor/keuangan?tab=jaminan", aktif: tabQuery === "jaminan" },
      { label: "Akuntansi", href: "/kantor/keuangan?tab=akuntansi", aktif: tabQuery === "akuntansi" },
    ],
    gudang: [
      { label: "Gudang", href: "/kantor/gudang", aktif: !tabQuery },
      { label: "Surat jalan dan sewa", href: "/kantor/gudang?tab=surat", aktif: tabQuery === "surat" },
    ],
    dokumen: [
      { label: "Dokumen", href: "/kantor/dokumen", aktif: !tabQuery },
      { label: "Kontrak dan surat", href: "/kantor/dokumen?tab=legal", aktif: tabQuery === "legal" },
      { label: "Template form uji", href: "/kantor/dokumen?tab=template", aktif: tabQuery === "template" },
    ],
    k3: [
      { label: "K3", href: "/kantor/k3", aktif: !tabQuery },
      { label: "Statistik K3", href: "/kantor/k3?tab=statistik", aktif: tabQuery === "statistik" },
    ],
    pengaturan: [
      { label: "Pengaturan", href: "/kantor/akses", aktif: pathname === "/kantor/akses" },
      { label: "Sistem", href: "/kantor/sistem", aktif: pathname === "/kantor/sistem" },
    ],
  };

  return (
    <header className="sticky top-0 z-20 border-b border-garis bg-kartu">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 overflow-x-auto px-5 py-2.5">
        <div className="flex items-center gap-4">
          <Link href="/kantor" className="flex shrink-0 items-center gap-2">
            <Logo className="h-5 w-auto" />
            <span className="text-label font-semibold whitespace-nowrap text-aksen">
              PT. Magflow Elektrindo Persada
            </span>
          </Link>

          <nav aria-label="Navigasi web kantor" className="flex items-center gap-1">
            {tabUtama.map((t) => {
              const aktif = t.id === aktifId;
              return (
                <Link
                  key={t.id}
                  href={t.href}
                  className={`inline-flex items-center gap-1.5 rounded-tombol px-2.5 py-1.5 text-[13px] font-medium whitespace-nowrap transition-colors ${
                    aktif ? "bg-aksen text-white" : "text-teks hover:bg-latar"
                  }`}
                >
                  <span>{t.label}</span>
                  {t.badge != null && t.badge > 0 && (
                    <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-bahaya px-1 text-[10px] font-semibold text-white">
                      {t.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-3 text-[12px]">
          <Link href="/beranda" className="text-aksen hover:underline">
            HP
          </Link>
          <Link href="/portal" className="text-aksen hover:underline">
            Portal
          </Link>
          <span className="font-medium text-teks-2">{labelUser}</span>
          <button
            type="button"
            onClick={keluarKantor}
            className="rounded-md border border-garis px-2.5 py-1 text-[12px] font-medium text-bahaya hover:bg-[#FEF2F2]"
          >
            Keluar
          </button>
        </div>
      </div>

      {/* Sub-tab kontekstual */}
      <div className="border-t border-garis bg-kartu">
        <div className="mx-auto flex max-w-6xl items-center gap-1.5 overflow-x-auto px-5 py-1.5">
          {(subTabs[aktifId] ?? []).map((sub) => (
            <Link
              key={sub.href}
              href={sub.href}
              className={`rounded-md px-3 py-1 text-[13px] font-medium whitespace-nowrap ${
                sub.aktif ? "bg-aksen/10 text-aksen" : "text-teks-2 hover:bg-latar"
              }`}
            >
              {sub.label}
            </Link>
          ))}
        </div>
      </div>
    </header>
  );
}
