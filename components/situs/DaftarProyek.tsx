/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useMemo, useState } from "react";
import { AntoraBtn, AntoraPageHeader, ShellSitus } from "@/components/situs/ShellSitus";
import { useBahasa } from "@/components/situs/BahasaContext";
import { PROYEK_LIST, WA_NUMBER, type ProyekItem } from "@/components/situs/data";

export function DaftarProyek({ proyekList = PROYEK_LIST }: { proyekList?: ProyekItem[] }) {
  const { isEn } = useBahasa();
  const [filter, setFilter] = useState<"all" | ProyekItem["cat"]>("all");
  const [cari, setCari] = useState("");
  const [terpilih, setTerpilih] = useState<ProyekItem | null>(null);
  const [modalTerbuka, setModalTerbuka] = useState(false);

  function bukaModal(p: ProyekItem) {
    setTerpilih(p);
    requestAnimationFrame(() => setModalTerbuka(true));
  }

  function tutupModal() {
    setModalTerbuka(false);
    window.setTimeout(() => setTerpilih(null), 120);
  }

  useEffect(() => {
    if (!terpilih) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") tutupModal();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [terpilih]);

  const daftar = useMemo(() => {
    const q = cari.trim().toLowerCase();
    return proyekList.filter((p) => {
      if (filter !== "all" && p.cat !== filter) return false;
      if (!q) return true;
      const hay = `${p.client} ${p.year} ${p.idText.title} ${p.enText.title} ${p.tags.join(" ")}`.toLowerCase();
      return hay.includes(q);
    });
  }, [filter, cari, proyekList]);

  return (
    <ShellSitus>
      <AntoraPageHeader
        title={isEn ? "65+ Completed Grid & Solar Deployments" : "Rekam Jejak 65+ Proyek Gardu & PLTS"}
        description={
          isEn
            ? "Documented 70–500 kV substations, floating and industrial solar PV installations, relay maintenance, and SCADA upgrades across Indonesia."
            : "Dokumentasi proyek gardu induk 70–500 kV, PLTS terapung dan atap industri, pemeliharaan proteksi, serta integrasi SCADA di seluruh Indonesia."
        }
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-4">
          <div className="grid w-full grid-cols-2 border-t border-l border-white/25 sm:flex sm:w-auto sm:flex-wrap">
            {(
              [
                { k: "all", id: "Semua", en: "All" },
                { k: "hv", id: "Tegangan Tinggi", en: "High Voltage" },
                { k: "solar", id: "PLTS", en: "Solar PV" },
                { k: "maint", id: "Pemeliharaan", en: "Maintenance" },
                { k: "install", id: "Instalasi", en: "Installation" },
                { k: "ongoing", id: "Berjalan", en: "Ongoing" },
              ] as const
            ).map((f) => (
              <button
                key={f.k}
                type="button"
                aria-pressed={filter === f.k}
                onClick={() => setFilter(f.k)}
                className={`min-h-[44px] border-r border-b border-white/25 px-3.5 text-[13px] font-medium transition-[background-color,color,transform] duration-150 active:scale-[0.98] sm:px-4 ${
                  filter === f.k
                    ? "bg-white text-[#0B1A33]"
                    : "bg-white/[0.04] text-white/85 hover:bg-white/12 hover:text-white"
                }`}
              >
                {isEn ? f.en : f.id}
              </button>
            ))}
          </div>

          <div className="w-full sm:max-w-xs">
            <label htmlFor="cari-proyek-input" className="sr-only">
              {isEn ? "Search projects" : "Cari proyek"}
            </label>
            <input
              id="cari-proyek-input"
              name="cari_proyek"
              type="search"
              autoComplete="off"
              value={cari}
              onChange={(e) => setCari(e.target.value)}
              placeholder={
                isEn ? "Search client, city, or voltage…" : "Cari klien, kota, atau tegangan…"
              }
              className="rounded-[10px] h-11 w-full border border-white/30 bg-white px-3.5 text-base text-[#0B192F] transition-colors placeholder:text-[#243247]/55 focus:border-[#8AB8FF] focus:outline-none sm:text-sm"
            />
          </div>
        </div>
      </AntoraPageHeader>

      <section className="bg-white py-14 lg:py-20">
        <div className="ant-shell">
          {daftar.length === 0 ? (
            <div className="ant-tab-panel border border-[#15499A]/16 bg-[#F6F5F0] p-12 text-center rounded-[14px] overflow-hidden">
              <p className="u-pilat-20 text-[#0B192F]">
                {isEn
                  ? `No projects match “${cari || filter}”`
                  : `Tidak ada proyek untuk pencarian “${cari || filter}”`}
              </p>
              <p className="mt-2 text-[14.5px] text-[#243247]">
                {isEn
                  ? "Clear the active filter to view all 65+ substation and solar deployments."
                  : "Hapus filter pencarian untuk menampilkan seluruh daftar proyek gardu induk dan PLTS."}
              </p>
              <button
                type="button"
                onClick={() => {
                  setFilter("all");
                  setCari("");
                }}
                className="mt-5 inline-flex min-h-[44px] items-center bg-[#15499A] px-5 text-[14px] font-medium text-white transition-[background-color,transform] duration-150 hover:bg-[#0B1A33] active:scale-[0.97]"
              >
                {isEn ? "Clear Filters" : "Tampilkan Semua Proyek"}
              </button>
            </div>
          ) : (
            <div key={filter} className="ant-tab-panel grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {daftar.map((p) => {
                const txt = isEn ? p.enText : p.idText;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => bukaModal(p)}
                    className="group flex cursor-pointer flex-col justify-start border border-[#15499A]/16 bg-white text-left transition-[border-color,transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-[#15499A] hover:shadow-[0_14px_28px_-18px_rgba(21,73,154,0.25)] active:translate-y-0 active:scale-[0.99] rounded-[14px] overflow-hidden"
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-[#15499A]/14 bg-[#F6F5F0]">
                      <img
                        src={p.img}
                        alt={txt.title}
                        width={800}
                        height={600}
                        loading="lazy"
                        className="ant-photo-zoom h-full w-full object-cover"
                      />
                      <span className="absolute top-3 left-3 bg-white/95 px-2.5 py-1 text-[12px] font-medium text-[#0B192F]">
                        {p.badge}
                      </span>
                      <span className="absolute top-3 right-3 bg-[#15499A] px-2.5 py-1 text-[12px] font-medium text-white tabular-nums">
                        {p.year}
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col justify-between p-5">
                      <div>
                        <p className="text-[13px] font-medium text-[#15499A]">{p.client}</p>
                        <h2 className="u-pilat-20 mt-1.5 text-[#0B192F] transition-colors duration-200 group-hover:text-[#15499A]">
                          {txt.title}
                        </h2>
                        <p className="mt-2.5 text-[14px] leading-[1.55] text-[#243247]">
                          {txt.desc}
                        </p>
                      </div>
                      <div className="mt-5 flex flex-wrap gap-1.5 border-t border-[#15499A]/12 pt-3.5">
                        {p.tags.map((tag) => (
                          <span
                            key={tag}
                            className="bg-[#EBF3FC] px-2.5 py-0.5 text-[12px] font-medium text-[#15499A]"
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

          <div className="rounded-[14px] overflow-hidden ant-carbon-surface mt-16 flex flex-wrap items-center justify-between gap-6 border border-white/12 p-8 sm:p-10">
            <div>
              <h2 className="u-h4 text-white">
                {isEn
                  ? "Planning a Substation or Solar Project?"
                  : "Merencanakan Proyek Gardu Induk atau PLTS?"}
              </h2>
              <p className="mt-2 text-[15px] text-white/80">
                {isEn
                  ? "Discuss technical scope, outage schedules, and formal quotations directly with our engineering team."
                  : "Diskusikan lingkup teknis, jadwal padam, dan penawaran resmi langsung bersama tim engineering kami."}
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
          data-state={modalTerbuka ? "open" : "closed"}
          aria-label={isEn ? terpilih.enText.title : terpilih.idText.title}
          onClick={tutupModal}
          className="ant-overlay-backdrop fixed inset-0 z-50 flex items-center justify-center overscroll-contain bg-[#07152B]/75 p-4 backdrop-blur-[2px]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            data-state={modalTerbuka ? "open" : "closed"}
            className="ant-modal-panel max-h-[90vh] w-full max-w-2xl overflow-y-auto overscroll-contain border border-[#15499A] bg-white shadow-[0_32px_80px_-24px_rgba(7,21,43,0.65)] rounded-[14px]"
          >
            <div className="relative aspect-[16/10] bg-[#0B1A33]">
              <img
                src={terpilih.img}
                alt={isEn ? terpilih.enText.title : terpilih.idText.title}
                width={960}
                height={600}
                className="h-full w-full object-cover"
              />
              <button
                type="button"
                onClick={tutupModal}
                aria-label={isEn ? "Close project dialog" : "Tutup detail proyek"}
                className="absolute top-0 right-0 flex h-12 w-12 items-center justify-center bg-white text-xl text-[#0B192F] transition-[background-color,transform] duration-150 hover:bg-[#EBF3FC] active:scale-[0.95]"
              >
                ×
              </button>
            </div>
            <div className="p-6 sm:p-8">
              <p className="text-[13.5px] font-medium text-[#15499A] tabular-nums">
                {terpilih.client} · {terpilih.year} · {terpilih.badge}
              </p>
              <h3 className="u-pilat-20 mt-2 text-[#0B192F]">
                {isEn ? terpilih.enText.title : terpilih.idText.title}
              </h3>
              <p className="mt-3 text-[15.5px] leading-[1.55] text-[#243247]">
                {isEn ? terpilih.enText.desc : terpilih.idText.desc}
              </p>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {terpilih.tags.map((tag) => (
                  <span
                    key={tag}
                    className="bg-[#EBF3FC] px-2.5 py-1 text-[12.5px] font-medium text-[#15499A]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
              <div className="mt-6 flex justify-end gap-3 border-t border-[#15499A]/15 pt-5">
                <AntoraBtn
                  href={`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(
                    `Halo PT. Magflow Elektrindo Persada, saya tertarik berkonsultasi mengenai proyek serupa "${terpilih.idText.title}".`,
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
