/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useRef, useState } from "react";
import type { Dwi } from "../isi-layanan";

const TAHAP: { t: Dwi; d: Dwi; anda: Dwi; img: string }[] = [
  {
    t: ["Lahan dan rencana", "Land and plan"],
    d: ["Kami melihat lahan, akses alat berat, dan titik sambung, lalu menyiapkan gambar, jadwal, dan biaya.", "We look at the land, heavy-equipment access and connection point, then prepare drawings, a schedule and a price."],
    anda: ["Gambar rencana dan penawaran", "Drawings and a quotation"],
    img: "/assets/judul/kontak-900.webp",
  },
  {
    t: ["Pondasi dan pembumian", "Foundations and earthing"],
    d: ["Pondasi dicor sesuai berat peralatan. Jaringan pembumian ditanam lebih dulu, sebelum tanah ditutup.", "Foundations are cast to suit the equipment weight. The earthing grid goes in first, before the ground is closed."],
    anda: ["Foto pekerjaan yang nanti tertutup tanah", "Photos of work that will end up underground"],
    img: "/assets/judul/panel/proyek.webp",
  },
  {
    t: ["Struktur baja berdiri", "Steelwork goes up"],
    d: ["Tiang dan balok baja dirangkai sebagai penyangga kabel dan peralatan tegangan tinggi.", "Steel columns and beams are assembled to carry the high-voltage lines and equipment."],
    anda: ["Kemajuan harian di Portal Klien", "Daily progress in the Client Portal"],
    img: "/assets/generated/img-1442c51ec5df0d6a.jpg",
  },
  {
    t: ["Trafo dan peralatan masuk", "Transformer and equipment arrive"],
    d: ["Trafo, pemutus, dan panel kendali diletakkan, disambung, lalu diperiksa satu per satu.", "The transformer, breakers and control panels are placed, connected and checked one by one."],
    anda: ["Daftar periksa tiap peralatan", "A checklist for every item"],
    img: "/assets/generated/img-13f06096ee3641a2.jpg",
  },
  {
    t: ["Uji, lalu menyala", "Tested, then switched on"],
    d: ["Semua peralatan diuji bersama Anda. Listrik dinyalakan bertahap setelah hasilnya memenuhi syarat.", "Everything is tested with you present. Power comes on in stages once the results pass."],
    anda: ["Laporan uji dan berita acara serah terima", "Test report and signed handover"],
    img: "/assets/judul/gardu-induk-900.webp",
  },
];

/** Perjalanan proyek gardu: foto di samping mengikuti tahap yang sedang dibaca. */
export function Tahapan({ L }: { L: 0 | 1 }) {
  const [aktif, setAktif] = useState(0);
  const daftar = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const amati = new IntersectionObserver(
      (e) => e.forEach((x) => x.isIntersecting && setAktif(Number((x.target as HTMLElement).dataset.i))),
      { rootMargin: "-45% 0px -45% 0px" },
    );
    daftar.current?.querySelectorAll("li").forEach((li) => amati.observe(li));
    return () => amati.disconnect();
  }, []);

  return (
    <section className="bg-white py-12 sm:py-16 lg:py-20">
      <div className="ant-section">
        <h2 className="u-h3 max-w-[18ch] text-[#0B192F]">{L ? "Five stages, one team" : "Lima tahap, satu tim"}</h2>
        <div className="mt-8 grid gap-x-16 lg:mt-4 lg:grid-cols-2">
          <ol ref={daftar}>
            {TAHAP.map((x, i) => (
              <li key={x.t[0]} data-i={i} className="border-t border-[#0B192F]/12 py-7 first:border-t-0 first:pt-0 lg:flex lg:min-h-[300px] lg:flex-col lg:justify-center lg:py-10">
                <img src={x.img} alt="" loading="lazy" width={900} height={600} className="mb-5 aspect-[16/10] w-full rounded-[14px] object-cover lg:hidden" />
                <div className={`transition-opacity duration-300 ${aktif === i ? "" : "lg:opacity-45"}`}>
                  <p className="text-[15px] font-medium text-[#15499A]">{L ? `Stage ${i + 1}` : `Tahap ${i + 1}`}</p>
                  <h3 className="mt-1.5 text-[24px] leading-[1.15] font-medium tracking-[-0.015em] text-[#0B192F] sm:text-[28px]">{x.t[L]}</h3>
                  <p className="mt-3 max-w-[46ch] text-[16.5px] leading-[1.55] text-[#243247]">{x.d[L]}</p>
                  <p className="mt-4 text-[15px] text-[#4A5568]">
                    {L ? "You receive: " : "Yang Anda terima: "}
                    <span className="font-medium text-[#0B192F]">{x.anda[L]}</span>
                  </p>
                </div>
              </li>
            ))}
          </ol>
          <div className="relative hidden lg:block" aria-hidden="true">
            <div className="sticky top-[104px] h-[min(560px,calc(100vh-150px))] overflow-hidden rounded-[18px] bg-[#0B1A33]">
              {TAHAP.map((x, i) => (
                <img key={x.t[0]} src={x.img} alt="" loading="lazy" className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${aktif === i ? "opacity-100" : "opacity-0"}`} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
