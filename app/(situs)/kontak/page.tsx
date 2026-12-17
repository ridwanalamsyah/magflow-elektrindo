"use client";

import { useState } from "react";
import Link from "next/link";
import { AntoraPageHeader, ShellSitus } from "@/components/situs/ShellSitus";
import { useBahasa } from "@/components/situs/BahasaContext";
import { WA_NUMBER } from "@/components/situs/data";
import { kirimProspek } from "@/components/situs/FormProspek";

export default function HalamanKontak() {
  const { isEn } = useBahasa();

  const [fn, setFn] = useState("");
  const [fw, setFw] = useState("");
  const [fc, setFc] = useState("");
  const [fsel, setFsel] = useState("");
  const [fmsg, setFmsg] = useState("");
  const [formErr, setFormErr] = useState<string | null>(null);
  const [formOk, setFormOk] = useState<string | null>(null);
  const [mengirim, setMengirim] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const nama = fn.trim();
    const wa = fw.trim();
    if (!nama) {
      setFormErr(isEn ? "Full name is required." : "Nama lengkap wajib diisi.");
      return;
    }
    if (!/^(\+62|08)\d{8,13}$/.test(wa.replace(/[\s-]/g, ""))) {
      setFormErr(
        isEn
          ? "Enter a valid WhatsApp number (08xx or +62xx)."
          : "Masukkan nomor WhatsApp yang valid (08xx atau +62xx).",
      );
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
        eyebrow={isEn ? "ENGINEERING DISPATCH & RFQ" : "KONSULTASI TEKNIS & PENAWARAN PROYEK"}
        title={isEn ? "GET IN TOUCH WITH OUR ENGINEERS" : "DISKUSIKAN KEBUTUHAN PROYEK ANDA"}
        description={
          isEn
            ? "1×24 hour response from our commissioning team for tenders, substation T&C, solar PV surveys, or calibrated equipment mobilization."
            : "Respons 1×24 jam dari tim engineering kami untuk tender, Testing & Commissioning gardu induk, survei PLTS, maupun mobilisasi alat uji."
        }
      />

      <section className="bg-white py-16 lg:py-24">
        <div className="ant-shell grid items-start gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-5">
            <div className="divide-y divide-[#15499A]/14 border border-[#15499A]/16 bg-[#F4F2ED] text-sm">
              <a
                href={`https://wa.me/${WA_NUMBER}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between px-6 py-5 transition hover:bg-white"
              >
                <div>
                  <p className="ant-mono text-[10px] text-[#15499A]/80">WHATSAPP / TELEPON</p>
                  <p className="mt-1 font-medium text-[#0B192F]">
                    +62 812-1061-6143 (Imadudin, S.T.)
                  </p>
                </div>
                <span className="ant-mono text-[10.5px] font-semibold text-[#0B192F]">CHAT →</span>
              </a>
              <a
                href="mailto:magflow.e.persada@gmail.com"
                className="flex items-center justify-between px-6 py-5 transition hover:bg-white"
              >
                <div>
                  <p className="ant-mono text-[10px] text-[#15499A]/80">EMAIL RESMI</p>
                  <p className="mt-1 font-medium text-[#0B192F]">magflow.e.persada@gmail.com</p>
                </div>
                <span className="ant-mono text-[10.5px] font-semibold text-[#0B192F]">EMAIL →</span>
              </a>
              <div className="px-6 py-5">
                <p className="ant-mono text-[10px] text-[#15499A]/80">
                  {isEn ? "HEADQUARTERS" : "KANTOR PUSAT"}
                </p>
                <p className="mt-1 font-medium text-[#0B192F]">
                  Jl. Cangkuang Cikalong, Kec. Cangkuang, Kab. Bandung, Jawa Barat 40375
                </p>
                <p className="mt-1 text-xs text-[#15499A]/80">Senin – Jumat, 08.00 – 17.00 WIB</p>
              </div>
            </div>

            <div className="overflow-hidden border border-[#15499A]/16 bg-white">
              <iframe
                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d992.0!2d107.5578492!3d-7.0476329!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x2e68ed2747ebb4b5%3A0x2e03f87bbc31e8b3!2sMagflow!5e0!3m2!1sid!2sid!4v1744200000000!5m2!1sid!2sid"
                width="100%"
                height="240"
                style={{ border: 0 }}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                title="Lokasi PT. Magflow Elektrindo Persada"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border border-[#15499A]/16 bg-[#EBF3FC] px-6 py-4 text-xs">
              <a
                href="/assets/docs/company-profile-magflow-elektrindo-persada.pdf"
                download="Company_Profile_Magflow_Elektrindo_Persada_2026.pdf"
                className="ant-mono text-[10.5px] font-semibold text-[#0B192F] underline underline-offset-4"
              >
                {isEn ? "COMPANY PROFILE (PDF)" : "PROFIL PERUSAHAAN (PDF)"}
              </a>
              <Link
                href="/karier"
                className="ant-mono text-[10.5px] text-[#243247] hover:text-[#0B192F]"
              >
                {isEn ? "CAREERS →" : "KARIER →"}
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7">
            <form
              onSubmit={(e) => void handleSubmit(e)}
              className="border border-[#15499A]/18 bg-white p-7 sm:p-10"
            >
              <p className="ant-mono text-[#15499A]/80">PROJECT BRIEF</p>
              <h2 className="ant-title mt-2 text-2xl text-[#0B192F]">
                {isEn ? "Send a project inquiry" : "Kirim rincian kebutuhan proyek"}
              </h2>
              <p className="mt-1.5 text-xs text-[#15499A]/80">
                {isEn
                  ? "Our engineering team replies on WhatsApp within one working day."
                  : "Tim teknik kami membalas lewat WhatsApp dalam satu hari kerja."}
              </p>

              <div className="mt-7 space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="ant-mono mb-1.5 block text-[10.5px] text-[#243247]">
                      {isEn ? "Full name *" : "Nama lengkap *"}
                    </label>
                    <input
                      id="kontak-nama"
                      type="text"
                      value={fn}
                      onChange={(e) => setFn(e.target.value)}
                      placeholder={isEn ? "Your name" : "Nama lengkap Anda"}
                      className="h-12 w-full border border-[#15499A]/25 bg-[#FAFAFA] px-3.5 text-sm outline-none transition focus:border-[#15499A] focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="ant-mono mb-1.5 block text-[10.5px] text-[#243247]">
                      WhatsApp *
                    </label>
                    <input
                      id="kontak-wa"
                      type="tel"
                      value={fw}
                      onChange={(e) => setFw(e.target.value)}
                      placeholder="08xxxxxxxxxx"
                      className="h-12 w-full border border-[#15499A]/25 bg-[#FAFAFA] px-3.5 text-sm outline-none transition focus:border-[#15499A] focus:bg-white"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="ant-mono mb-1.5 block text-[10.5px] text-[#243247]">
                      {isEn ? "Company" : "Perusahaan"}
                    </label>
                    <input
                      id="kontak-perusahaan"
                      type="text"
                      value={fc}
                      onChange={(e) => setFc(e.target.value)}
                      placeholder={isEn ? "Optional" : "Nama perusahaan (opsional)"}
                      className="h-12 w-full border border-[#15499A]/25 bg-[#FAFAFA] px-3.5 text-sm outline-none transition focus:border-[#15499A] focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="ant-mono mb-1.5 block text-[10.5px] text-[#243247]">
                      {isEn ? "Service needed" : "Layanan dibutuhkan"}
                    </label>
                    <select
                      id="kontak-layanan"
                      value={fsel}
                      onChange={(e) => setFsel(e.target.value)}
                      className="h-12 w-full border border-[#15499A]/25 bg-[#FAFAFA] px-3 text-sm outline-none transition focus:border-[#15499A] focus:bg-white"
                    >
                      <option value="">{isEn ? "Select service" : "Pilih layanan"}</option>
                      <option value="Testing & Commissioning">Testing &amp; Commissioning</option>
                      <option value="Gardu Induk 70-500 kV">Gardu Induk 70–500 kV</option>
                      <option value="Solar Panel / PLTS">Solar Panel / PLTS</option>
                      <option value="Instalasi Listrik Industri">Instalasi Listrik Industri</option>
                      <option value="Preventive Maintenance">Preventive Maintenance</option>
                      <option value="Sewa Alat Uji">Sewa &amp; Mobilisasi Alat Uji</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="ant-mono mb-1.5 block text-[10.5px] text-[#243247]">
                    {isEn ? "Project summary" : "Ringkasan proyek"}
                  </label>
                  <textarea
                    id="kontak-ringkasan"
                    rows={4}
                    value={fmsg}
                    onChange={(e) => setFmsg(e.target.value)}
                    placeholder={
                      isEn
                        ? "Site location, voltage/kWp capacity, and target timeline..."
                        : "Lokasi proyek, kapasitas tegangan/kWp, dan perkiraan jadwal..."
                    }
                    className="w-full border border-[#15499A]/25 bg-[#FAFAFA] p-3.5 text-sm outline-none transition focus:border-[#15499A] focus:bg-white"
                  />
                </div>

                {formErr && (
                  <p
                    role="alert"
                    className="border border-red-300 bg-red-50 px-4 py-3 text-xs font-medium text-red-800"
                  >
                    {formErr}
                  </p>
                )}
                {formOk && (
                  <p
                    role="status"
                    className="border border-[#15499A]/25 bg-[#EBF3FC] px-4 py-3 text-xs font-medium text-[#0B192F]"
                  >
                    {isEn
                      ? "Thank you, your inquiry has been logged. "
                      : "Terima kasih, permintaan Anda sudah tercatat. "}
                    <a
                      href={formOk}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold underline underline-offset-4"
                    >
                      {isEn ? "Continue on WhatsApp →" : "Lanjut chat di WhatsApp →"}
                    </a>
                  </p>
                )}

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
                          ? "Submit Project Brief"
                          : "Kirim Permintaan"}
                    </span>
                    <span className="ant-btn-icon ant-btn-icon-right">→</span>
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
