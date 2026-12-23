/* eslint-disable @next/next/no-img-element */
"use client";

import Link from "next/link";
import { useBahasa } from "./BahasaContext";
import { Ajakan, DaftarTanya, Panah, TautanPanah } from "./Bagian";
import { AntoraPageHeader, ShellSitus, ukuranFotoJudul } from "./ShellSitus";
import type { ProyekItem } from "./data";
import { SEKTOR, TANYA_JAWAB } from "./isi-layanan";
import { PANDUAN, type IsiPanduan } from "./isi-panduan";

/** Kartu panduan: foto, judul, dan lama baca. */
export function KartuPanduan({ isi }: { isi: IsiPanduan[] }) {
  const { isEn } = useBahasa();
  const L = isEn ? 1 : 0;
  return (
    <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
      {isi.map((x) => (
        <Link key={x.slug} href={`/panduan/${x.slug}`} data-muncul className="group block">
          <div className="overflow-hidden rounded-[14px] bg-[#EBF3FC]">
            <img src={x.foto} srcSet={ukuranFotoJudul(x.foto)} sizes="(min-width: 1024px) 1100px, 100vw" alt="" loading="lazy" width={800} height={560} className="ant-photo-zoom aspect-[10/7] w-full object-cover" />
          </div>
          <h3 className="mt-5 text-[21px] leading-[1.25] font-medium tracking-[-0.01em] text-balance text-[#0B192F] group-hover:text-[#15499A]">{x.judul[L]}</h3>
          <p className="mt-2 text-[16px] leading-[1.5] text-[#4A5568]">{x.ringkas[L]}</p>
        </Link>
      ))}
    </div>
  );
}

export function DaftarPanduan() {
  const { isEn } = useBahasa();
  return (
    <ShellSitus>
      <AntoraPageHeader eyebrow={isEn ? "Guides" : "Panduan"} title={isEn ? "Practical power guides for your business." : "Panduan praktis kelistrikan untuk bisnis Anda."} description={isEn ? "Short guides on looking after your power, saving money and preparing for work." : "Panduan singkat untuk merawat aset, menekan biaya, dan mempersiapkan proyek."} foto="/assets/judul/panduan.jpg" />
      <section className="bg-white py-12 sm:py-16 lg:py-20">
        <div className="ant-section">
          <KartuPanduan isi={PANDUAN} />
        </div>
      </section>
      <Ajakan judul={isEn ? "Didn't find your answer?" : "Belum menemukan jawabannya?"} isi={isEn ? "Ask us directly. The first consultation is free." : "Tanyakan langsung kepada kami. Konsultasi awal gratis."} tombol={isEn ? "Contact us" : "Hubungi kami"} />
    </ShellSitus>
  );
}

export function BacaPanduan({ slug }: { slug: string }) {
  const { isEn } = useBahasa();
  const L = isEn ? 1 : 0;
  const x = PANDUAN.find((p) => p.slug === slug)!;
  const i = PANDUAN.indexOf(x);
  const lain = [1, 2, 3].map((n) => PANDUAN[(i + n) % PANDUAN.length]);
  return (
    <ShellSitus>
      <article className="bg-white pt-8 pb-16 sm:pt-12 sm:pb-24">
        <div className="ant-section">
          <div className="mx-auto max-w-[860px]">
            <Link href="/panduan" className="inline-flex min-h-[44px] items-center gap-2 text-[15px] font-medium text-[#15499A] underline-offset-4 hover:underline">
              <Panah className="rotate-180" />
              {isEn ? "All guides" : "Semua panduan"}
            </Link>
            <h1 className="mt-4 text-[36px] leading-[1.06] font-semibold tracking-[-0.03em] text-balance text-[#0B192F] sm:text-[52px] lg:text-[60px]">{x.judul[L]}</h1>
            <p className="mt-5 max-w-[56ch] text-[19px] leading-[1.5] text-[#4A5568] sm:text-[21px]">{x.ringkas[L]}</p>
            <p className="mt-4 text-[15px] text-[#4A5568]">{isEn ? `${x.menit} minute read` : `Dibaca ${x.menit} menit`}</p>
          </div>
          <img src={x.foto} srcSet={ukuranFotoJudul(x.foto)} sizes="(min-width: 1024px) 1100px, 100vw" alt="" width={1400} height={700} className="mx-auto mt-10 aspect-[4/3] w-full max-w-[1100px] rounded-[14px] object-cover sm:mt-14 sm:aspect-[2/1]" />
          <div className="mx-auto mt-12 max-w-[680px] sm:mt-16">
            {x.bagian.map((b) => (
              <section key={b.t[0]} className="mb-12">
                <h2 className="text-[25px] leading-[1.2] font-semibold tracking-[-0.02em] text-[#0B192F] sm:text-[30px]">{b.t[L]}</h2>
                {b.p?.map((t) => (
                  <p key={t[0]} className="mt-4 text-[18px] leading-[1.7] text-[#243247]">
                    {t[L]}
                  </p>
                ))}
                {b.daftar && (
                  <ul className="mt-5 space-y-3.5">
                    {b.daftar.map((t) => (
                      <li key={t[0]} className="flex gap-4 text-[18px] leading-[1.55] text-[#243247]">
                        <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden className="mt-[6px] shrink-0 text-[#2F6BFF]">
                          <path d="M2.5 9.5l4 4 9-9.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        {t[L]}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
            {x.sumber && (
              <p className="border-t border-[#0B192F]/12 pt-5 text-[15px] leading-[1.6] text-[#4A5568]">
                {isEn ? "Source: " : "Sumber: "}
                <a href={x.sumber.url} target="_blank" rel="noopener noreferrer" className="text-[#15499A] underline underline-offset-4">
                  {x.sumber.nama}
                </a>
                . {isEn ? "Rules can change, so check the latest version." : "Aturan dapat berubah, jadi periksa versi terbarunya."}
              </p>
            )}
            <div className="mt-8">
              <TautanPanah href={x.lanjut.href}>{x.lanjut.teks[L]}</TautanPanah>
            </div>
          </div>
        </div>
      </article>
      <section className="bg-[#F4F6F9] py-12 sm:py-16 lg:py-20">
        <div className="ant-section">
          <h2 className="u-h3 mb-10 text-[#0B192F] sm:mb-14">{isEn ? "Read next" : "Baca berikutnya"}</h2>
          <KartuPanduan isi={lain} />
        </div>
      </section>
    </ShellSitus>
  );
}

export function TanyaJawab() {
  const { isEn } = useBahasa();
  const L = isEn ? 1 : 0;
  return (
    <ShellSitus>
      <AntoraPageHeader eyebrow={isEn ? "Questions" : "Tanya jawab"} title={isEn ? "Answers before you decide." : "Jawaban sebelum Anda memutuskan."} description={isEn ? "Quotes, outages, documents and warranty, explained openly." : "Penawaran, jadwal padam, dokumen, dan garansi, dijelaskan secara terbuka."} foto="/assets/judul/tanya-jawab.jpg" />
      <section className="bg-white py-12 sm:py-16 lg:py-20">
        <div className="ant-section space-y-16 sm:space-y-24">
          {TANYA_JAWAB.map((g) => (
            <div key={g.judul[0]} className="grid gap-6 lg:grid-cols-12">
              <h2 data-muncul className="u-h3 text-[#0B192F] lg:col-span-4">
                {g.judul[L]}
              </h2>
              <div className="lg:col-span-8">
                <DaftarTanya isi={g.isi} />
              </div>
            </div>
          ))}
        </div>
      </section>
      <Ajakan judul={isEn ? "Still have a question?" : "Masih ada pertanyaan?"} isi={isEn ? "Write to us and our team will get back to you." : "Tulis kepada kami, tim kami akan membalas."} tombol={isEn ? "Contact us" : "Hubungi kami"} />
    </ShellSitus>
  );
}

export function HalamanSektor({ proyek }: { proyek: ProyekItem[] }) {
  const { isEn } = useBahasa();
  const L = isEn ? 1 : 0;
  return (
    <ShellSitus>
      <AntoraPageHeader eyebrow={isEn ? "Sectors" : "Sektor"} title={isEn ? "Power solutions for every industry." : "Solusi kelistrikan untuk setiap industri."} description={isEn ? "Find your industry and see how we usually help." : "Setiap sektor punya tuntutan berbeda. Temukan bidang Anda dan lihat cara kami menanganinya."} foto="/assets/judul/sektor.jpg" />
      <div className="bg-white">
        {SEKTOR.map((s, i) => (
          <section key={s.id} id={s.id} className="scroll-mt-16 py-14 first:pt-20 last:pb-24 sm:py-20 sm:first:pt-28">
            <div className="ant-section grid items-center gap-8 lg:grid-cols-12 lg:gap-14">
              <div data-muncul className={`overflow-hidden rounded-[14px] lg:col-span-7 ${i % 2 ? "lg:order-2" : ""}`}>
                <img src={s.foto} srcSet={ukuranFotoJudul(s.foto)} sizes="(min-width: 1024px) 560px, 100vw" alt="" loading={i ? "lazy" : "eager"} width={1100} height={760} className="aspect-[4/3] w-full object-cover" />
              </div>
              <div className="lg:col-span-5">
                <h2 data-muncul className="u-h3 text-[#0B192F]">
                  {s.nama[L]}
                </h2>
                <p className="mt-4 text-[18px] leading-[1.55] text-[#243247]">{s.tantangan[L]}</p>
                <ul className="mt-6 border-t border-[#0B192F]/12">
                  {s.bantuan.map((b) => (
                    <li key={b[0]} className="border-b border-[#0B192F]/12 py-3.5 text-[16px] text-[#0B192F]">
                      {b[L]}
                    </li>
                  ))}
                </ul>
                <TautanPanah href={`/layanan/${s.layanan}`} className="mt-5">
                  {isEn ? "See the service" : "Lihat layanannya"}
                </TautanPanah>
                <p className="mt-5 text-[15px] text-[#4A5568]">{isEn ? "Related projects" : "Proyek terkait"}</p>
                <ul>
                  {s.proyek.map((id) => {
                    const p = proyek.find((x) => x.id === id);
                    return (
                      p && (
                        <li key={id}>
                          <Link href={`/proyek/${id}`} className="inline-flex min-h-[44px] items-center text-[16px] leading-[1.35] text-[#0B192F] underline decoration-[#0B192F]/25 underline-offset-4 hover:text-[#15499A]">
                            {(isEn ? p.enText : p.idText).title}
                          </Link>
                        </li>
                      )
                    );
                  })}
                </ul>
              </div>
            </div>
          </section>
        ))}
      </div>
      <Ajakan judul={isEn ? "Is your field not listed?" : "Sektor Anda belum tercantum?"} isi={isEn ? "Tell us about your site. If it runs on electricity, there is probably something we can do." : "Sampaikan kebutuhan Anda. Tim kami akan menyiapkan solusi yang sesuai."} tombol={isEn ? "Contact us" : "Hubungi kami"} />
    </ShellSitus>
  );
}
