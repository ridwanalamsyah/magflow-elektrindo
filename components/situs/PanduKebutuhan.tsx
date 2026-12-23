/* eslint-disable @next/next/no-img-element */
"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { useBahasa } from "./BahasaContext";
import { FormProspek } from "./FormProspek";

type Opsi = { id: string; t: [string, string] };
const SOAL: { t: [string, string]; opsi: Opsi[] }[] = [
  {
    t: ["Apa kebutuhan Anda?", "What do you need?"],
    opsi: [
      { id: "pasang", t: ["Memasang listrik atau gardu", "Install power or a substation"] },
      { id: "uji", t: ["Memastikan aman sebelum dinyalakan", "Make sure it is safe before switch-on"] },
      { id: "surya", t: ["Mengurangi tagihan dengan tenaga surya", "Cut the bill with solar"] },
      { id: "rawat", t: ["Merawat atau memperbaiki yang ada", "Maintain or repair what I have"] },
    ],
  },
  {
    t: ["Untuk fasilitas seperti apa?", "For what kind of place?"],
    opsi: [
      { id: "pabrik", t: ["Pabrik atau kawasan industri", "Factory or industrial estate"] },
      { id: "gedung", t: ["Gedung, kantor, atau toko", "Building, office or shop"] },
      { id: "gardu", t: ["Gardu induk atau pembangkit", "Substation or power plant"] },
      { id: "lain", t: ["Lainnya", "Something else"] },
    ],
  },
  {
    t: ["Kapan dibutuhkan?", "When do you need it?"],
    opsi: [
      { id: "segera", t: ["Secepatnya", "As soon as possible"] },
      { id: "3bulan", t: ["Dalam tiga bulan", "Within three months"] },
      { id: "nanti", t: ["Masih tahap perencanaan", "Still looking around"] },
    ],
  },
];

const HASIL: Record<string, { layanan: string; t: [string, string]; d: [string, string]; href: string; img: string }> = {
  pasang: {
    layanan: "Instalasi",
    t: ["Instalasi listrik dan gardu", "Electrical and substation installation"],
    d: ["Kami mulai dari melihat lokasi dan kebutuhan dayanya, lalu memberi rencana kerja dan penawaran.", "We start by looking at the site and the power you need, then give you a plan and a quotation."],
    href: "/layanan/instalasi-listrik",
    img: "/assets/generated/img-13f06096ee3641a2.jpg",
  },
  uji: {
    layanan: "Testing & Commissioning",
    t: ["Pengujian sebelum listrik menyala", "Testing before switch-on"],
    d: ["Setiap peralatan diperiksa dan diuji dulu. Anda menerima laporan lengkap sebelum listrik dinyalakan.", "Every device is checked and tested first. You get a full report before the power goes on."],
    href: "/tc",
    img: "/assets/generated/img-0814ae070b6a2ae6.jpg",
  },
  surya: {
    layanan: "PLTS",
    t: ["Tenaga surya (PLTS)", "Solar power"],
    d: ["Lihat perkiraan penghematannya di kalkulator, lalu tim kami menyurvei atap Anda.", "Try the calculator first to see the likely savings, then we survey your roof."],
    href: "/kalkulator",
    img: "/assets/generated/img-5272f6841272ec39.jpg",
  },
  rawat: {
    layanan: "Pemeliharaan",
    t: ["Perawatan dan perbaikan", "Maintenance and repair"],
    d: ["Kami periksa kondisinya sekarang, lalu menyusun jadwal perawatan supaya listrik tidak padam mendadak.", "We check the current condition, then set a maintenance schedule so the power doesn't fail suddenly."],
    href: "/layanan/pemeliharaan",
    img: "/assets/generated/img-95ea868c93ba0fbe.jpg",
  },
};

/** Tiga pertanyaan singkat, lalu layanan yang cocok beserta formulirnya. */
export function PanduKebutuhan() {
  const { isEn } = useBahasa();
  const L = isEn ? 1 : 0;
  const [jawab, setJawab] = useState<string[]>([]);
  const judulRef = useRef<HTMLHeadingElement>(null);
  const langkah = jawab.length;
  const soal = SOAL[langkah];
  const hasil = soal ? null : HASIL[jawab[0]];

  function pindah(j: string[]) {
    setJawab(j);
    requestAnimationFrame(() => judulRef.current?.focus({ preventScroll: true }));
  }

  const ringkas = jawab.map((id, i) => SOAL[i].opsi.find((o) => o.id === id)?.t[0]).join(" · ");
  const foto = HASIL[jawab[0]]?.img ?? "/assets/generated/img-c5772c64764fdec8.jpg";

  return (
    <section className="ant-section ant-mb">
      <div className="grid overflow-hidden rounded-[14px] bg-[#F4F6F9] lg:grid-cols-12">
        <div className="relative h-[190px] sm:h-[260px] lg:col-span-5 lg:h-auto">
          <img key={foto} src={foto} alt="" loading="lazy" className="mf-pandu-foto absolute inset-0 h-full w-full object-cover" />
        </div>
        <div className="flex min-h-[430px] flex-col p-6 sm:p-10 lg:col-span-7 lg:min-h-[500px] lg:p-14">
          <p className="text-[14px] font-medium text-[#15499A]" aria-live="polite">
            {soal ? (isEn ? `Question ${langkah + 1} of ${SOAL.length}` : `Pertanyaan ${langkah + 1} dari ${SOAL.length}`) : isEn ? "Our suggestion" : "Saran kami"}
          </p>
          <div key={langkah} className="mf-pandu-isi flex flex-1 flex-col">
            <h2 ref={judulRef} tabIndex={-1} className="u-h3 mt-3 text-[#0B192F] outline-none">
              {soal ? soal.t[L] : hasil!.t[L]}
            </h2>
            {soal ? (
              <ul className="mt-7 border-t border-[#0B192F]/12">
                {soal.opsi.map((o) => (
                  <li key={o.id} className="border-b border-[#0B192F]/12">
                    <button type="button" onClick={() => pindah([...jawab, o.id])} className="group flex min-h-[60px] w-full items-center justify-between gap-4 py-3 text-left text-[17px] font-medium text-[#0B192F] transition-[padding,color] duration-200 hover:pl-2 hover:text-[#15499A]">
                      {o.t[L]}
                      <svg width="16" height="12" viewBox="0 0 12 10" fill="none" aria-hidden className="shrink-0 text-[#15499A]">
                        <path d="M0.75 5H10.5M10.5 5L6.5 1M10.5 5L6.5 9" stroke="currentColor" strokeWidth="1.2" />
                      </svg>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="mt-5">
                <p className="max-w-[520px] text-[16.5px] leading-[1.55] text-[#243247]">{hasil!.d[L]}</p>
                <div className="mt-8">
                  <FormProspek data={{ sumber: "kontak", layanan: hasil!.layanan, ringkasan: `Panduan kebutuhan: ${ringkas}` }} isEn={isEn} labelTombol={isEn ? "Ask us to call you" : "Minta kami menghubungi"} />
                </div>
                <Link href={hasil!.href} className="mt-5 inline-flex min-h-[44px] items-center text-[15px] font-medium text-[#15499A] underline-offset-4 hover:underline">
                  {jawab[0] === "surya" ? (isEn ? "Open the calculator" : "Buka kalkulator") : isEn ? "Read about this service" : "Baca tentang layanan ini"}
                </Link>
              </div>
            )}
            {langkah > 0 && (
              <button type="button" onClick={() => pindah(soal ? jawab.slice(0, -1) : [])} className="mt-auto inline-flex min-h-[44px] items-end self-start pt-6 text-[15px] text-[#4A5568] hover:text-[#0B192F]">
                {soal ? (isEn ? "Back" : "Kembali") : isEn ? "Start over" : "Ulangi dari awal"}
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
