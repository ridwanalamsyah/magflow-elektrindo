/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useMemo, useState } from "react";
import { AntoraBtn, AntoraPageHeader, ShellSitus } from "@/components/situs/ShellSitus";
import { useBahasa } from "@/components/situs/BahasaContext";
import { PROYEK_LIST, WA_NUMBER, type ProyekItem } from "@/components/situs/data";

export default function HalamanProyek() {
  const { isEn } = useBahasa();
  const [filter, setFilter] = useState<"all" | ProyekItem["cat"]>("all");
  const [cari, setCari] = useState("");
  const [terpilih, setTerpilih] = useState<ProyekItem | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setTerpilih(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const daftar = useMemo(() => {
    const q = cari.trim().toLowerCase();
    return PROYEK_LIST.filter((p) => {
      if (filter !== "all" && p.cat !== filter) return false;
      if (!q) return true;
      const hay = `${p.client} ${p.year} ${p.idText.title} ${p.enText.title} ${p.tags.join(" ")}`.toLowerCase();
      return hay.includes(q);
    });
  }, [filter, cari]);

  return (
    <ShellSitus>
      <AntoraPageHeader
        eyebrow={isEn ? "PROJECT PORTFOLIO · NATIONWIDE INDONESIA" : "PORTOFOLIO PROYEK · SELURUH INDONESIA"}
        title={isEn ? "65+ COMPLETED GRID & SOLAR DEPLOYMENTS" : "REKAM JEJAK 65+ PROYEK GARDU & PLTS"}
        description={
          isEn
            ? "Documented 70–500 kV substations, floating & industrial solar PV installations, relay maintenance, and SCADA upgrades. Select any card for technical scope."
            : "Dokumentasi proyek gardu induk 70–500 kV, PLTS terapung dan atap industri, pemeliharaan proteksi, hingga integrasi SCADA. Klik kartu proyek untuk rincian teknis."
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap border-t border-l border-white/20">
            {(
              [
                { k: "all", id: "SEMUA", en: "ALL" },
                { k: "hv", id: "TEGANGAN TINGGI", en: "HIGH VOLTAGE" },
                { k: "solar", id: "PLTS", en: "SOLAR PV" },
                { k: "maint", id: "PEMELIHARAAN", en: "MAINTENANCE" },
                { k: "install", id: "INSTALASI", en: "INSTALLATION" },
                { k: "ongoing", id: "BERJALAN", en: "ONGOING" },
              ] as const
            ).map((f) => (
              <button
                key={f.k}
                type="button"
                onClick={() => setFilter(f.k)}
                className={`ant-mono border-r border-b border-white/20 px-4 py-2.5 text-[10.5px] transition-colors ${
                  filter === f.k
                    ? "bg-white text-[#0B1A33]"
                    : "bg-white/[0.03] text-white/78 hover:bg-white/10 hover:text-white"
                }`}
              >
                {isEn ? f.en : f.id}
              </button>
            ))}
          </div>

          <input
            id="cari-proyek-input"
            type="search"
            value={cari}
            onChange={(e) => setCari(e.target.value)}
            placeholder={
              isEn ? "Search client, city, or voltage..." : "Cari klien, lokasi, atau tegangan..."
            }
            className="h-10 w-full max-w-xs border border-white/25 bg-white px-3.5 text-sm text-[#0B192F] placeholder:text-[#15499A]/80 outline-none focus:border-white"
          />
        </div>
      </AntoraPageHeader>

      <section className="bg-white py-14 lg:py-20">
        <div className="ant-shell">
          {daftar.length === 0 ? (
            <div className="border border-[#15499A]/16 bg-[#F4F2ED] p-12 text-center">
              <p className="ant-title text-lg text-[#0B192F]">
                {isEn ? "No matching projects found" : "Tidak ada proyek yang cocok"}
              </p>
              <button
                type="button"
                onClick={() => {
                  setFilter("all");
                  setCari("");
                }}
                className="ant-mono mt-3 text-[11px] text-[#0B192F] underline underline-offset-4"
              >
                {isEn ? "RESET FILTER" : "TAMPILKAN SEMUA PROYEK"}
              </button>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {daftar.map((p) => {
                const txt = isEn ? p.enText : p.idText;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setTerpilih(p)}
                    className="group flex cursor-pointer flex-col justify-start border border-[#15499A]/16 bg-white text-left transition-colors hover:border-[#15499A]"
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-[#15499A]/14 bg-[#F4F2ED]">
                      <img
                        src={p.img}
                        alt={txt.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]"
                      />
                      <span className="ant-mono absolute top-3 left-3 bg-white/95 px-2.5 py-0.5 text-[10px] text-[#0B192F]">
                        {p.badge}
                      </span>
                      <span className="ant-mono absolute top-3 right-3 bg-[#15499A]/90 px-2 py-0.5 text-[10px] text-white">
                        {p.year}
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col justify-between p-5">
                      <div>
                        <p className="ant-mono text-[10px] text-[#15499A]/80">{p.client}</p>
                        <h2 className="ant-title mt-1.5 text-[18px] text-[#0B192F] group-hover:underline">
                          {txt.title}
                        </h2>
                        <p className="mt-2 text-[13.5px] leading-[1.55] text-[#243247]">
                          {txt.desc}
                        </p>
                      </div>
                      <div className="mt-5 flex flex-wrap gap-1.5 border-t border-[#15499A]/12 pt-3.5">
                        {p.tags.map((tag) => (
                          <span
                            key={tag}
                            className="ant-mono bg-[#F4F2ED] px-2 py-0.5 text-[10px] text-[#243247]"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          <div className="ant-carbon-surface mt-16 flex flex-wrap items-center justify-between gap-6 border border-white/12 p-8 sm:p-10">
            <div>
              <p className="ant-title text-2xl text-white">
                {isEn
                  ? "Planning a substation or solar project?"
                  : "Sedang merencanakan proyek gardu induk atau PLTS?"}
              </p>
              <p className="mt-1.5 text-[14px] text-white/70">
                {isEn
                  ? "Speak directly with our commissioning engineers for scope, schedule, and quotation."
                  : "Diskusikan kebutuhan teknis, jadwal padam, dan penawaran langsung dengan tim engineering kami."}
              </p>
            </div>
            <AntoraBtn href="/kontak" variant="solid-light">
              {isEn ? "Contact Engineering Team" : "Hubungi Tim Engineering"}
            </AntoraBtn>
          </div>
        </div>
      </section>

      {terpilih && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setTerpilih(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto border border-[#15499A] bg-white shadow-2xl"
          >
            <div className="relative aspect-[16/10] bg-[#0B1A33]">
              <img
                src={terpilih.img}
                alt={isEn ? terpilih.enText.title : terpilih.idText.title}
                className="h-full w-full object-cover"
              />
              <button
                type="button"
                onClick={() => setTerpilih(null)}
                aria-label="Tutup modal"
                className="absolute top-0 right-0 flex h-12 w-12 items-center justify-center bg-white text-xl text-[#0B192F] hover:bg-[#F4F2ED]"
              >
                ×
              </button>
            </div>
            <div className="p-6 sm:p-8">
              <p className="ant-mono text-[#15499A]/80">
                {terpilih.client} · {terpilih.year} · {terpilih.badge}
              </p>
              <h3 className="ant-title mt-2 text-2xl text-[#0B192F]">
                {isEn ? terpilih.enText.title : terpilih.idText.title}
              </h3>
              <p className="mt-3 text-[15px] leading-[1.6] text-[#243247]">
                {isEn ? terpilih.enText.desc : terpilih.idText.desc}
              </p>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {terpilih.tags.map((tag) => (
                  <span
                    key={tag}
                    className="ant-mono border border-[#15499A]/16 bg-[#F4F2ED] px-2.5 py-1 text-[10.5px] text-[#0B192F]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
              <div className="mt-6 flex justify-end gap-3 border-t border-[#15499A]/15 pt-5">
                <AntoraBtn
                  href={`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(
                    `Halo PT. Magflow, saya tertarik berkonsultasi mengenai proyek serupa "${terpilih.idText.title}".`,
                  )}`}
                  variant="solid-ink"
                  external
                >
                  {isEn ? "Consult Similar Scope" : "Konsultasi Proyek Serupa"}
                </AntoraBtn>
              </div>
            </div>
          </div>
        </div>
      )}
    </ShellSitus>
  );
}
