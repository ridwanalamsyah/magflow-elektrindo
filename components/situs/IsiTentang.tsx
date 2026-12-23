/* eslint-disable @next/next/no-img-element */
"use client";

import { TimMagflow } from "@/components/situs/IsiBerkala";
import type { IsiSitus } from "@/lib/server/situs-konten";
import { AntoraBtn, AntoraPageHeader, ShellSitus } from "@/components/situs/ShellSitus";
import { useBahasa } from "@/components/situs/BahasaContext";

const ANGKA = [
  { n: "2020", id: "Berdiri di Bandung", en: "Founded in Bandung" },
  { n: "70–500 kV", id: "Gardu induk ditangani", en: "Substation range" },
  { n: "65+", id: "Proyek selesai", en: "Projects delivered" },
  { n: "3 ISO", id: "Mutu, lingkungan, K3", en: "Quality, environment, safety" },
];

const NILAI = [
  { ikon: "M12 3l7 3v5c0 4.5-3 8.3-7 9.5-4-1.2-7-5-7-9.5V6l7-3z M9 12l2 2 4-4", id: "Keselamatan dulu", en: "Safety first", sub_id: "Nol kecelakaan kerja", sub_en: "Zero accidents" },
  { ikon: "M12 3v4 M12 17v4 M3 12h4 M17 12h4 M12 8a4 4 0 100 8 4 4 0 000-8z", id: "Teliti", en: "Precise", sub_id: "Alat ukur milik sendiri", sub_en: "Our own test equipment" },
  { ikon: "M7 11a3 3 0 100-6 3 3 0 000 6z M17 11a3 3 0 100-6 3 3 0 000 6z M2 20c0-3 2.2-5 5-5s5 2 5 5 M12 20c0-3 2.2-5 5-5s5 2 5 5", id: "Kooperatif", en: "Cooperative", sub_id: "Satu tim dengan PLN & EPC", sub_en: "One team with PLN & EPC" },
  { ikon: "M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h2v2h-2z M18 18h2v2h-2z", id: "Transparan", en: "Transparent", sub_id: "Progres & laporan bisa dipantau", sub_en: "Progress & reports you can follow" },
];

const SERTIFIKAT = [
  { k: "ISO 9001:2015", id: "Mutu", en: "Quality" },
  { k: "ISO 14001:2015", id: "Lingkungan", en: "Environment" },
  { k: "ISO 45001:2018", id: "K3", en: "OH&S" },
  { k: "SBU EL004 · IUJK", id: "Konstruksi elektrikal", en: "Electrical construction" },
];

const SEKTOR = [
  { img: "/assets/generated/img-13f06096ee3641a2.jpg", id: "Gardu induk", en: "Substations" },
  { img: "/assets/generated/img-69238ca7f2343e93.jpg", id: "Pembangkit & PLTS", en: "Power & solar" },
  { img: "/assets/generated/img-5272f6841272ec39.jpg", id: "Industri & manufaktur", en: "Industry" },
  { img: "/assets/generated/img-347402af3b67d3ea.jpg", id: "PLN & BUMN", en: "Utilities & SOEs" },
];

const TESTIMONI = [
  {
    kutip: "Appreciation for completing the KDL HSM#2 project on time and well received.",
    nama: "Gelar Caesar",
    peran: "Project Manager · PT. Siemens Indonesia",
    tanggal: "2018",
  },
  {
    kutip: "Appreciation for the successful completion of GI 150 kV Kentungan II, on time and well received.",
    nama: "Widyanto Puji Raharjo",
    peran: "Project Manager · PT. Multi Fabrindo Gemilang",
    tanggal: "2024",
  },
];

export function IsiTentang({ tim, kutipan }: { tim: IsiSitus[]; kutipan: IsiSitus[] }) {
  const { isEn } = useBahasa();

  return (
    <ShellSitus>
      <AntoraPageHeader
        eyebrow={isEn ? "About us" : "Tentang kami"}
        title={isEn ? "A power partner you can rely on." : "Mitra kelistrikan yang bisa Anda andalkan."}
        foto="/assets/judul/tentang.jpg"
        description={
          isEn
            ? "Substations, testing & commissioning, and solar PV across Indonesia since 2020."
            : "Gardu induk, pengujian & komisioning, dan PLTS di seluruh Indonesia sejak 2020."
        }
      />

      {/* Foto + angka kunci */}
      <section className="bg-white pt-10 sm:pt-14 lg:pt-20">
        <div className="ant-section">
          <div className="relative overflow-hidden rounded-[14px] bg-[#0B1A33]">
            <img
              src="/assets/generated/img-1442c51ec5df0d6a.jpg"
              alt={isEn ? "A 150 kV substation built by Magflow" : "Gardu Induk 150 kV yang dikerjakan Magflow"}
              width={1600}
              height={900}
              className="aspect-[4/3] w-full object-cover sm:aspect-[21/9]"
            />
            <div aria-hidden className="absolute inset-0 hidden bg-gradient-to-t from-black/75 via-black/10 to-transparent sm:block" />
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 p-5 sm:absolute sm:inset-x-0 sm:bottom-0 sm:grid-cols-4 sm:p-6 lg:p-8">
              {ANGKA.map((a) => (
                <div key={a.n} className="py-2 text-white sm:py-0">
                  <dt className="text-[28px] leading-none font-light tracking-[-0.02em] sm:text-[40px] lg:text-[52px]">{a.n}</dt>
                  <dd className="mt-2 text-[13px] text-white/75 sm:text-[14px]">{isEn ? a.en : a.id}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* Visi: satu kalimat besar */}
      <section className="bg-white py-12 sm:py-16 lg:py-20">
        <div className="ant-section grid gap-6 lg:grid-cols-12 lg:gap-x-2">
          <p className="mf-kaki-label !text-[#15499A] lg:col-span-3">{isEn ? "Our vision" : "Visi kami"}</p>
          <p data-muncul className="text-[26px] leading-[1.2] font-light tracking-[-0.01em] text-[#0B192F] sm:text-[36px] lg:col-span-9 lg:text-[44px]">
            {isEn
              ? "To be Indonesia's most reliable engineering partner for high-voltage power, commissioning, and solar energy."
              : "Menjadi mitra rekayasa kelistrikan, komisioning, dan energi surya yang paling andal di Indonesia."}
          </p>
        </div>
      </section>

      {/* Nilai kerja: ikon + judul singkat */}
      <section className="bg-[#F4F7FC] py-12 sm:py-16">
        <div className="ant-section">
          <h2 className="u-h3 text-[#0B192F]">{isEn ? "How we work" : "Cara kami bekerja"}</h2>
          <div className="mt-10 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {NILAI.map((n) => (
              <div key={n.id} data-muncul className="rounded-[14px] bg-white p-6">
                <span className="grid size-11 place-items-center rounded-[10px] bg-[#EBF3FC] text-[#15499A]">
                  <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d={n.ikon} />
                  </svg>
                </span>
                <h3 className="mt-6 text-[19px] font-medium text-[#0B192F]">{isEn ? n.en : n.id}</h3>
                <p className="mt-1.5 text-[14.5px] text-[#4A5568]">{isEn ? n.sub_en : n.sub_id}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Sektor: foto, bukan paragraf */}
      <section className="bg-white py-12 sm:py-16">
        <div className="ant-section">
          <h2 className="u-h3 text-[#0B192F]">{isEn ? "Sectors we serve" : "Sektor yang kami layani"}</h2>
          <div className="mt-10 grid grid-cols-2 gap-2 lg:grid-cols-4">
            {SEKTOR.map((s) => (
              <figure key={s.id} data-muncul className="relative overflow-hidden rounded-[14px] bg-[#0B1A33]">
                <img src={s.img} alt="" loading="lazy" width={600} height={750} className="aspect-[4/5] w-full object-cover" />
                <div aria-hidden className="absolute inset-0 hidden bg-gradient-to-t from-black/70 to-transparent" />
                <figcaption className="absolute inset-x-0 bottom-0 p-4 text-[16px] font-medium text-white sm:p-5 sm:text-[18px]">
                  {isEn ? s.en : s.id}
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <TimMagflow tim={tim} />

      {/* Sertifikasi: deret singkat */}
      <section className="bg-white pb-16 sm:pb-20">
        <div className="ant-section">
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {SERTIFIKAT.map((c) => (
              <div key={c.k} className="flex items-center justify-between gap-3 rounded-[14px] border border-[#15499A]/16 px-5 py-4">
                <span className="text-[15px] font-semibold text-[#0B192F]">{c.k}</span>
                <span className="text-[13px] text-[#4A5568]">{isEn ? c.en : c.id}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Apresiasi mitra: kutipan pendek */}
      <section className="bg-[#0B1A33] py-16 text-white sm:py-24">
        <div className="ant-section">
          <p className="mf-kaki-label" style={{ color: "rgba(255,255,255,.7)" }}>{isEn ? "Letters of recognition" : "Surat apresiasi mitra"}</p>
          <div className="mt-8 grid gap-2 md:grid-cols-2">
            {[...kutipan.map((k) => ({ kutip: k.isi, nama: k.judul, peran: k.keterangan, tanggal: k.tanggal.slice(0, 4) })), ...TESTIMONI].map((t) => (
              <figure key={t.nama} className="flex flex-col justify-between rounded-[14px] bg-white/[0.06] p-6 sm:p-8">
                <blockquote className="text-[20px] leading-[1.35] font-light sm:text-[24px]">“{t.kutip}”</blockquote>
                <figcaption className="mt-8 flex items-end justify-between gap-4 text-[14px]">
                  <span>
                    <span className="block font-medium">{t.nama}</span>
                    <span className="text-white/60">{t.peran}</span>
                  </span>
                  <span className="text-white/50 tabular-nums">{t.tanggal}</span>
                </figcaption>
              </figure>
            ))}
          </div>
          <div className="mt-10 flex flex-wrap gap-3">
            <AntoraBtn href="/assets/docs/company-profile-magflow-elektrindo-persada.pdf" variant="white-solid">
              {isEn ? "Company profile (PDF)" : "Profil perusahaan (PDF)"}
            </AntoraBtn>
            <AntoraBtn href="/karier" variant="white-outline">
              {isEn ? "Join the team" : "Bergabung dengan tim"}
            </AntoraBtn>
          </div>
        </div>
      </section>
    </ShellSitus>
  );
}
