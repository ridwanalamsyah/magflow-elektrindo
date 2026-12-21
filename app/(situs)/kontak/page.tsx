"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { AntoraPageHeader, ShellSitus } from "@/components/situs/ShellSitus";
import { useBahasa } from "@/components/situs/BahasaContext";
import { WA_NUMBER } from "@/components/situs/data";
import { kirimProspek } from "@/components/situs/FormProspek";

export default function HalamanKontak() {
  const { isEn } = useBahasa();

  const namaRef = useRef<HTMLInputElement>(null);
  const waRef = useRef<HTMLInputElement>(null);
  const [fn, setFn] = useState("");
  const [fw, setFw] = useState("");
  const [fc, setFc] = useState("");
  const [fsel, setFsel] = useState("");
  const [fmsg, setFmsg] = useState("");
  const [formErr, setFormErr] = useState<string | null>(null);
  const [formOk, setFormOk] = useState<string | null>(null);
  const [mengirim, setMengirim] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trap = String(new FormData(e.currentTarget).get("_hp_trap") ?? "");
    const nama = fn.trim();
    const wa = fw.trim();
    if (!nama) {
      setFormErr(isEn ? "Enter your full name to continue." : "Isi nama lengkap Anda terlebih dahulu.");
      namaRef.current?.focus();
      return;
    }
    if (!/^(\+62|08)\d{8,13}$/.test(wa.replace(/[\s-]/g, ""))) {
      setFormErr(
        isEn
          ? "Start your WhatsApp number with 08 or +62 (10–15 digits)."
          : "Awali nomor WhatsApp dengan 08 atau +62 (10–15 digit).",
      );
      waRef.current?.focus();
      return;
    }
    if (mengirim) return;
    setFormErr(null);
    setMengirim(true);
    const galat = await kirimProspek({
      sumber: "kontak",
      nama,
      noHp: wa,
      perusahaan: fc.trim() || undefined,
      layanan: fsel || undefined,
      ringkasan: (fmsg.trim() || `Konsultasi ${fsel || "proyek"}`).slice(0, 300),
      _hp_trap: trap || undefined,
    });
    setMengirim(false);
    if (galat) {
      setFormErr(galat);
      return;
    }

    const text = isEn
      ? `Hello PT. Magflow Elektrindo Persada, I'm ${nama}${fc.trim() ? ` from ${fc.trim()}` : ""}. I just sent a ${fsel || "project"} inquiry through your website.`
      : `Halo PT. Magflow Elektrindo Persada, saya ${nama}${fc.trim() ? ` dari ${fc.trim()}` : ""}. Saya baru mengirim permintaan ${fsel || "konsultasi proyek"} lewat website.`;
    setFormOk(`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`);
    setFn("");
    setFw("");
    setFc("");
    setFsel("");
    setFmsg("");
  }

  return (
    <ShellSitus>
      <AntoraPageHeader
        title={isEn ? "Speak with Our Engineers" : "Diskusikan Kebutuhan Proyek Anda"}
        description={
          isEn
            ? "1×24 hour response from our commissioning team for tenders, substation T&C, solar PV surveys, or calibrated equipment dispatch."
            : "Respons dalam 1×24 jam hari kerja dari tim engineering kami untuk tender, Testing & Commissioning gardu induk, survei PLTS, maupun sewa alat uji."
        }
      />

      <section className="bg-white py-12 sm:py-16 lg:py-24">
        <div className="ant-shell grid items-start gap-8 sm:gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-5">
            <div className="divide-y divide-[#15499A]/14 border border-[#15499A]/16 bg-[#F6F5F0] text-[14.5px] rounded-[14px] overflow-hidden">
              <a
                href={`https://wa.me/${WA_NUMBER}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[64px] items-center justify-between gap-3 px-4 py-4 transition-colors hover:bg-white sm:px-6 sm:py-5"
              >
                <div className="min-w-0">
                  <p className="text-[12px] font-semibold tracking-wide text-[#15499A] uppercase">
                    WhatsApp / {isEn ? "Phone" : "Telepon"}
                  </p>
                  <p className="mt-1 font-medium text-[#0B192F] tabular-nums">
                    +62 812-1061-6143 (Imadudin, S.T.)
                  </p>
                </div>
                <span className="shrink-0 text-[13px] font-semibold whitespace-nowrap text-[#15499A]">
                  Chat →
                </span>
              </a>
              <a
                href="mailto:magflow.e.persada@gmail.com"
                className="flex min-h-[64px] items-center justify-between gap-3 px-4 py-4 transition-colors hover:bg-white sm:px-6 sm:py-5"
              >
                <div className="min-w-0">
                  <p className="text-[12px] font-semibold tracking-wide text-[#15499A] uppercase">
                    {isEn ? "Official Email" : "Email Resmi"}
                  </p>
                  <p className="mt-1 font-medium break-all text-[#0B192F] sm:break-normal">
                    magflow.e.persada@gmail.com
                  </p>
                </div>
                <span className="shrink-0 text-[13px] font-semibold whitespace-nowrap text-[#15499A]">
                  Email →
                </span>
              </a>
              <div className="px-4 py-4 sm:px-6 sm:py-5">
                <p className="text-[12px] font-semibold tracking-wide text-[#15499A] uppercase">
                  {isEn ? "Headquarters" : "Kantor Pusat"}
                </p>
                <p className="mt-1 font-medium text-[#0B192F]">
                  Jl. Cangkuang Cikalong, Kec. Cangkuang, Kab. Bandung, Jawa Barat 40375
                </p>
                <p className="mt-1 text-[13px] text-[#243247]">
                  {isEn ? "Monday – Friday, 08.00 – 17.00 WIB" : "Senin – Jumat, 08.00 – 17.00 WIB"}
                </p>
              </div>
            </div>

            <div className="overflow-hidden border border-[#15499A]/16 bg-white rounded-[14px]">
              <iframe
                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d992.0!2d107.5578492!3d-7.0476329!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x2e68ed2747ebb4b5%3A0x2e03f87bbc31e8b3!2sMagflow!5e0!3m2!1sid!2sid!4v1744200000000!5m2!1sid!2sid"
                width="100%"
                height="240"
                style={{ border: 0 }}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                title="Lokasi Kantor Pusat PT. Magflow Elektrindo Persada di Kabupaten Bandung"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border border-[#15499A]/16 bg-[#EBF3FC] px-4 py-3 sm:px-6 rounded-[14px] overflow-hidden">
              <a
                href="/assets/docs/company-profile-magflow-elektrindo-persada.pdf"
                download="Company_Profile_Magflow_Elektrindo_Persada_2026.pdf"
                className="inline-flex min-h-[44px] items-center text-[13.5px] font-semibold text-[#15499A] underline underline-offset-4"
              >
                {isEn ? "Download Company Profile (PDF)" : "Unduh Profil Perusahaan (PDF)"}
              </a>
              <Link
                href="/karier"
                className="inline-flex min-h-[44px] items-center text-[13.5px] font-medium text-[#0B192F] hover:text-[#15499A]"
              >
                {isEn ? "Open Roles →" : "Lowongan Karier →"}
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7">
            <form
              onSubmit={(e) => void handleSubmit(e)}
              noValidate
              className="relative border border-[#15499A]/18 bg-white p-5 sm:p-10 rounded-[14px] overflow-hidden"
            >
              <input
                type="text"
                name="_hp_trap"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                className="pointer-events-none absolute -left-[9999px] h-0 w-0 opacity-0"
              />
              <h2 className="u-pilat-20 text-[#0B192F]">
                {isEn ? "Send a Project Inquiry" : "Kirim Rincian Kebutuhan Proyek"}
              </h2>
              <p className="mt-2 text-[14px] text-[#243247]">
                {isEn
                  ? "Our engineering team replies via WhatsApp within one working day."
                  : "Tim teknik kami menindaklanjuti lewat WhatsApp pada hari kerja yang sama atau berikutnya."}
              </p>

              <div className="mt-7 space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="kontak-nama"
                      className="mb-1.5 block text-[13px] font-medium text-[#0B192F]"
                    >
                      {isEn ? "Full name *" : "Nama lengkap *"}
                    </label>
                    <input
                      ref={namaRef}
                      id="kontak-nama"
                      name="nama_lengkap"
                      type="text"
                      autoComplete="name"
                      required
                      value={fn}
                      onChange={(e) => setFn(e.target.value)}
                      placeholder="Budi Santoso…"
                      className="h-12 w-full border border-[#15499A]/25 bg-[#F8FAFD] px-3.5 text-base text-[#0B192F] transition-colors focus:border-[#15499A] focus:bg-white sm:text-sm rounded-[10px]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="kontak-wa"
                      className="mb-1.5 block text-[13px] font-medium text-[#0B192F]"
                    >
                      WhatsApp *
                    </label>
                    <input
                      ref={waRef}
                      id="kontak-wa"
                      name="whatsapp"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      required
                      value={fw}
                      onChange={(e) => setFw(e.target.value)}
                      placeholder="081210616143…"
                      className="h-12 w-full border border-[#15499A]/25 bg-[#F8FAFD] px-3.5 text-base text-[#0B192F] tabular-nums transition-colors focus:border-[#15499A] focus:bg-white sm:text-sm rounded-[10px]"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="kontak-perusahaan"
                      className="mb-1.5 block text-[13px] font-medium text-[#0B192F]"
                    >
                      {isEn ? "Company" : "Perusahaan"}
                    </label>
                    <input
                      id="kontak-perusahaan"
                      name="perusahaan"
                      type="text"
                      autoComplete="organization"
                      value={fc}
                      onChange={(e) => setFc(e.target.value)}
                      placeholder="PT. Contoh Industri…"
                      className="h-12 w-full border border-[#15499A]/25 bg-[#F8FAFD] px-3.5 text-base text-[#0B192F] transition-colors focus:border-[#15499A] focus:bg-white sm:text-sm rounded-[10px]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="kontak-layanan"
                      className="mb-1.5 block text-[13px] font-medium text-[#0B192F]"
                    >
                      {isEn ? "Service scope" : "Layanan dibutuhkan"}
                    </label>
                    <select
                      id="kontak-layanan"
                      name="layanan"
                      value={fsel}
                      onChange={(e) => setFsel(e.target.value)}
                      className="h-12 w-full border border-[#15499A]/25 bg-[#F8FAFD] px-3 text-base text-[#0B192F] transition-colors focus:border-[#15499A] focus:bg-white sm:text-sm rounded-[10px]"
                    >
                      <option value="">{isEn ? "Select service…" : "Pilih layanan…"}</option>
                      <option value="Testing & Commissioning">Testing &amp; Commissioning</option>
                      <option value="Gardu Induk 70-500 kV">Gardu Induk 70–500 kV</option>
                      <option value="Solar Panel / PLTS">Pembangkit Surya / PLTS</option>
                      <option value="Instalasi Listrik Industri">Instalasi Listrik Industri</option>
                      <option value="Preventive Maintenance">Pemeliharaan Preventif &amp; Overhaul</option>
                      <option value="Sewa Alat Uji">Sewa &amp; Mobilisasi Alat Uji</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="kontak-ringkasan"
                    className="mb-1.5 block text-[13px] font-medium text-[#0B192F]"
                  >
                    {isEn ? "Project summary" : "Ringkasan proyek"}
                  </label>
                  <textarea
                    id="kontak-ringkasan"
                    name="ringkasan"
                    rows={4}
                    value={fmsg}
                    onChange={(e) => setFmsg(e.target.value)}
                    placeholder={
                      isEn
                        ? "e.g. Cikarang 150/20 kV bay transformer testing, target outage June 2026…"
                        : "mis. Pengujian bay trafo 150/20 kV Cikarang, jadwal padam Juni 2026…"
                    }
                    className="w-full border border-[#15499A]/25 bg-[#F8FAFD] p-3.5 text-base text-[#0B192F] transition-colors focus:border-[#15499A] focus:bg-white sm:text-sm rounded-[10px]"
                  />
                </div>

                <div aria-live="polite">
                  {formErr && (
                    <p
                      role="alert"
                      className="border border-red-300 bg-red-50 px-4 py-3 text-[13.5px] font-medium text-red-800"
                    >
                      {formErr}
                    </p>
                  )}
                  {formOk && (
                    <p
                      role="status"
                      className="border border-[#15499A]/25 bg-[#EBF3FC] px-4 py-3 text-[13.5px] font-medium text-[#0B192F] rounded-[14px] overflow-hidden"
                    >
                      {isEn
                        ? "Your project inquiry has been saved. "
                        : "Permintaan konsultasi Anda sudah tercatat. "}
                      <a
                        href={formOk}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-[#15499A] underline underline-offset-4"
                      >
                        {isEn ? "Continue on WhatsApp →" : "Lanjutkan chat di WhatsApp →"}
                      </a>
                    </p>
                  )}
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={mengirim}
                    className="ant-btn ant-btn-solid-ink disabled:opacity-50"
                  >
                    <span className="ant-btn-label">
                      {mengirim
                        ? isEn
                          ? "Sending…"
                          : "Mengirim…"
                        : isEn
                          ? "Send Project Inquiry"
                          : "Kirim Permintaan Proyek"}
                    </span>
                    <span className="ant-btn-icon" aria-hidden="true">
                      →
                    </span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      </section>
    </ShellSitus>
  );
}
