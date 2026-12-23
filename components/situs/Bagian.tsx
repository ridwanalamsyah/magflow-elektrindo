/* eslint-disable @next/next/no-img-element */
"use client";

import Link from "next/link";
import { useBahasa } from "./BahasaContext";
import { AntoraBtn } from "./ShellSitus";
import type { ProyekItem } from "./data";
import type { Dwi } from "./isi-layanan";

export function Panah({ className = "" }: { className?: string }) {
  return (
    <svg width="14" height="11" viewBox="0 0 12 10" fill="none" aria-hidden className={`shrink-0 ${className}`}>
      <path d="M0.75 5H10.5M10.5 5L6.5 1M10.5 5L6.5 9" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  );
}

/** Tautan teks dengan panah yang bergeser saat disentuh kursor. */
export function TautanPanah({ href, children, className = "" }: { href: string; children: React.ReactNode; className?: string }) {
  return (
    <Link href={href} className={`group inline-flex min-h-[44px] items-center gap-2.5 text-[16px] font-medium text-[#15499A] underline-offset-4 hover:underline ${className}`}>
      {children}
      <Panah className="transition-transform duration-200 group-hover:translate-x-1" />
    </Link>
  );
}

export function KartuProyek({ proyek }: { proyek: ProyekItem[] }) {
  const { isEn } = useBahasa();
  return (
    <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
      {proyek.map((p) => (
        <Link key={p.id} href={`/proyek/${p.id}`} data-muncul className="group block">
          <div className="overflow-hidden rounded-[14px] bg-[#EBF3FC]">
            <img src={p.img} alt="" loading="lazy" width={800} height={600} className="ant-photo-zoom aspect-[4/3] w-full object-cover" />
          </div>
          <h3 className="mt-4 text-[18px] leading-[1.35] font-medium text-[#0B192F] group-hover:text-[#15499A]">{(isEn ? p.enText : p.idText).title}</h3>
          <p className="mt-1 text-[15px] text-[#4A5568]">
            {p.client} · {p.year}
          </p>
        </Link>
      ))}
    </div>
  );
}

export function DaftarTanya({ isi }: { isi: { t: Dwi; d: Dwi }[] }) {
  const { isEn } = useBahasa();
  const L = isEn ? 1 : 0;
  return (
    <div className="border-t border-[#0B192F]/12">
      {isi.map((x) => (
        <details key={x.t[0]} className="mf-tanya group border-b border-[#0B192F]/12">
          <summary className="flex min-h-[68px] cursor-pointer list-none items-center justify-between gap-6 py-4 text-[17px] leading-[1.35] font-medium text-[#0B192F] hover:text-[#15499A] sm:text-[19px] [&::-webkit-details-marker]:hidden">
            {x.t[L]}
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden className="shrink-0 text-[#15499A] transition-transform duration-300 group-open:rotate-45">
              <path d="M8 1.5v13M1.5 8h13" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          </summary>
          <p className="max-w-[64ch] pr-8 pb-7 text-[16px] leading-[1.6] text-[#243247] sm:text-[17px]">{x.d[L]}</p>
        </details>
      ))}
    </div>
  );
}

export function Ajakan({ judul, isi, href = "/kontak", tombol, foto = "/assets/generated/img-13f06096ee3641a2.jpg" }: { judul: string; isi: string; href?: string; tombol: string; foto?: string }) {
  return (
    <section className="relative isolate overflow-hidden bg-[#0B1A33] py-20 text-white sm:py-28">
      <img src={foto} alt="" loading="lazy" className="absolute inset-0 -z-20 h-full w-full object-cover" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-[#071429]/92 via-[#071429]/70 to-[#071429]/35" />
      <div className="ant-section">
        <h2 className="u-h3 max-w-[20ch]">{judul}</h2>
        <p className="mt-4 max-w-[46ch] text-[17px] leading-[1.55] text-white/85">{isi}</p>
        <div className="mt-8">
          <AntoraBtn href={href} variant="white-solid">
            {tombol}
          </AntoraBtn>
        </div>
      </div>
    </section>
  );
}
