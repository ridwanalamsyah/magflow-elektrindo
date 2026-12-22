/* eslint-disable @next/next/no-img-element */
"use client";

import type { IsiSitus } from "@/lib/server/situs-konten";
import { useBahasa } from "./BahasaContext";

const tanggal = (s: string, en: boolean) => {
  const d = new Date(`${s.slice(0, 10)}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? "" : new Intl.DateTimeFormat(en ? "en-GB" : "id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(d);
};

/** Kabar dari lapangan; hanya tampil bila sudah ada isinya di panel. */
export function KabarLapangan({ kabar }: { kabar: IsiSitus[] }) {
  const { isEn } = useBahasa();
  if (!kabar.length) return null;
  return (
    <section className="ant-section ant-mb">
      <h2 data-muncul className="u-h3 border-t border-[#15499A]/16 pt-[24px] text-[#0B192F]">
        {isEn ? "News from the field" : "Kabar dari lapangan"}
      </h2>
      <div className="mt-8 grid gap-x-6 gap-y-10 sm:mt-14 sm:grid-cols-2 lg:grid-cols-3">
        {kabar.slice(0, 3).map((k) => (
          <article key={k.id}>
            {k.foto && <img src={k.foto} alt="" loading="lazy" width={800} height={600} className="mb-4 aspect-[4/3] w-full rounded-[14px] object-cover" />}
            <p className="text-[13.5px] text-[#4A5568]">{[tanggal(k.tanggal, isEn), k.keterangan].filter(Boolean).join(" · ")}</p>
            <h3 className="u-pilat-20 mt-1.5 text-[#0B192F]">{k.judul}</h3>
            {k.isi && <p className="mt-2 text-[15px] leading-[1.55] text-[#243247]">{k.isi}</p>}
          </article>
        ))}
      </div>
    </section>
  );
}

/** Orang-orang di balik pekerjaan; hanya tampil bila sudah diisi di panel. */
export function TimMagflow({ tim }: { tim: IsiSitus[] }) {
  const { isEn } = useBahasa();
  if (!tim.length) return null;
  return (
    <section className="bg-white pb-16 sm:pb-20">
      <div className="ant-section">
        <h2 className="u-h3 text-[#0B192F]">{isEn ? "The people behind the work" : "Orang di balik pekerjaan"}</h2>
        <div className="mt-10 grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
          {tim.map((t) => (
            <figure key={t.id}>
              {t.foto ? <img src={t.foto} alt={t.judul} loading="lazy" width={600} height={750} className="aspect-[4/5] w-full rounded-[14px] object-cover" /> : <div className="aspect-[4/5] w-full rounded-[14px] bg-[#EBF3FC]" />}
              <figcaption className="mt-3">
                <span className="block text-[17px] font-medium text-[#0B192F]">{t.judul}</span>
                <span className="text-[14px] text-[#4A5568]">{t.keterangan}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
