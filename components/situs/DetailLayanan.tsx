/* eslint-disable @next/next/no-img-element */
"use client";

import Link from "next/link";
import { useBahasa } from "./BahasaContext";
import { DaftarTanya, KartuProyek, Panah, TautanPanah } from "./Bagian";
import { FormProspek } from "./FormProspek";
import { AntoraBtn, AntoraPageHeader, ShellSitus, ukuranFotoJudul } from "./ShellSitus";
import type { ProyekItem } from "./data";
import { type IsiLayanan, LAYANAN } from "./isi-layanan";
import { CekTrafo } from "./layanan/CekTrafo";
import { ContohHasil } from "./layanan/ContohHasil";
import { HematCepat } from "./layanan/HematCepat";
import { LayarGardu } from "./layanan/LayarGardu";
import { PabrikSentuh } from "./layanan/PabrikSentuh";
import { Tahapan } from "./layanan/Tahapan";

type Props = { x: IsiLayanan; L: 0 | 1 };
const JARAK = "py-12 sm:py-16 lg:py-20";

function Judul({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <h2 data-muncul className={`u-h3 text-[#0B192F] ${className}`}>
      {children}
    </h2>
  );
}

function TombolTanya({ L, terang = true }: { L: 0 | 1; terang?: boolean }) {
  return (
    <AntoraBtn href="#tanya-kami" variant={terang ? "white-solid" : "black-solid"} direction="down">
      {L ? "Talk to us" : "Konsultasi gratis"}
    </AntoraBtn>
  );
}

/* ---------- Bagian yang susunannya bisa dipilih tiap layanan ---------- */

function CocokBaris({ x, L }: Props) {
  return (
    <div className="grid gap-8 md:grid-cols-3 lg:gap-12">
      {x.cocok.map((c) => (
        <p key={c[0]} data-muncul className="border-t-2 border-[#15499A] pt-5 text-[19px] leading-[1.4] text-[#0B192F]">
          {c[L]}
        </p>
      ))}
    </div>
  );
}

function CocokFoto({ x, L, foto }: Props & { foto: string }) {
  return (
    <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
      <img data-muncul src={foto} alt="" loading="lazy" width={900} height={700} className="aspect-[4/3] w-full rounded-[18px] object-cover" />
      <div>
        <Judul>{L ? "Is this for you?" : "Tepat untuk kebutuhan ini"}</Judul>
        <ul className="mt-6">
          {x.cocok.map((c) => (
            <li key={c[0]} data-muncul className="border-t border-[#0B192F]/12 py-4 text-[18px] leading-[1.45] text-[#0B192F] last:border-b">
              {c[L]}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function LingkupPetak({ x, L }: Props) {
  return (
    <div className="grid gap-x-12 gap-y-8 sm:grid-cols-2">
      {x.lingkup.map((b) => (
        <div key={b.t[0]} data-muncul>
          <h3 className="text-[20px] font-medium text-[#0B192F]">{b.t[L]}</h3>
          <p className="mt-2 max-w-[44ch] text-[16px] leading-[1.55] text-[#243247]">{b.d[L]}</p>
        </div>
      ))}
    </div>
  );
}

function LingkupBaris({ x, L }: Props) {
  return (
    <dl>
      {x.lingkup.map((b) => (
        <div key={b.t[0]} data-muncul className="grid gap-1.5 border-t border-[#0B192F]/12 py-5 last:border-b sm:grid-cols-12 sm:gap-8">
          <dt className="text-[20px] font-medium text-[#0B192F] sm:col-span-5">{b.t[L]}</dt>
          <dd className="text-[16.5px] leading-[1.55] text-[#243247] sm:col-span-7">{b.d[L]}</dd>
        </div>
      ))}
    </dl>
  );
}

function Langkah({ x, L }: Props) {
  return (
    <ol className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
      {x.langkah.map((b, i) => (
        <li key={b.t[0]} data-muncul>
          <h3 className="text-[19px] font-medium text-[#0B192F]">
            <span className="mr-2 text-[#15499A] tabular-nums">{i + 1}.</span>
            {b.t[L]}
          </h3>
          <p className="mt-2 text-[16px] leading-[1.5] text-[#243247]">{b.d[L]}</p>
        </li>
      ))}
    </ol>
  );
}

function Proyek({ proyek, L }: { proyek: ProyekItem[]; L: 0 | 1 }) {
  if (!proyek.length) return null;
  return (
    <section className={`bg-white ${JARAK}`}>
      <div className="ant-section">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 sm:mb-10">
          <Judul>{L ? "Work we have done" : "Pengalaman kami"}</Judul>
          <TautanPanah href="/proyek">{L ? "All projects" : "Semua proyek"}</TautanPanah>
        </div>
        <KartuProyek proyek={proyek} />
      </div>
    </section>
  );
}

/** Satu proyek ditampilkan besar, sisanya sebagai daftar. */
function ProyekUtama({ proyek, L }: { proyek: ProyekItem[]; L: 0 | 1 }) {
  const [p, ...sisa] = proyek;
  if (!p) return null;
  const teks = (q: ProyekItem) => (L ? q.enText : q.idText).title;
  return (
    <section className={`bg-white ${JARAK}`}>
      <div className="ant-section grid gap-8 lg:grid-cols-12 lg:gap-14">
        <Link href={`/proyek/${p.id}`} data-muncul className="group block lg:col-span-7">
          <div className="overflow-hidden rounded-[18px] bg-[#EBF3FC]">
            <img src={p.img} alt="" loading="lazy" width={1000} height={640} className="ant-photo-zoom aspect-[16/10] w-full object-cover" />
          </div>
          <h3 className="mt-4 text-[22px] leading-[1.25] font-medium text-[#0B192F] group-hover:text-[#15499A]">{teks(p)}</h3>
          <p className="mt-1 text-[15px] text-[#4A5568]">
            {p.client} · {p.year}
          </p>
        </Link>
        <div className="lg:col-span-5">
          <Judul>{L ? "Work we have done" : "Pengalaman kami"}</Judul>
          <ul className="mt-6">
            {sisa.map((q) => (
              <li key={q.id} className="border-t border-[#0B192F]/12">
                <Link href={`/proyek/${q.id}`} className="block py-4 hover:text-[#15499A]">
                  <span className="block text-[18px] leading-[1.35] font-medium">{teks(q)}</span>
                  <span className="mt-1 block text-[15px] text-[#4A5568]">
                    {q.client} · {q.year}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <TautanPanah href="/proyek" className="mt-2">{L ? "All projects" : "Semua proyek"}</TautanPanah>
        </div>
      </div>
    </section>
  );
}

/* ---------- Lima halaman ---------- */

function GarduInduk({ x, L, proyek }: Props & { proyek: ProyekItem[] }) {
  return (
    <>
      <AntoraPageHeader eyebrow={x.nama[L]} title={x.judul[L]} description={x.ringkas[L]} foto={x.foto}>
        <TombolTanya L={L} />
      </AntoraPageHeader>
      <Tahapan L={L} />
      <section className={`bg-[#F4F6F9] ${JARAK}`}>
        <div className="ant-section">
          <Judul className="mb-8 sm:mb-10">{L ? "Is this for you?" : "Tepat untuk kebutuhan ini"}</Judul>
          <CocokBaris x={x} L={L} />
        </div>
      </section>
      <Proyek proyek={proyek} L={L} />
    </>
  );
}

function Instalasi({ x, L, proyek }: Props & { proyek: ProyekItem[] }) {
  return (
    <>
      <section className="bg-white pt-10 pb-12 sm:pt-14 sm:pb-16 lg:pb-20">
        <div className="ant-section">
          <div className="grid items-end gap-6 lg:grid-cols-12 lg:gap-12">
            <h1 className="text-[40px] leading-[1.03] font-semibold tracking-[-0.035em] text-balance text-[#0B192F] sm:text-[52px] lg:col-span-7 lg:text-[60px]">{x.judul[L]}</h1>
            <div className="lg:col-span-5">
              <p className="max-w-[44ch] text-[17px] leading-[1.55] text-[#243247] sm:text-[19px]">{x.ringkas[L]}</p>
              <div className="mt-6">
                <TombolTanya L={L} terang={false} />
              </div>
            </div>
          </div>
          <p className="mt-10 mb-4 text-[16px] font-medium text-[#0B192F] lg:mt-14">{L ? "Tap a number to see what we do there." : "Pilih angka untuk melihat lingkup pekerjaan kami di setiap titik."}</p>
          <PabrikSentuh L={L} />
        </div>
      </section>
      <section className={`bg-[#F4F6F9] ${JARAK}`}>
        <div className="ant-section">
          <CocokFoto x={x} L={L} foto={x.foto} />
          <div className="mt-12 border-t border-[#0B192F]/12 pt-10 lg:mt-16 lg:pt-12">
            <Langkah x={x} L={L} />
          </div>
        </div>
      </section>
      <ProyekUtama proyek={proyek} L={L} />
    </>
  );
}

function Plts({ x, L, proyek }: Props & { proyek: ProyekItem[] }) {
  return (
    <>
      <section className="relative isolate overflow-hidden bg-[#0B1A33] text-white">
        <img src="/assets/generated/img-5272f6841272ec39.jpg" alt="" className="absolute inset-0 -z-20 h-full w-full object-cover object-bottom" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(8,32,72,0.9)_0%,rgba(8,40,90,0.62)_52%,rgba(8,40,90,0.1)_100%)]" />
        <div className="ant-section grid items-center gap-10 py-12 sm:py-16 lg:grid-cols-12 lg:py-20">
          <div className="lg:col-span-7">
            <h1 className="max-w-[14ch] text-[40px] leading-[1.03] font-semibold tracking-[-0.035em] sm:text-[52px] lg:text-[60px]">{x.judul[L]}</h1>
            <p className="mt-5 max-w-[42ch] text-[17px] leading-[1.55] text-white/90 sm:text-[19px]">{x.ringkas[L]}</p>
            <div className="mt-8">
              <TombolTanya L={L} />
            </div>
          </div>
          <div className="lg:col-span-5">
            <HematCepat L={L} />
          </div>
        </div>
      </section>
      <section className={`bg-white ${JARAK}`}>
        <div className="ant-section grid gap-8 lg:grid-cols-12 lg:gap-14">
          <Judul className="lg:col-span-4">{L ? "What we take care of" : "Lingkup pekerjaan"}</Judul>
          <div className="lg:col-span-8">
            <LingkupPetak x={x} L={L} />
          </div>
        </div>
      </section>
      {proyek[0] && (
        <section className="relative isolate overflow-hidden bg-[#0B1A33] text-white">
          <img src={proyek[0].img} alt="" loading="lazy" className="absolute inset-0 -z-20 h-full w-full object-cover" />
          <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-[#071429]/92 via-[#071429]/45 to-transparent" />
          <div className="ant-section flex min-h-[440px] flex-col justify-end pt-32 pb-10 sm:min-h-[540px] sm:pb-14">
            <h2 className="u-h3 max-w-[20ch]">{(L ? proyek[0].enText : proyek[0].idText).title}</h2>
            <p className="mt-3 text-[16px] text-white/85">
              {proyek[0].client} · {proyek[0].year}
            </p>
            <div className="mt-6">
              <AntoraBtn href={`/proyek/${proyek[0].id}`} variant="white-solid">
                {L ? "See the project" : "Lihat proyeknya"}
              </AntoraBtn>
            </div>
          </div>
        </section>
      )}
      <section className={`bg-white ${JARAK}`}>
        <div className="ant-section">
          <Judul className="mb-8 sm:mb-10">{L ? "Is this for you?" : "Tepat untuk kebutuhan ini"}</Judul>
          <CocokBaris x={x} L={L} />
        </div>
      </section>
    </>
  );
}

function Pemeliharaan({ x, L, proyek }: Props & { proyek: ProyekItem[] }) {
  return (
    <>
      <section className="bg-[#DFE8F5] py-10 sm:py-14 lg:py-20">
        <div className="ant-section grid items-start gap-9 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-6">
            <h1 className="max-w-[13ch] text-[40px] leading-[1.03] font-semibold tracking-[-0.035em] text-[#0B192F] sm:text-[52px] lg:text-[60px]">{x.judul[L]}</h1>
            <p className="mt-5 max-w-[42ch] text-[17px] leading-[1.55] text-[#243247] sm:text-[19px]">{x.ringkas[L]}</p>
            <p className="mt-6 max-w-[42ch] text-[17px] leading-[1.55] font-medium text-[#0B192F]">{L ? "Does your transformer need a check? Answer five questions." : "Apakah trafo Anda perlu diperiksa? Jawab lima pertanyaan."}</p>
            <img src={x.foto} srcSet={ukuranFotoJudul(x.foto)} sizes="(min-width: 1024px) 1100px, 100vw" alt="" width={1000} height={560} className="mt-8 hidden aspect-[16/9] w-full rounded-[18px] object-cover lg:block" />
          </div>
          <div className="lg:col-span-6">
            <CekTrafo L={L} />
          </div>
        </div>
      </section>
      <section className={`bg-white ${JARAK}`}>
        <div className="ant-section grid gap-8 lg:grid-cols-12 lg:gap-14">
          <Judul className="lg:col-span-4">{L ? "What we look after" : "Lingkup perawatan"}</Judul>
          <div className="lg:col-span-8">
            <LingkupBaris x={x} L={L} />
          </div>
        </div>
      </section>
      <section className="bg-white pb-12 sm:pb-16 lg:pb-20">
        <div className="ant-section">
          <Link href="/di-dalam-trafo" data-muncul className="group relative isolate flex min-h-[340px] items-end overflow-hidden rounded-[18px] bg-[#071429] p-6 text-white sm:min-h-[400px] sm:p-10">
            <img src="/assets/jelajah-trafo.webp" alt="" loading="lazy" className="ant-photo-zoom absolute inset-0 -z-20 h-full w-full object-cover" />
            <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-[#071429]/90 to-transparent" />
            <span className="flex w-full flex-wrap items-end justify-between gap-4">
              <span className="u-h3 max-w-[16ch]">{L ? "See inside a transformer" : "Lihat isi di dalam trafo"}</span>
              <span className="inline-flex items-center gap-2.5 text-[16px] font-medium">
                {L ? "Open the 3D view" : "Buka tampilan 3D"}
                <Panah className="transition-transform duration-200 group-hover:translate-x-1" />
              </span>
            </span>
          </Link>
        </div>
      </section>
      <section className={`bg-[#F4F6F9] ${JARAK}`}>
        <div className="ant-section">
          <Judul className="mb-8 sm:mb-10">{L ? "How we deliver" : "Alur pengerjaan"}</Judul>
          <Langkah x={x} L={L} />
        </div>
      </section>
      <ProyekUtama proyek={proyek} L={L} />
    </>
  );
}

function Otomasi({ x, L, proyek }: Props & { proyek: ProyekItem[] }) {
  return (
    <>
      <section className="bg-white pt-10 sm:pt-14">
        <div className="ant-section">
          <div className="max-w-[820px]">
            <h1 className="text-[40px] leading-[1.03] font-semibold tracking-[-0.035em] text-balance text-[#0B192F] sm:text-[52px] lg:text-[60px]">{x.judul[L]}</h1>
            <p className="mt-5 max-w-[48ch] text-[17px] leading-[1.55] text-[#243247] sm:text-[19px]">{x.ringkas[L]}</p>
            <div className="mt-7">
              <TombolTanya L={L} terang={false} />
            </div>
          </div>
          <img src={x.foto} srcSet={ukuranFotoJudul(x.foto)} sizes="(min-width: 1024px) 1100px, 100vw" alt="" width={2000} height={900} className="mt-10 aspect-[4/3] w-full rounded-t-[18px] object-cover sm:aspect-[21/9] lg:mt-14" />
        </div>
      </section>
      <LayarGardu L={L} />
      <section className={`bg-white ${JARAK}`}>
        <div className="ant-section">
          <Judul className="mb-8 max-w-[18ch] sm:mb-10">{L ? "From the equipment to your screen" : "Dari peralatan sampai ke layar Anda"}</Judul>
          <ol className="mf-alur grid lg:grid-cols-4">
            {x.lingkup.map((b) => (
              <li key={b.t[0]} className="relative border-l-2 border-[#15499A]/30 pb-8 pl-6 last:pb-0 lg:border-t-2 lg:border-l-0 lg:pt-7 lg:pr-8 lg:pb-0 lg:pl-0">
                <span aria-hidden className="absolute top-1.5 -left-[7px] size-3 rounded-[3px] bg-[#15499A] lg:-top-[7px] lg:left-0" />
                <h3 className="text-[20px] font-medium text-[#0B192F]">{b.t[L]}</h3>
                <p className="mt-2 max-w-[40ch] text-[16px] leading-[1.55] text-[#243247]">{b.d[L]}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <section className={`bg-[#F4F6F9] ${JARAK}`}>
        <div className="ant-section">
          <Judul className="mb-8 sm:mb-10">{L ? "Is this for you?" : "Tepat untuk kebutuhan ini"}</Judul>
          <CocokBaris x={x} L={L} />
        </div>
      </section>
      <Proyek proyek={proyek} L={L} />
    </>
  );
}

const HALAMAN: Record<string, (p: Props & { proyek: ProyekItem[] }) => React.ReactNode> = {
  "gardu-induk": GarduInduk,
  "instalasi-listrik": Instalasi,
  plts: Plts,
  pemeliharaan: Pemeliharaan,
  "otomasi-gardu": Otomasi,
};

/** Tiap layanan punya pembuka dan isi utama sendiri; hanya tanya jawab dan formulir di akhir yang sama. */
export function DetailLayanan({ slug, proyek }: { slug: string; proyek: ProyekItem[] }) {
  const { isEn } = useBahasa();
  const L = isEn ? 1 : 0;
  const x = LAYANAN.find((l) => l.slug === slug)!;
  const lain = LAYANAN.filter((l) => l.slug !== slug);
  const Isi = HALAMAN[slug];

  return (
    <ShellSitus>
      <Isi x={x} L={L} proyek={proyek} />

      {(slug === "pemeliharaan" || slug === "instalasi-listrik") && <ContohHasil L={L} />}

      <section className={`bg-white ${JARAK}`}>
        <div className="ant-section grid gap-8 lg:grid-cols-12 lg:gap-14">
          <Judul className="lg:col-span-4">{isEn ? "Often asked" : "Pertanyaan umum"}</Judul>
          <div className="lg:col-span-8">
            <DaftarTanya isi={x.tanya} />
          </div>
        </div>
      </section>

      <section id="tanya-kami" className="scroll-mt-20 bg-[#F4F6F9] py-12 sm:py-16">
        <div className="ant-section grid gap-8 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-5">
            <h2 className="u-h3 text-[#0B192F]">{isEn ? "Tell us what you need" : "Sampaikan kebutuhan Anda"}</h2>
            <p className="mt-4 max-w-[42ch] text-[17px] leading-[1.55] text-[#243247]">{isEn ? "Leave your number and our team will call you. The first consultation is free." : "Tim kami menghubungi Anda untuk membahas lingkup, jadwal, dan biaya. Konsultasi awal gratis."}</p>
          </div>
          <div className="lg:col-span-7">
            <FormProspek data={{ sumber: "kontak", layanan: x.prospek, ringkasan: `Dari halaman layanan: ${x.nama[0]}` }} isEn={isEn} labelTombol={isEn ? "Ask us to call you" : "Minta kami menghubungi"} />
          </div>
        </div>
      </section>

      <nav aria-label={isEn ? "Other services" : "Layanan lain"} className="bg-white py-10 sm:py-14">
        <div className="ant-section">
          <h2 className="u-pilat-20 text-[#0B192F]">{isEn ? "Other services" : "Layanan lain"}</h2>
          <ul className="mt-3 flex flex-wrap gap-x-8 gap-y-1">
            {[...lain.map((l) => ({ href: `/layanan/${l.slug}`, n: l.nama[L] })), { href: "/tc", n: isEn ? "Testing & commissioning" : "Pengujian & komisioning" }].map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="inline-flex min-h-[44px] items-center text-[17px] text-[#15499A] underline-offset-4 hover:underline">
                  {l.n}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </nav>
    </ShellSitus>
  );
}
