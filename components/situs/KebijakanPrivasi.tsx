"use client";

import { useBahasa } from "./BahasaContext";

import { ShellSitus, useKontakSitus } from "./ShellSitus";

const ISI: { j: [string, string]; p: [string, string][] }[] = [
  {
    j: ["Pengunjung situs", "Website visitors"],
    p: [
      ["Saat Anda mengirim formulir, kami menyimpan nama, nomor WhatsApp, email, perusahaan, dan isi pesan Anda. Data ini dipakai untuk membalas dan menyiapkan penawaran.", "When you send a form we store your name, WhatsApp number, email, company and message. We use it to reply and prepare a quotation."],
      ["Pelamar kerja mengirim data diri dan berkas lamaran. Hanya tim HR dan pimpinan yang memakainya untuk seleksi.", "Job applicants send personal details and application files. Only HR and management use them for selection."],
      ["Pilihan bahasa disimpan di perangkat Anda sendiri. Situs ini tidak memasang iklan.", "Your language choice is kept on your own device. This site carries no advertising."],
    ],
  },
  {
    j: ["Karyawan yang memakai aplikasi", "Employees using the app"],
    p: [
      ["Lokasi dan foto diambil saat absen, membuat laporan, atau mengirim tanda darurat. Lokasi dipakai untuk memastikan absen dilakukan di tempat kerja.", "Location and photos are taken when clocking in, reporting, or raising an emergency. Location confirms that attendance happens at the workplace."],
      ["Data wajah dipakai hanya untuk mencocokkan orang saat absen, bukan untuk hal lain.", "Face data is used only to match the person at attendance, and for nothing else."],
      ["Data gaji, kasbon, sertifikat, dan catatan keselamatan dipakai untuk urusan kepegawaian. Aksesnya dibatasi menurut jabatan.", "Pay, advances, certificates and safety records are used for employment matters. Access is limited by role."],
      ["Bila aplikasi atau situs mengalami gangguan, laporan teknis singkat terkirim otomatis agar bisa kami perbaiki. Nomor telepon, email, dan angka panjang disamarkan lebih dulu.", "If the app or site fails, a short technical report is sent automatically so we can fix it. Phone numbers, emails and long numbers are masked first."],
    ],
  },
  {
    j: ["Klien yang memakai portal", "Clients using the portal"],
    p: [["Klien hanya melihat proyeknya sendiri: dokumen, laporan, tagihan, dan tiket. Klien lain tidak bisa melihatnya.", "Clients only see their own project: documents, reports, invoices and tickets. Other clients cannot see it."]],
  },
  {
    j: ["Dengan siapa data dibagikan", "Who we share data with"],
    p: [
      ["Kami tidak menjual data. Data disimpan di layanan Cloudflare. Untuk menampilkan cuaca, titik lokasi proyek dikirim ke Open-Meteo tanpa nama orang.", "We do not sell data. It is stored with Cloudflare. To show the weather, a project's coordinates are sent to Open-Meteo without anyone's name."],
      ["Bila fitur Asisten AI di panel kantor dipakai, pertanyaan yang diketik diproses oleh Google. Pesan WhatsApp dan email dikirim lewat penyedia layanan pesan.", "When staff use the AI assistant in the office panel, what they type is processed by Google. WhatsApp and email messages go through messaging providers."],
    ],
  },
  {
    j: ["Hak Anda", "Your rights"],
    p: [["Anda boleh meminta salinan, perbaikan, atau penghapusan data Anda. Data yang wajib disimpan menurut hukum, seperti catatan pajak dan gaji, tetap kami simpan sampai masa wajibnya selesai.", "You may ask for a copy, a correction, or deletion of your data. Records we must keep by law, such as tax and payroll, stay until that period ends."]],
  },
];

export function KebijakanPrivasi() {
  const { isEn } = useBahasa();
  const L = isEn ? 1 : 0;
  const kontak = useKontakSitus();
  return (
    <ShellSitus>
      <article className="bg-white py-14 sm:py-20 lg:py-24">
        <div className="ant-section">
          <h1 className="text-[36px] leading-[1.06] font-semibold tracking-[-0.03em] text-[#0B192F] sm:text-[52px]">{isEn ? "Privacy" : "Kebijakan privasi"}</h1>
          <p className="mt-5 max-w-[60ch] text-[17px] leading-[1.6] text-[#243247]">
            {isEn ? "What data we collect, what it is for, and how to ask us to remove it." : "Data apa yang kami kumpulkan, untuk apa, dan bagaimana meminta kami menghapusnya."}
          </p>
          <div className="mt-12 space-y-12">
            {ISI.map((b) => (
              <section key={b.j[0]} className="grid gap-4 border-t border-[#0B192F]/12 pt-6 lg:grid-cols-12 lg:gap-x-12">
                <h2 className="u-pilat-20 text-[#0B192F] lg:col-span-4">{b.j[L]}</h2>
                <div className="max-w-[65ch] space-y-4 text-[16.5px] leading-[1.65] text-[#243247] lg:col-span-8">
                  {b.p.map((x) => (
                    <p key={x[0]}>{x[L]}</p>
                  ))}
                </div>
              </section>
            ))}
            <section className="grid gap-4 border-t border-[#0B192F]/12 pt-6 lg:grid-cols-12 lg:gap-x-12">
              <h2 className="u-pilat-20 text-[#0B192F] lg:col-span-4">{isEn ? "Contact" : "Hubungi kami"}</h2>
              <p className="max-w-[65ch] text-[16.5px] leading-[1.65] text-[#243247] lg:col-span-8">
                {isEn ? "Send your request to " : "Kirim permintaan Anda ke "}
                <a href={`mailto:${kontak.email}`} className="font-medium text-[#15499A] underline underline-offset-4">
                  {kontak.email}
                </a>
                {isEn ? " or by WhatsApp to " : " atau lewat WhatsApp ke "}
                <a href={`https://wa.me/${kontak.wa}`} className="font-medium whitespace-nowrap text-[#15499A] underline underline-offset-4">
                  {kontak.telepon}
                </a>
                .
              </p>
            </section>
          </div>
        </div>
      </article>
    </ShellSitus>
  );
}
