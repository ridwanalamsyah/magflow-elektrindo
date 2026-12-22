/* eslint-disable @next/next/no-img-element */
"use client";

import Link from "next/link";
import { useBahasa } from "./BahasaContext";
import { WA_NUMBER, type ProyekItem } from "./data";
import { SebelumSesudah } from "./SebelumSesudah";
import { AntoraBtn, ShellSitus } from "./ShellSitus";
import { WILAYAH } from "./wilayah";

export function CeritaProyek({ proyek: p, serupa }: { proyek: ProyekItem; serupa: ProyekItem[] }) {
  const { isEn } = useBahasa();
  const t = isEn ? p.enText : p.idText;
  const w = WILAYAH.find((x) => x.id === p.wilayah);
  const fakta = [
    [isEn ? "Client" : "Klien", p.client],
    [isEn ? "Location" : "Lokasi", w ? (isEn ? w.en : w.nama) : ""],
    [isEn ? "Year" : "Tahun", p.year],
    [isEn ? "Type of work" : "Jenis pekerjaan", p.badge],
  ].filter(([, v]) => v);
  const bab = [
    [isEn ? "What the client needed" : "Yang dibutuhkan klien", p.kebutuhan],
    [isEn ? "What we did" : "Yang kami kerjakan", t.desc],
    [isEn ? "The result" : "Hasilnya", p.hasil],
  ].filter(([, v]) => v);

  return (
    <ShellSitus>
      <article className="bg-white pt-8 pb-16 sm:pt-12 sm:pb-24">
        <div className="ant-section">
          <Link href="/proyek" className="inline-flex min-h-[44px] items-center gap-2 text-[15px] font-medium text-[#15499A] underline-offset-4 hover:underline">
            <svg width="14" height="11" viewBox="0 0 12 10" fill="none" aria-hidden className="rotate-180">
              <path d="M0.75 5H10.5M10.5 5L6.5 1M10.5 5L6.5 9" stroke="currentColor" strokeWidth="1.3" />
            </svg>
            {isEn ? "All projects" : "Semua proyek"}
          </Link>
          <h1 className="mt-4 max-w-[22ch] text-[34px] leading-[1.06] font-semibold tracking-[-0.03em] text-balance text-[#0B192F] sm:text-[48px] lg:text-[60px]">{t.title}</h1>

          <div className="mt-8 sm:mt-12">
            {p.fotoSebelum ? <SebelumSesudah sebelum={p.fotoSebelum} sesudah={p.img} judul={t.title} /> : <img src={p.img} alt={t.title} width={1600} height={900} className="aspect-[4/3] w-full rounded-[14px] object-cover sm:aspect-[16/9]" />}
          </div>

          <div className="mt-10 grid gap-10 sm:mt-16 lg:grid-cols-12 lg:gap-x-12">
            <dl className="grid grid-cols-2 content-start gap-x-6 gap-y-6 lg:col-span-4 lg:grid-cols-1">
              {fakta.map(([k, v]) => (
                <div key={k}>
                  <dt className="text-[14px] text-[#4A5568]">{k}</dt>
                  <dd className="mt-1 text-[17px] leading-[1.35] font-medium text-[#0B192F]">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="space-y-10 lg:col-span-8">
              {bab.map(([k, v]) => (
                <section key={k}>
                  <h2 className="u-pilat-20 text-[#0B192F]">{k}</h2>
                  <p className="mt-3 max-w-[62ch] text-[17px] leading-[1.65] whitespace-pre-line text-[#243247] sm:text-[18px]">{v}</p>
                </section>
              ))}
              <AntoraBtn href={`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(`Halo PT. Magflow Elektrindo Persada, saya ingin berkonsultasi untuk pekerjaan serupa "${p.idText.title}".`)}`} variant="black-solid" external>
                {isEn ? "Ask about similar work" : "Tanya pekerjaan serupa"}
              </AntoraBtn>
            </div>
          </div>
        </div>
      </article>

      <section className="bg-[#F4F6F9] py-14 sm:py-20">
        <div className="ant-section">
          <h2 className="u-h3 text-[#0B192F]">{isEn ? "Other projects" : "Proyek lainnya"}</h2>
          <div className="mt-8 grid gap-x-6 gap-y-10 sm:mt-12 sm:grid-cols-3">
            {serupa.map((s) => (
              <Link key={s.id} href={`/proyek/${s.id}`} className="group">
                <img src={s.img} alt="" loading="lazy" width={800} height={600} className="aspect-[4/3] w-full rounded-[14px] object-cover" />
                <h3 className="mt-4 text-[18px] leading-[1.35] font-medium text-[#0B192F] group-hover:text-[#15499A]">{(isEn ? s.enText : s.idText).title}</h3>
                <p className="mt-1 text-[14px] text-[#4A5568]">
                  {s.client} · {s.year}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </ShellSitus>
  );
}
