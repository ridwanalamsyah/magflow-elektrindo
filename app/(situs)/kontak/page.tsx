"use client";

import { useState } from "react";
import Link from "next/link";
import { ShellSitus } from "@/components/situs/ShellSitus";
import { useBahasa } from "@/components/situs/BahasaContext";
import { WA_NUMBER } from "@/components/situs/data";

export default function HalamanKontak() {
  const { isEn } = useBahasa();

  const [fn, setFn] = useState("");
  const [fw, setFw] = useState("");
  const [fc, setFc] = useState("");
  const [fsel, setFsel] = useState("");
  const [fmsg, setFmsg] = useState("");
  const [formErr, setFormErr] = useState<string | null>(null);
  const [formOk, setFormOk] = useState(false);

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
    setFormErr(null);

    void fetch("/api/publik/prospek", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        peluang: `${fsel || "Konsultasi Proyek"} — ${fc.trim() || nama}`,
        nilai: 0,
        nilaiTeks: "Estimasi menyusul",
        catatan: `Kontak Website: ${nama} (${wa}). ${fmsg.trim() || "Permintaan konsultasi proyek."}`,
      }),
    }).catch(() => {});

    const text = isEn
      ? `Hello PT. Magflow Elektrindo Persada,\n\n*Name:* ${nama}\n*WhatsApp:* ${wa}\n*Company:* ${fc.trim() || "-"}\n*Service:* ${fsel || "-"}\n*Details:*\n${fmsg.trim() || "-"}`
      : `Halo PT. Magflow Elektrindo Persada,\n\n*Nama:* ${nama}\n*WhatsApp:* ${wa}\n*Perusahaan:* ${fc.trim() || "-"}\n*Layanan:* ${fsel || "-"}\n*Detail Proyek:*\n${fmsg.trim() || "-"}`;

    window.open(`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
    setFormOk(true);
    setFn("");
    setFw("");
    setFc("");
    setFsel("");
    setFmsg("");
  }

  return (
    <ShellSitus>
      <section className="border-b border-zinc-200 bg-zinc-50/70 px-6 pt-24 pb-10 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <p className="text-xs font-semibold text-[#0B2D6B]">
            {isEn ? "Contact & Office" : "Hubungi Kami"}
          </p>
          <h1 className="mt-1.5 max-w-3xl text-3xl leading-[1.12] font-semibold tracking-[-0.03em] text-zinc-950 sm:text-4xl">
            {isEn ? "Let’s discuss your next project." : "Diskusikan kebutuhan proyek Anda."}
          </h1>
          <p className="mt-2.5 max-w-2xl text-[15px] leading-[1.55] text-zinc-600">
            {isEn
              ? "Fast 1×24 hour response from our engineering team for tenders, substation commissioning, solar PV surveys, or equipment mobilization."
              : "Respons cepat 1×24 jam dari tim engineering kami untuk tender, Testing & Commissioning gardu induk, survei PLTS, maupun mobilisasi alat uji."}
          </p>
        </div>
      </section>

      <section className="bg-white px-6 py-12 lg:px-8 lg:py-14">
        <div className="mx-auto grid max-w-6xl items-start gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-5">
            <div className="divide-y divide-zinc-200 rounded-2xl border border-zinc-200 bg-zinc-50/50 text-sm">
              <a
                href={`https://wa.me/${WA_NUMBER}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between px-5 py-4 transition hover:bg-white"
              >
                <div>
                  <p className="text-xs text-zinc-500">WhatsApp / Telepon</p>
                  <p className="font-medium text-zinc-950">+62 812-1061-6143 (Imadudin, S.T.)</p>
                </div>
                <span className="text-xs font-semibold text-[#0B2D6B]">Chat →</span>
              </a>
              <a
                href="mailto:magflow.e.persada@gmail.com"
                className="flex items-center justify-between px-5 py-4 transition hover:bg-white"
              >
                <div>
                  <p className="text-xs text-zinc-500">Email Resmi</p>
                  <p className="font-medium text-zinc-950">magflow.e.persada@gmail.com</p>
                </div>
                <span className="text-xs font-semibold text-[#0B2D6B]">Email →</span>
              </a>
              <div className="px-5 py-4">
                <p className="text-xs text-zinc-500">{isEn ? "Head Office" : "Kantor Pusat"}</p>
                <p className="font-medium text-zinc-950">
                  Jl. Cangkuang Cikalong, Kec. Cangkuang, Kab. Bandung, Jawa Barat 40375
                </p>
                <p className="mt-1 text-xs text-zinc-500">Senin – Jumat, 08.00 – 17.00 WIB</p>
              </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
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

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-zinc-50 px-5 py-4 text-xs">
              <a
                href="/assets/docs/company-profile-magflow-elektrindo-persada.pdf"
                download="Company_Profile_Magflow_Elektrindo_Persada_2026.pdf"
                className="font-semibold text-[#0B2D6B] hover:underline"
              >
                ↓ Download Company Profile 2026 (PDF)
              </a>
              <Link href="/karier" className="font-medium text-zinc-600 hover:text-zinc-950">
                {isEn ? "Careers →" : "Lowongan Karier →"}
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7">
            <form
              onSubmit={(e) => void handleSubmit(e)}
              className="rounded-2xl border border-zinc-200 bg-white p-7 sm:p-8"
            >
              <h2 className="text-lg font-semibold text-zinc-950">
                {isEn ? "Send a project inquiry" : "Kirim rincian kebutuhan proyek"}
              </h2>
              <p className="mt-1 text-xs text-zinc-500">
                {isEn
                  ? "Recorded into our project pipeline and routed directly to our engineering WhatsApp."
                  : "Tercatat otomatis pada daftar permintaan proyek kami dan langsung terhubung ke WhatsApp tim teknik."}
              </p>

              <div className="mt-6 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-zinc-700">
                      {isEn ? "Full name *" : "Nama lengkap *"}
                    </label>
                    <input
                      type="text"
                      value={fn}
                      onChange={(e) => setFn(e.target.value)}
                      placeholder={isEn ? "Your name" : "Nama lengkap Anda"}
                      className="h-11 w-full rounded-xl border border-zinc-200 bg-zinc-50/50 px-3.5 text-sm outline-none transition focus:border-[#0B2D6B] focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-zinc-700">WhatsApp *</label>
                    <input
                      type="tel"
                      value={fw}
                      onChange={(e) => setFw(e.target.value)}
                      placeholder="08xxxxxxxxxx"
                      className="h-11 w-full rounded-xl border border-zinc-200 bg-zinc-50/50 px-3.5 text-sm outline-none transition focus:border-[#0B2D6B] focus:bg-white"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-zinc-700">
                      {isEn ? "Company" : "Perusahaan"}
                    </label>
                    <input
                      type="text"
                      value={fc}
                      onChange={(e) => setFc(e.target.value)}
                      placeholder={isEn ? "Optional" : "Nama perusahaan (opsional)"}
                      className="h-11 w-full rounded-xl border border-zinc-200 bg-zinc-50/50 px-3.5 text-sm outline-none transition focus:border-[#0B2D6B] focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-zinc-700">
                      {isEn ? "Service needed" : "Layanan dibutuhkan"}
                    </label>
                    <select
                      value={fsel}
                      onChange={(e) => setFsel(e.target.value)}
                      className="h-11 w-full rounded-xl border border-zinc-200 bg-zinc-50/50 px-3 text-sm outline-none transition focus:border-[#0B2D6B] focus:bg-white"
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
                  <label className="mb-1.5 block text-xs font-medium text-zinc-700">
                    {isEn ? "Project summary" : "Ringkasan proyek"}
                  </label>
                  <textarea
                    rows={4}
                    value={fmsg}
                    onChange={(e) => setFmsg(e.target.value)}
                    placeholder={
                      isEn
                        ? "Site location, voltage/kWp capacity, and target timeline..."
                        : "Lokasi proyek, kapasitas tegangan/kWp, dan perkiraan jadwal..."
                    }
                    className="w-full rounded-xl border border-zinc-200 bg-zinc-50/50 p-3.5 text-sm outline-none transition focus:border-[#0B2D6B] focus:bg-white"
                  />
                </div>

                {formErr && (
                  <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                    {formErr}
                  </p>
                )}
                {formOk && (
                  <p className="rounded-xl bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-700">
                    {isEn
                      ? "Inquiry logged and WhatsApp opened."
                      : "Permintaan telah tercatat dan WhatsApp dibuka."}
                  </p>
                )}

                <div className="flex justify-end pt-1">
                  <button
                    type="submit"
                    className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#0B2D6B] px-6 text-sm font-medium text-white transition hover:bg-[#15499A]"
                  >
                    <span>{isEn ? "Send via WhatsApp →" : "Kirim via WhatsApp →"}</span>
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
