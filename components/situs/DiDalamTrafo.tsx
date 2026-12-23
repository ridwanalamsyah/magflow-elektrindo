"use client";

import { useBahasa } from "./BahasaContext";
import { Ajakan, KartuProyek, TautanPanah } from "./Bagian";
import { Kisah3D } from "./Kisah3D";
import { ShellSitus } from "./ShellSitus";
import type { ProyekItem } from "./data";
import { FOTO_3D, KISAH_TRAFO, type Dwi } from "./isi-layanan";

const BAGIAN: { t: Dwi; d: Dwi }[] = [
  { t: ["Inti besi", "Iron core"], d: ["Ratusan lembar baja tipis yang ditumpuk. Tugasnya mengarahkan medan magnet dari kumparan satu ke kumparan lain.", "Hundreds of thin steel sheets stacked together. They guide the magnetic field from one winding to the other."] },
  { t: ["Kumparan tembaga", "Copper windings"], d: ["Kalau lilitan sisi masuk sepuluh kali lebih banyak dari sisi keluar, tegangannya turun menjadi sepersepuluh.", "If the input side has ten times as many turns as the output, the voltage drops to one tenth."] },
  { t: ["Kertas pembungkus", "Paper insulation"], d: ["Lapisan kertas menjaga kumparan tidak saling bersentuhan. Usia trafo sangat ditentukan oleh kondisi kertas ini.", "Layers of paper keep windings apart. The condition of this paper largely decides how long a transformer lives."] },
  { t: ["Minyak", "Oil"], d: ["Mendinginkan sekaligus menyekat. Karena menyentuh semua bagian dalam, minyak menjadi petunjuk kesehatan trafo.", "It cools and insulates. Because it touches everything inside, the oil shows how healthy the transformer is."] },
];

export function DiDalamTrafo({ proyek }: { proyek: ProyekItem[] }) {
  const { isEn } = useBahasa();
  const L = isEn ? 1 : 0;
  return (
    <ShellSitus>
      <h1 className="sr-only">{isEn ? "Inside a power transformer" : "Di dalam trafo"}</h1>
      <Kisah3D isEn={isEn} mode="trafo" bab={KISAH_TRAFO} label={["Di dalam trafo", "Inside a transformer"]} foto={FOTO_3D.trafo} puncak />

      <section className="bg-white py-12 sm:py-16 lg:py-20">
        <div className="ant-section grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h2 data-muncul className="u-h3 max-w-[14ch] text-[#0B192F] lg:sticky lg:top-28">
              {isEn ? "Four parts that do the work" : "Empat bagian yang bekerja"}
            </h2>
          </div>
          <dl className="lg:col-span-7">
            {BAGIAN.map((b) => (
              <div key={b.t[0]} data-muncul className="border-t border-[#0B192F]/12 py-8 last:border-b sm:py-10">
                <dt className="text-[24px] font-light tracking-[-0.01em] text-[#0B192F] sm:text-[32px]">{b.t[L]}</dt>
                <dd className="mt-3 max-w-[54ch] text-[17px] leading-[1.6] text-[#243247]">{b.d[L]}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="bg-[#2F6BFF] py-16 text-white sm:py-24">
        <div className="ant-section grid items-end gap-8 lg:grid-cols-12">
          <p data-muncul className="text-[28px] leading-[1.18] font-light tracking-[-0.01em] sm:text-[42px] lg:col-span-9 lg:text-[52px]">
            {isEn ? "A transformer rarely fails without warning. The skill is in noticing early." : "Trafo jarang rusak tanpa tanda. Yang penting, tandanya dikenali lebih awal."}
          </p>
          <div className="lg:col-span-3 lg:justify-self-end">
            <TautanPanah href="/panduan/tanda-trafo-perlu-diperiksa" className="!text-white">
              {isEn ? "Read the seven signs" : "Baca tujuh tandanya"}
            </TautanPanah>
          </div>
        </div>
      </section>

      {proyek.length > 0 && (
        <section className="bg-white py-12 sm:py-16 lg:py-20">
          <div className="ant-section">
            <h2 data-muncul className="u-h3 mb-10 text-[#0B192F] sm:mb-14">
              {isEn ? "Related work" : "Pekerjaan yang berkaitan"}
            </h2>
            <KartuProyek proyek={proyek} />
          </div>
        </section>
      )}

      <Ajakan
        foto="/assets/judul/pemeliharaan.jpg"
        href="/layanan/pemeliharaan"
        judul={isEn ? "When was yours last checked?" : "Kapan trafo Anda terakhir diperiksa?"}
        isi={isEn ? "We start with a condition check, then suggest what really needs doing." : "Kami mulai dari pemeriksaan kondisi, lalu menyarankan apa yang memang perlu dikerjakan."}
        tombol={isEn ? "See maintenance" : "Lihat pemeliharaan"}
      />
    </ShellSitus>
  );
}
