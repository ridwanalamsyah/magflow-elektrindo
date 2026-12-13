/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ShellSitus } from "./ShellSitus";
import { useBahasa } from "./BahasaContext";
import { VerifikasiLaporanPublik } from "./FiturTc";
import { LAYANAN_LIST, MITRA_LIST, PROYEK_LIST, WA_NUMBER, type ProyekItem } from "./data";
import { OdometerAngka } from "@/components/ui-moments";

/** Empat langkah kerja T&C, ditulis dari sudut pandang pemilik pekerjaan. */
const LANGKAH = [
  {
    id: ["Cek pra-komisioning", "Terminasi dan pengawatan dicocokkan dengan gambar kerja yang disetujui."],
    en: ["Pre-commissioning check", "Terminations and wiring are matched against approved drawings."],
  },
  {
    id: ["Uji primer dan sekunder", "IR/PI, TTR, tan delta, timing PMT, kurva CT/VT dengan alat terkalibrasi."],
    en: ["Primary and secondary tests", "IR/PI, TTR, tan delta, CB timing, CT/VT curves with calibrated instruments."],
  },
  {
    id: ["Uji proteksi dan saksi energize", "Trip matriks, interlock, dan IEC 61850 disaksikan pengawas klien."],
    en: ["Protection tests and witnessed energization", "Trip matrix, interlocks, and IEC 61850 witnessed by the client."],
  },
  {
    id: ["Laporan ber-QR dan BAST", "Setiap lembar hasil uji bisa dicek keasliannya oleh siapa pun lewat QR."],
    en: ["QR-verified report and handover", "Anyone can check each test sheet's authenticity through its QR code."],
  },
] as const;

// Tiga pilar utama tampil dengan foto; sisanya cukup sebagai daftar.
const PILAR = ["03", "02", "04"];

export function BerandaUtama() {
  const { isEn } = useBahasa();
  const [proyekDipilih, setProyekDipilih] = useState<ProyekItem | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setProyekDipilih(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const waUrl = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(
    isEn
      ? "Hello PT. Magflow Elektrindo Persada, I would like to consult on a substation, Testing & Commissioning, or solar PV project."
      : "Halo PT. Magflow Elektrindo Persada, saya ingin berkonsultasi mengenai proyek gardu induk, Testing & Commissioning, atau PLTS.",
  )}`;
  const pilar = PILAR.map((no) => LAYANAN_LIST.find((l) => l.no === no)!).filter(Boolean);
  const lainnya = LAYANAN_LIST.filter((l) => !PILAR.includes(l.no));
  const sorotan = PROYEK_LIST.slice(0, 3);

  return (
    <ShellSitus>
      {/* 1. HERO: janji hasil, bukti, dan satu ajakan utama */}
      <section className="relative overflow-hidden bg-[#0E1A33] text-white">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "repeating-linear-gradient(121deg, #fff 0 1px, transparent 1px 72px)",
          }}
        />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-6 pt-14 pb-16 lg:grid-cols-12 lg:gap-10 lg:px-8 lg:pt-24 lg:pb-24">
          <div className="lg:col-span-6">
            <p className="muncul-naik inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[13px] text-white/80">
              <span className="h-1.5 w-1.5 rounded-full bg-[#4ADE80]" />
              {isEn ? "Substation testing & commissioning since 2020" : "Testing & commissioning gardu induk sejak 2020"}
            </p>
            <h1 className="muncul-naik mt-5 text-[40px] leading-[1.04] font-semibold tracking-[-0.035em] text-balance sm:text-[52px] lg:text-[60px]">
              {isEn ? "Substations energized on schedule." : "Gardu induk siap energize, tepat jadwal."}
            </h1>
            <p className="muncul-naik mt-5 max-w-[34rem] text-[17px] leading-relaxed text-white/75">
              {isEn
                ? "Installation, testing and commissioning of 70–500 kV substations and solar plants. Every test result carries a QR code your team can verify."
                : "Instalasi, testing dan commissioning gardu induk 70–500 kV serta PLTS. Setiap hasil uji punya QR yang bisa dicek keasliannya oleh tim Anda."}
            </p>
            <div className="muncul-naik mt-8 flex flex-col gap-3 sm:flex-row">
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-13 items-center justify-center gap-2 rounded-[12px] bg-white px-6 text-[15px] font-semibold text-[#0E1A33] transition hover:-translate-y-0.5 hover:bg-[#F1F5FB]"
              >
                <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="currentColor" aria-hidden>
                  <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .3-3.4-.7-2.9-1.2-4.7-4.1-4.9-4.3-.1-.2-1.2-1.6-1.2-3s.8-2.2 1-2.5c.3-.3.6-.4.8-.4h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.7-.1l2 .9c.3.1.5.2.5.3.1.2.1.8-.1 1.4Z" />
                </svg>
                {isEn ? "Talk to an engineer" : "Konsultasi via WhatsApp"}
              </a>
              <Link
                href="/proyek"
                className="inline-flex h-13 items-center justify-center rounded-[12px] border border-white/20 px-6 text-[15px] font-medium text-white transition hover:bg-white/10"
              >
                {isEn ? "See our projects" : "Lihat proyek kami"}
              </Link>
            </div>
          </div>

          <div className="relative lg:col-span-6">
            <div className="muncul-skala overflow-hidden rounded-[22px] ring-1 ring-white/10">
              <img
                src="/assets/generated/img-e58d3287bac51485.jpg"
                alt={isEn ? "Aerial view of a substation handled by Magflow" : "Gardu induk dari udara, salah satu lokasi kerja Magflow"}
                fetchPriority="high"
                className="aspect-[4/3] w-full object-cover"
              />
            </div>
            {/* Kartu bukti: pembeda utama, mengarah ke cek QR di bawah */}
            <a
              href="#verifikasi"
              className="muncul-naik absolute -bottom-6 left-4 flex items-center gap-3 rounded-[14px] bg-white p-3 pr-4 text-[#0E1A33] shadow-[0_18px_40px_-12px_rgba(0,0,0,0.45)] transition hover:-translate-y-0.5 sm:left-6"
            >
              <span className="grid h-10 w-10 place-items-center rounded-[10px] bg-[#E8F0FB] text-[#15499A]">
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                  <path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2v2h-2zM14 18h2v2h-2zM18 18h2v2h-2z" />
                </svg>
              </span>
              <span>
                <span className="block text-[13px] font-semibold">{isEn ? "QR-verified test reports" : "Hasil uji terverifikasi QR"}</span>
                <span className="block text-[12px] text-[#52525B]">{isEn ? "Check a report code →" : "Cek nomor laporan →"}</span>
              </span>
            </a>
          </div>
        </div>

        <div className="relative border-t border-white/10">
          <dl className="mx-auto grid max-w-6xl grid-cols-2 gap-y-6 px-6 py-8 sm:grid-cols-4 lg:px-8">
            {[
              { n: <OdometerAngka nilai={65} akhiran="+" />, l: isEn ? "Projects completed" : "Proyek selesai" },
              { n: <OdometerAngka nilai={500} akhiran=" kV" />, l: isEn ? "Highest voltage handled" : "Tegangan tertinggi" },
              { n: <OdometerAngka nilai={145} akhiran=" MWac" />, l: isEn ? "Cirata floating PV maintained" : "PLTS Cirata dirawat" },
              { n: "ISO 9001 · 14001 · 45001", l: "SBU EL004", kecil: true },
            ].map((s, i) => (
              <div key={i}>
                <dt className="sr-only">{s.l}</dt>
                <dd className={`font-semibold tracking-tight ${s.kecil ? "text-[15px] leading-8 sm:text-[17px]" : "text-[28px] sm:text-[32px]"}`}>{s.n}</dd>
                <dd className="mt-0.5 text-[13px] text-white/60">{s.l}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* 2. KLIEN */}
      <section className="border-b border-[#E4E4E7] bg-white px-6 py-10 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <p className="text-center text-[13px] text-[#71717A]">
            {isEn ? "Trusted by utilities, global EPCs, and industrial owners" : "Dipercaya utilitas kelistrikan, EPC global, dan pemilik kawasan industri"}
          </p>
        </div>
        {/* Logo berjalan ke samping tanpa henti; berhenti saat disentuh/diarahkan kursor. */}
        <div className="mf-marquee -mx-6 mt-6 overflow-hidden lg:-mx-8" role="region" aria-label={isEn ? "Client logos" : "Logo klien"}>
          <ul className="mf-partner-track">
            {[...MITRA_LIST, ...MITRA_LIST].map((m, i) => (
              <li key={m.name + i} aria-hidden={i >= MITRA_LIST.length} className="flex h-12 w-[148px] shrink-0 items-center justify-center px-5 sm:w-[184px]">
                <img
                  src={m.img}
                  alt={i >= MITRA_LIST.length ? "" : m.name}
                  loading="lazy"
                  className="max-h-8 max-w-full object-contain opacity-60 grayscale transition duration-200 hover:opacity-100 hover:grayscale-0"
                />
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 3. LAYANAN: tiga pilar + daftar ringkas */}
      <section className="bg-white px-6 py-20 lg:px-8 lg:py-24">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="max-w-xl text-[30px] leading-[1.12] font-semibold tracking-[-0.03em] text-[#0E1A33] sm:text-[38px]">
              {isEn ? "From empty bay to energized substation." : "Dari bay kosong sampai gardu bertegangan."}
            </h2>
            <Link href="/layanan" className="text-[14px] font-medium text-[#15499A] hover:underline">
              {isEn ? "All services →" : "Semua layanan →"}
            </Link>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {pilar.map((item) => {
              const t = isEn ? item.en : item.id;
              const href = item.href === "#kalkulator-plts" ? "/kalkulator" : item.href === "#tc-section" ? "/tc" : "/layanan";
              return (
                <Link
                  key={item.no}
                  href={href}
                  className="group relative flex aspect-[4/5] flex-col justify-end overflow-hidden rounded-[18px] bg-[#0E1A33] p-6 text-white"
                >
                  <img
                    src={item.img}
                    alt=""
                    loading="lazy"
                    className="absolute inset-0 h-full w-full object-cover opacity-80 transition duration-500 ease-out group-hover:scale-[1.04] group-hover:opacity-90"
                  />
                  <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-[#0E1A33] via-[#0E1A33]/55 to-transparent" />
                  <span className="relative">
                    <span className="block text-[20px] leading-snug font-semibold">{t.judul}</span>
                    <span className="mt-2 block text-[14px] leading-relaxed text-white/75">{t.deskripsi}</span>
                    <span className="mt-4 inline-flex items-center gap-1 text-[13px] font-medium text-white/90 transition group-hover:gap-2">
                      {isEn ? "Learn more" : "Selengkapnya"} <span aria-hidden>→</span>
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>

          <ul className="mt-5 grid divide-y divide-[#E4E4E7] rounded-[18px] border border-[#E4E4E7] md:grid-cols-3 md:divide-x md:divide-y-0">
            {lainnya.map((item) => {
              const t = isEn ? item.en : item.id;
              return (
                <li key={item.no} className="p-5">
                  <p className="text-[15px] font-semibold text-[#0E1A33]">{t.judul}</p>
                  <p className="mt-1 text-[13px] leading-relaxed text-[#52525B]">{t.deskripsi}</p>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* 4. CARA KERJA + VERIFIKASI QR (pembeda) */}
      <section id="verifikasi" className="scroll-mt-20 bg-[#F4F5F7] px-6 py-20 lg:px-8 lg:py-24">
        <div className="mx-auto grid max-w-6xl items-start gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <h2 className="text-[30px] leading-[1.12] font-semibold tracking-[-0.03em] text-[#0E1A33] sm:text-[38px]">
              {isEn ? "Every result you can check." : "Setiap hasil uji bisa Anda cek."}
            </h2>
            <p className="mt-3 max-w-lg text-[16px] leading-relaxed text-[#52525B]">
              {isEn
                ? "Four stages, witnessed by your engineers, ending in a report whose QR proves it came from us."
                : "Empat tahap yang disaksikan pengawas Anda, diakhiri laporan ber-QR yang membuktikan keasliannya."}
            </p>
            <ol className="mt-8 space-y-6">
              {LANGKAH.map((l, i) => {
                const [judul, isi] = isEn ? l.en : l.id;
                return (
                  <li key={i} className="flex gap-4">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#0E1A33] text-[13px] font-semibold text-white">
                      {i + 1}
                    </span>
                    <span>
                      <span className="block text-[16px] font-semibold text-[#0E1A33]">{judul}</span>
                      <span className="mt-0.5 block text-[14px] leading-relaxed text-[#52525B]">{isi}</span>
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>
          <div className="lg:col-span-6 lg:pt-14">
            <VerifikasiLaporanPublik isEn={isEn} />
          </div>
        </div>
      </section>

      {/* 5. PROYEK */}
      <section className="bg-white px-6 py-20 lg:px-8 lg:py-24">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="text-[30px] leading-[1.12] font-semibold tracking-[-0.03em] text-[#0E1A33] sm:text-[38px]">
              {isEn ? "Recent work" : "Pekerjaan terbaru"}
            </h2>
            <Link href="/proyek" className="text-[14px] font-medium text-[#15499A] hover:underline">
              {isEn ? `All ${PROYEK_LIST.length} projects →` : `Semua ${PROYEK_LIST.length} proyek →`}
            </Link>
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {sorotan.map((p) => {
              const t = isEn ? p.enText : p.idText;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setProyekDipilih(p)}
                  className="group text-left"
                >
                  <span className="block aspect-[4/3] overflow-hidden rounded-[18px] bg-[#F4F4F5]">
                    <img
                      src={p.img}
                      alt={t.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-500 ease-out group-hover:scale-[1.04]"
                    />
                  </span>
                  <span className="mt-4 flex items-center justify-between text-[12px] text-[#71717A]">
                    <span>{p.client}</span>
                    <span>{p.year}</span>
                  </span>
                  <span className="mt-1 block text-[17px] leading-snug font-semibold text-[#0E1A33] group-hover:text-[#15499A]">
                    {t.title}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. AJAKAN AKHIR */}
      <section className="px-6 pb-20 lg:px-8 lg:pb-24">
        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[22px] bg-[#0E1A33] px-8 py-12 text-white sm:px-12 sm:py-14">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-10 -bottom-24 h-80 w-80 rotate-[31deg] opacity-30"
            style={{ backgroundImage: "repeating-linear-gradient(90deg, #15499A 0 22px, transparent 22px 40px)" }}
          />
          <div className="relative flex flex-wrap items-end justify-between gap-8">
            <div className="max-w-xl">
              <h2 className="text-[28px] leading-[1.15] font-semibold tracking-[-0.03em] sm:text-[34px]">
                {isEn ? "Have an energization date to hit?" : "Punya target tanggal energize?"}
              </h2>
              <p className="mt-3 text-[15px] text-white/70">
                {isEn
                  ? "Tell us the bay, voltage, and deadline. An engineer replies on WhatsApp within one working day."
                  : "Ceritakan bay, tegangan, dan tenggatnya. Engineer kami membalas lewat WhatsApp dalam satu hari kerja."}
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-12 items-center justify-center rounded-[12px] bg-white px-6 text-[15px] font-semibold text-[#0E1A33] transition hover:-translate-y-0.5"
              >
                {isEn ? "Chat on WhatsApp" : "Chat WhatsApp"}
              </a>
              <Link
                href="/kontak"
                className="inline-flex h-12 items-center justify-center rounded-[12px] border border-white/20 px-6 text-[15px] font-medium transition hover:bg-white/10"
              >
                {isEn ? "Send project details" : "Kirim rincian proyek"}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* MODAL DETAIL PROYEK */}
      {proyekDipilih && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={isEn ? proyekDipilih.enText.title : proyekDipilih.idText.title}
          onClick={() => setProyekDipilih(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <div onClick={(e) => e.stopPropagation()} className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[18px] bg-white shadow-xl">
            <div className="relative aspect-[16/10] bg-[#18181B]">
              <img src={proyekDipilih.img} alt="" className="h-full w-full object-cover" />
              <button
                type="button"
                onClick={() => setProyekDipilih(null)}
                aria-label={isEn ? "Close" : "Tutup"}
                className="absolute top-4 right-4 grid h-10 w-10 place-items-center rounded-full bg-white text-lg text-[#18181B]"
              >
                ×
              </button>
            </div>
            <div className="p-6">
              <p className="text-[13px] text-[#71717A]">
                {proyekDipilih.client} · {proyekDipilih.year} · {proyekDipilih.badge}
              </p>
              <h3 className="mt-1.5 text-xl font-semibold text-[#0E1A33]">
                {isEn ? proyekDipilih.enText.title : proyekDipilih.idText.title}
              </h3>
              <p className="mt-2 text-[15px] leading-relaxed text-[#52525B]">
                {isEn ? proyekDipilih.enText.desc : proyekDipilih.idText.desc}
              </p>
              <div className="mt-6 flex justify-end border-t border-[#E4E4E7] pt-4">
                <a
                  href={`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(
                    `Halo PT. Magflow Elektrindo Persada, saya ingin berkonsultasi untuk proyek serupa "${proyekDipilih.idText.title}".`,
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 items-center rounded-[12px] bg-[#15499A] px-5 text-sm font-medium text-white hover:bg-[#0F3A7D]"
                >
                  {isEn ? "Discuss a similar project →" : "Konsultasi proyek serupa →"}
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </ShellSitus>
  );
}
