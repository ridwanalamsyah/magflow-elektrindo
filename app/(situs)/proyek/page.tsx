/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ShellSitus } from "@/components/situs/ShellSitus";
import { useBahasa } from "@/components/situs/BahasaContext";
import { Kartu3D } from "@/components/situs/Panggung3D";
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
      {/* Header */}
      <section className="border-b border-zinc-200 bg-zinc-50/70 px-6 pt-24 pb-10 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <p className="text-xs font-semibold text-[#0B2D6B]">
            {isEn ? "Project Portfolio" : "Rekam Jejak Proyek"}
          </p>
          <h1 className="mt-1.5 max-w-3xl text-3xl leading-[1.12] font-semibold tracking-[-0.03em] text-zinc-950 sm:text-4xl">
            {isEn ? "65+ completed projects across Indonesia." : "65+ proyek terselesaikan di seluruh Indonesia."}
          </h1>
          <p className="mt-2.5 max-w-2xl text-[15px] leading-[1.55] text-zinc-600">
            {isEn
              ? "Explore documented high-voltage substations, floating & rooftop solar PV installations, relay maintenance, and SCADA upgrades. Click any card for full details."
              : "Telusuri dokumentasi proyek gardu induk 150–500 kV, PLTS terapung dan atap, pemeliharaan proteksi, hingga upgrade SCADA. Klik kartu proyek untuk detail lengkap."}
          </p>

          {/* Filter & Pencarian Interaktif */}
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { k: "all", id: "Semua", en: "All" },
                  { k: "hv", id: "High Voltage", en: "High Voltage" },
                  { k: "solar", id: "Solar PV", en: "Solar PV" },
                  { k: "maint", id: "Maintenance", en: "Maintenance" },
                  { k: "install", id: "Instalasi", en: "Installation" },
                  { k: "ongoing", id: "Ongoing", en: "Ongoing" },
                ] as const
              ).map((f) => (
                <button
                  key={f.k}
                  type="button"
                  onClick={() => setFilter(f.k)}
                  className={`rounded-lg px-3.5 py-2 text-xs font-medium transition ${
                    filter === f.k
                      ? "bg-zinc-950 text-white"
                      : "border border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:text-zinc-950"
                  }`}
                >
                  {isEn ? f.en : f.id}
                </button>
              ))}
            </div>

            <input
              type="search"
              value={cari}
              onChange={(e) => setCari(e.target.value)}
              placeholder={isEn ? "Search client, city, or voltage..." : "Cari klien, lokasi, atau tegangan..."}
              className="h-10 w-full max-w-xs rounded-xl border border-zinc-200 bg-white px-3.5 text-sm outline-none transition focus:border-[#0B2D6B]"
            />
          </div>
        </div>
      </section>

      {/* Galeri 3D Proyek */}
      <section className="bg-white px-6 py-12 lg:px-8 lg:py-14">
        <div className="mx-auto max-w-6xl">
          {daftar.length === 0 ? (
            <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-12 text-center">
              <p className="text-base font-semibold text-zinc-900">
                {isEn ? "No matching projects found" : "Tidak ada proyek yang cocok"}
              </p>
              <button
                type="button"
                onClick={() => {
                  setFilter("all");
                  setCari("");
                }}
                className="mt-3 text-xs font-semibold text-[#0B2D6B] underline"
              >
                {isEn ? "Reset filter" : "Tampilkan semua proyek"}
              </button>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {daftar.map((p) => {
                const txt = isEn ? p.enText : p.idText;
                return (
                  <Kartu3D
                    key={p.id}
                    onClick={() => setTerpilih(p)}
                    className="group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white"
                  >
                    <div className="relative aspect-[4/3] overflow-hidden bg-zinc-100">
                      <img
                        src={p.img}
                        alt={txt.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]"
                      />
                      <span className="absolute top-3 left-3 rounded-md bg-white/90 px-2.5 py-0.5 text-[11px] font-medium text-zinc-900 backdrop-blur">
                        {p.badge}
                      </span>
                      <span className="absolute top-3 right-3 rounded-md bg-zinc-950/75 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur">
                        {p.year}
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col p-5">
                      <p className="text-xs font-medium text-[#0B2D6B]">{p.client}</p>
                      <h2 className="mt-1 text-base font-semibold leading-snug text-zinc-950">{txt.title}</h2>
                      <p className="mt-1.5 flex-1 text-xs leading-[1.45] text-zinc-600">{txt.desc}</p>
                      <div className="mt-4 flex flex-wrap gap-1.5 border-t border-zinc-100 pt-3">
                        {p.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-md bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-600"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  </Kartu3D>
                );
              })}
            </div>
          )}

          <div className="mt-14 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#090F1E] p-7 text-white sm:p-8">
            <div>
              <p className="text-lg font-semibold">
                {isEn ? "Planning a substation or solar project?" : "Sedang merencanakan proyek gardu induk atau PLTS?"}
              </p>
              <p className="mt-1 text-xs text-white/65">
                {isEn
                  ? "Speak directly with our commissioning engineers for scope, schedule, and quotation."
                  : "Diskusikan kebutuhan teknis, jadwal padam, dan penawaran langsung dengan tim engineering kami."}
              </p>
            </div>
            <Link
              href="/kontak"
              className="inline-flex h-11 items-center rounded-xl bg-white px-5 text-xs font-semibold text-zinc-950 transition hover:bg-zinc-100"
            >
              {isEn ? "Contact Engineering Team →" : "Hubungi Tim Engineering →"}
            </Link>
          </div>
        </div>
      </section>

      {/* Lightbox Modal Detail Proyek */}
      {terpilih && (
        <div
          onClick={() => setTerpilih(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
          >
            <div className="relative aspect-[16/10] bg-zinc-900">
              <img
                src={terpilih.img}
                alt={isEn ? terpilih.enText.title : terpilih.idText.title}
                className="h-full w-full object-cover"
              />
              <button
                type="button"
                onClick={() => setTerpilih(null)}
                aria-label="Tutup modal"
                className="absolute top-4 right-4 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-base font-semibold text-zinc-900 shadow"
              >
                ×
              </button>
            </div>
            <div className="p-6 sm:p-7">
              <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                <span className="font-semibold text-[#0B2D6B]">{terpilih.client}</span>
                <span>·</span>
                <span>{terpilih.year}</span>
                <span>·</span>
                <span>{terpilih.badge}</span>
              </div>
              <h3 className="mt-2 text-xl font-semibold text-zinc-950">
                {isEn ? terpilih.enText.title : terpilih.idText.title}
              </h3>
              <p className="mt-2 text-sm leading-[1.5] text-zinc-600">
                {isEn ? terpilih.enText.desc : terpilih.idText.desc}
              </p>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {terpilih.tags.map((tag) => (
                  <span key={tag} className="rounded-md bg-zinc-100 px-2.5 py-1 text-xs font-medium text-zinc-700">
                    {tag}
                  </span>
                ))}
              </div>
              <div className="mt-6 flex justify-end gap-2.5 border-t border-zinc-100 pt-4">
                <button
                  type="button"
                  onClick={() => setTerpilih(null)}
                  className="h-10 rounded-xl border border-zinc-200 px-4 text-xs font-medium text-zinc-700"
                >
                  {isEn ? "Close" : "Tutup"}
                </button>
                <a
                  href={`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(
                    `Halo PT. Magflow, saya tertarik berkonsultasi mengenai proyek serupa "${terpilih.idText.title}".`,
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center rounded-xl bg-[#0B2D6B] px-4 text-xs font-medium text-white"
                >
                  {isEn ? "Consult similar scope →" : "Konsultasi proyek serupa →"}
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </ShellSitus>
  );
}
