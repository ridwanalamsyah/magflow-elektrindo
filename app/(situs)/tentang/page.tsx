/* eslint-disable @next/next/no-img-element */
"use client";

import { AntoraBtn, AntoraPageHeader, ShellSitus } from "@/components/situs/ShellSitus";
import { useBahasa } from "@/components/situs/BahasaContext";
import { SEKTOR_LIST, WA_NUMBER } from "@/components/situs/data";

export default function HalamanTentang() {
  const { isEn } = useBahasa();

  return (
    <ShellSitus>
      <AntoraPageHeader
        title={
          isEn
            ? "Field Discipline, Triple ISO & Partner Trust"
            : "Disiplin Rekayasa, Triple ISO & Apresiasi Mitra"
        }
        description={
          isEn
            ? "Founded in 2020 in Bandung, West Java, PT. Magflow Elektrindo Persada executes 70–500 kV substations, Testing & Commissioning, solar PV, and preventive maintenance across Indonesia."
            : "Berdiri sejak 2020 di Bandung, Jawa Barat, PT. Magflow Elektrindo Persada menangani gardu induk 70–500 kV, Testing & Commissioning, PLTS industri, dan pemeliharaan preventif di seluruh Indonesia."
        }
      />

      {/* 1. Profil Singkat + Visi & Misi (terpisah & langsung terbaca tanpa tab sempit) */}
      <section className="border-b border-[#15499A]/12 bg-white py-16 sm:py-20 lg:py-24">
        <div className="ant-shell grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-[20px] border border-[#15499A]/14 bg-[#0B1A33]">
              <img
                src="/assets/generated/img-1442c51ec5df0d6a.jpg"
                alt="Gardu Induk 150 kV yang ditangani PT. Magflow Elektrindo Persada"
                width={1200}
                height={800}
                className="aspect-[4/3] w-full object-cover"
              />
            </div>
          </div>

          <div className="space-y-6 lg:col-span-7">
            <div>
              <p className="text-[11.5px] font-semibold tracking-[0.16em] text-[#15499A] uppercase">
                {isEn ? "COMPANY PROFILE · EST. 2020" : "PROFIL PERUSAHAAN · BERDIRI 2020"}
              </p>
              <h2 className="u-h3 mt-2 text-[#0B192F]">
                {isEn ? "Vision & Mission" : "Visi & Misi Perusahaan"}
              </h2>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div className="rounded-[18px] border border-[#15499A]/14 bg-[#F4F8FE] p-6">
                <h3 className="u-pilat-20 text-[#0B192F]">{isEn ? "Vision" : "Visi"}</h3>
                <p className="mt-3 text-[15px] leading-[1.6] text-[#243247]">
                  {isEn
                    ? "To be Indonesia's most reliable and cooperative engineering partner across high-voltage power systems, commissioning, and solar energy."
                    : "Menjadi mitra rekayasa kelistrikan, komisioning, dan energi surya yang paling andal serta kooperatif bagi utilitas dan industri di Indonesia."}
                </p>
              </div>
              <div className="rounded-[18px] border border-[#15499A]/14 bg-[#F6F5F0] p-6">
                <h3 className="u-pilat-20 text-[#0B192F]">{isEn ? "Mission" : "Misi"}</h3>
                <p className="mt-3 text-[15px] leading-[1.6] text-[#243247]">
                  {isEn
                    ? "Execute every switchyard and solar project with zero-accident HSE discipline, calibrated instruments, QR-verified reporting, and on-time handover."
                    : "Menjalankan setiap proyek dengan keselamatan kerja zero-accident, alat uji terkalibrasi, pelaporan lapangan ber-QR, dan serah terima tepat jadwal."}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <AntoraBtn
                href="/assets/docs/company-profile-magflow-elektrindo-persada.pdf"
                variant="solid-ink"
              >
                {isEn ? "Download Company Profile (PDF)" : "Unduh Profil Perusahaan (PDF)"}
              </AntoraBtn>
              <AntoraBtn href="/karier" variant="outline-ink">
                {isEn ? "View Open Roles" : "Lihat Lowongan Tim"}
              </AntoraBtn>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Nilai Kerja & Standar Lapangan */}
      <section className="border-b border-[#15499A]/12 bg-[#F8FAFD] py-16 sm:py-20 lg:py-24">
        <div className="ant-shell">
          <p className="text-[11.5px] font-semibold tracking-[0.16em] text-[#15499A] uppercase">
            {isEn ? "HOW WE WORK" : "NILAI KERJA LAPANGAN"}
          </p>
          <h2 className="u-h3 mt-2 max-w-2xl text-[#0B192F]">
            {isEn ? "Engineering Discipline at Every Site" : "Disiplin Kerja di Setiap Site"}
          </h2>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                j: isEn ? "Zero-Accident Safety" : "Keselamatan K3 Utama",
                d: isEn
                  ? "Mandatory TBM, JSA, LOTO, and full PPE verification before work starts on any switchyard."
                  : "Pelaksanaan ketat TBM, JSA, LOTO, dan kelengkapan APD sebelum pekerjaan dimulai di setiap gardu.",
              },
              {
                j: isEn ? "Calibrated Precision" : "Presisi Terkalibrasi",
                d: isEn
                  ? "Omicron, Kocos, and Megger instruments carry active calibration certificates prior to dispatch."
                  : "Instrumen Omicron, Kocos, dan Megger bersertifikat kalibrasi aktif sebelum dimobilisasi.",
              },
              {
                j: isEn ? "Cooperative Execution" : "Kooperatif di Lapangan",
                d: isEn
                  ? "Direct coordination with PLN supervisors, EPC engineers, and plant asset owners."
                  : "Koordinasi langsung dengan pengawas PLN, tim kontraktor EPC, dan pemilik fasilitas industri.",
              },
              {
                j: isEn ? "QR Traceability" : "Jejak Uji Berstempel QR",
                d: isEn
                  ? "Witnessed T&C sheets linked to online QR verification and client portal archives."
                  : "Lembar uji disaksikan klien dengan kode verifikasi QR daring serta arsip Portal Klien.",
              },
            ].map((v) => (
              <div key={v.j} className="rounded-[18px] border border-[#15499A]/12 bg-white p-6">
                <h3 className="u-pilat-20 text-[#0B192F]">{v.j}</h3>
                <p className="mt-2.5 text-[14.5px] leading-[1.6] text-[#243247]">{v.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Sertifikasi ISO & Legalitas Usaha */}
      <section className="border-b border-[#15499A]/12 bg-white py-16 sm:py-20 lg:py-24">
        <div className="ant-shell">
          <div className="grid items-end gap-6 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <p className="text-[11.5px] font-semibold tracking-[0.16em] text-[#15499A] uppercase">
                {isEn ? "CREDENTIALS & COMPLIANCE" : "SERTIFIKASI & LEGALITAS"}
              </p>
              <h2 className="u-h3 mt-2 text-[#0B192F]">
                {isEn ? "Triple ISO & Electrical Licensing" : "Triple ISO & Izin Konstruksi Kelistrikan"}
              </h2>
            </div>
            <p className="text-[15px] leading-[1.6] text-[#243247] lg:col-span-5 lg:col-start-8">
              {isEn
                ? "Verified management systems for quality, environmental stewardship, occupational safety, and high-voltage transmission works."
                : "Sistem manajemen mutu, lingkungan, K3, dan legalitas usaha ketenagalistrikan aktif untuk proyek utilitas maupun industri."}
            </p>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                k: "ISO 9001:2015",
                v: isEn ? "Quality Management System" : "Sistem Manajemen Mutu",
              },
              {
                k: "ISO 14001:2015",
                v: isEn ? "Environmental Management" : "Sistem Manajemen Lingkungan",
              },
              {
                k: "ISO 45001:2018",
                v: isEn ? "Occupational Health & Safety" : "Keselamatan & Kesehatan Kerja",
              },
              {
                k: "SBU EL004 & IUJK",
                v: isEn
                  ? "Power Transmission & Electrical Construction"
                  : "Transmisi Tenaga Listrik & Konstruksi Elektrikal",
              },
            ].map((c) => (
              <div key={c.k} className="rounded-[18px] border border-[#15499A]/14 bg-[#F7FAFE] p-6">
                <p className="u-pilat-15 text-[#15499A]">{c.k}</p>
                <p className="mt-2 text-[14.5px] leading-[1.55] text-[#0B192F]">{c.v}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Sektor Industri */}
      <section className="border-b border-[#15499A]/15 bg-[#F6F5F0] py-16 lg:py-24">
        <div className="ant-shell">
          <h2 className="u-h3 max-w-2xl text-[#0B192F]">
            {isEn ? "Critical Sectors We Serve" : "Sektor Infrastruktur yang Kami Layani"}
          </h2>

          <div className="mt-10 grid border-t border-l border-[#15499A]/16 bg-white sm:grid-cols-2 lg:grid-cols-5">
            {SEKTOR_LIST.map((s) => {
              const txt = isEn ? s.en : s.id;
              return (
                <div key={txt.title} className="border-r border-b border-[#15499A]/16 p-6">
                  <h3 className="u-pilat-20 text-[#0B192F]">{txt.title}</h3>
                  <p className="mt-2.5 text-[14px] leading-[1.55] text-[#243247]">{txt.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Surat Penghargaan Resmi Mitra */}
      <section className="bg-white py-16 lg:py-24">
        <div className="ant-shell">
          <h2 className="u-h3 max-w-2xl text-[#0B192F]">
            {isEn
              ? "Official Letters of Recognition"
              : "Surat Penghargaan Resmi Mitra Strategis"}
          </h2>

          <div className="mt-10 grid gap-6 md:grid-cols-2">
            <div className="flex flex-col justify-between border border-[#15499A]/16 bg-[#EBF3FC] p-8">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#15499A]/14 pb-4">
                  <span className="u-pilat-20 text-[#0B192F]">PT. Siemens Indonesia</span>
                  <span className="bg-white px-2.5 py-1 text-[12px] font-medium text-[#15499A] tabular-nums">
                    20 Sep 2018 · KDL HSM#2
                  </span>
                </div>
                <blockquote className="mt-5 text-[15px] leading-[1.65] text-[#0B192F]">
                  “Through this letter, we express our appreciation for the success in completing
                  the KDL HSM#2 project. We hereby give appreciation to PT. Magflow Elektrindo
                  Persada, for achieving the project on time and well received.”
                </blockquote>
              </div>
              <div className="mt-6 flex items-center justify-between border-t border-[#15499A]/15 pt-4">
                <div>
                  <p className="text-[14.5px] font-semibold text-[#0B192F]">Gelar Caesar</p>
                  <p className="text-[13px] text-[#243247]">Project Manager · PT. Siemens Indonesia</p>
                </div>
                <span className="bg-[#15499A] px-2.5 py-1 text-[11.5px] font-medium text-white">
                  ✓ On-Time Delivery
                </span>
              </div>
            </div>

            <div className="flex flex-col justify-between border border-[#15499A]/16 bg-[#F6F5F0] p-8">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#15499A]/14 pb-4">
                  <span className="u-pilat-20 text-[#0B192F]">PT. Multi Fabrindo Gemilang</span>
                  <span className="bg-white px-2.5 py-1 text-[12px] font-medium text-[#15499A] tabular-nums">
                    22 Jan 2024 · GI 150 kV Kentungan II
                  </span>
                </div>
                <blockquote className="mt-5 text-[15px] leading-[1.65] text-[#0B192F]">
                  “Through this letter we express our appreciation for the successful completion of
                  the GI 150 kV Kentungan II (Kalasan) project. We hereby give our appreciation to
                  PT. Magflow Elektrindo Persada, for achieving the project on time and being well
                  received.”
                </blockquote>
              </div>
              <div className="mt-6 flex items-center justify-between border-t border-[#15499A]/15 pt-4">
                <div>
                  <p className="text-[14.5px] font-semibold text-[#0B192F]">Widyanto Puji Raharjo</p>
                  <p className="text-[13px] text-[#243247]">
                    Project Manager · PT. Multi Fabrindo Gemilang
                  </p>
                </div>
                <span className="bg-[#15499A] px-2.5 py-1 text-[11.5px] font-medium text-white">
                  ✓ GI 150 kV Verified
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
      {/* Lokasi Kantor Pusat & Workshop */}
      <section className="border-t border-[#15499A]/12 bg-[#F6F5F0] py-16 sm:py-20 lg:py-24">
        <div className="ant-shell grid items-stretch gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="flex flex-col justify-between rounded-[20px] border border-[#15499A]/14 bg-white p-7 sm:p-9 lg:col-span-5">
            <div>
              <p className="text-[11.5px] font-semibold tracking-[0.16em] text-[#15499A] uppercase">
                {isEn ? "HEAD OFFICE & WORKSHOP" : "KANTOR PUSAT & WORKSHOP"}
              </p>
              <h2 className="u-h3 mt-2.5 text-[#0B192F]">
                {isEn ? "Bandung Base, Nationwide Dispatch" : "Berbasis di Bandung, Siap Mobilisasi Nasional"}
              </h2>
              <p className="mt-4 text-[15px] leading-[1.6] text-[#243247]">
                Jl. Cangkuang Cikalong, Kec. Cangkuang, Kab. Bandung, Jawa Barat 40375
              </p>

              <dl className="mt-6 space-y-3 border-t border-[#15499A]/12 pt-5 text-[14px]">
                <div className="flex justify-between gap-4">
                  <dt className="text-[#243247]/70">{isEn ? "Office Hours" : "Jam Kantor"}</dt>
                  <dd className="text-right font-medium text-[#0B192F]">
                    {isEn ? "Mon–Fri, 08:00–17:00 WIB" : "Senin–Jumat, 08.00–17.00 WIB"}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#243247]/70">{isEn ? "Field Support" : "Siaga Outage"}</dt>
                  <dd className="text-right font-medium text-[#15499A]">
                    {isEn ? "24/7 Emergency Mobilization" : "Siaga Mobilisasi 24/7"}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#243247]/70">WhatsApp</dt>
                  <dd className="text-right font-medium text-[#0B192F]">+62 812-1061-6143</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#243247]/70">Email</dt>
                  <dd className="text-right font-medium text-[#0B192F]">magflow.e.persada@gmail.com</dd>
                </div>
              </dl>

              <div className="mt-6 flex flex-wrap gap-2 text-[12px] font-medium text-[#0B192F]/80">
                {["Jawa & Jabodetabek", "Sumatera", "Kalimantan", "Sulawesi", "Bali & Nusa Tenggara"].map((wil) => (
                  <span key={wil} className="rounded-full border border-[#15499A]/15 bg-[#F7FAFE] px-3 py-1">
                    {wil}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-8 flex flex-wrap gap-3 pt-2">
              <AntoraBtn
                href="https://maps.google.com/?q=-7.0476329,107.5578492"
                variant="solid-ink"
                external
              >
                {isEn ? "Open in Google Maps" : "Buka di Google Maps"}
              </AntoraBtn>
              <AntoraBtn href={`https://wa.me/${WA_NUMBER}`} variant="outline-ink" external>
                {isEn ? "Schedule Visit" : "Jadwalkan Kunjungan"}
              </AntoraBtn>
            </div>
          </div>

          <div className="overflow-hidden rounded-[20px] border border-[#15499A]/14 bg-white lg:col-span-7">
            <iframe
              title={isEn ? "PT. Magflow Elektrindo Persada Office Location" : "Lokasi Kantor PT. Magflow Elektrindo Persada"}
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d992.0!2d107.5578492!3d-7.0476329!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x2e68ed2747ebb4b5%3A0x2e03f87bbc31e8b3!2sMagflow!5e0!3m2!1sid!2sid!4v1744200000000!5m2!1sid!2sid"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="h-full min-h-[380px] w-full border-0 lg:min-h-[460px]"
            />
          </div>
        </div>
      </section>
    </ShellSitus>
  );
}
