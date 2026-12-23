/* eslint-disable @next/next/no-img-element */
"use client";

import { useState } from "react";

const UJI: [string, string, string, string][] = [
  ["Perbandingan lilitan", "Turns ratio", "0,12%", "0,50%"],
  ["Tahanan isolasi", "Insulation resistance", "4.850 MΩ", "1.000 MΩ"],
  ["Tahanan kumparan", "Winding resistance", "0,8%", "2,0%"],
  ["Kekuatan minyak", "Oil strength", "62 kV", "50 kV"],
];

function Laporan({ L }: { L: 0 | 1 }) {
  const a = (s: string) => (L ? s.replace(/[.,]/g, (c) => (c === "," ? "." : ",")) : s);
  return (
    <div className="mx-auto w-full max-w-[560px] rounded-[4px] bg-white p-5 text-[#0B192F] shadow-[0_30px_60px_-30px_rgba(11,25,47,0.45)] sm:p-9">
      <div className="flex items-start justify-between gap-4 border-b border-[#0B192F]/15 pb-4">
        <img src="/assets/logo.png" alt="" className="h-8 w-auto sm:h-10" />
        <p className="text-right text-[13px] leading-[1.45] text-[#4A5568]">
          UJI-CONTOH-001
          <br />
          {L ? "Example, not a real result" : "Contoh, bukan hasil sebenarnya"}
        </p>
      </div>
      <h3 className="mt-5 text-[20px] leading-[1.2] font-semibold sm:text-[23px]">{L ? "Transformer test report" : "Laporan uji trafo"}</h3>
      <p className="mt-1.5 text-[14px] text-[#4A5568]">PT Contoh Industri, Trafo 1</p>
      <table className="mt-5 w-full text-left text-[13.5px] sm:text-[15px]">
        <thead className="text-[#4A5568]">
          <tr className="border-b border-[#0B192F]/15">
            <th className="py-2 pr-2 font-medium">{L ? "Test" : "Pengujian"}</th>
            <th className="py-2 pr-2 font-medium">{L ? "Result" : "Hasil"}</th>
            <th className="py-2 pr-2 font-medium">{L ? "Limit" : "Batas"}</th>
          </tr>
        </thead>
        <tbody>
          {UJI.map((u) => (
            <tr key={u[0]} className="border-b border-[#0B192F]/10">
              <td className="py-2.5 pr-2">{L ? u[1] : u[0]}</td>
              <td className="py-2.5 pr-2 font-medium whitespace-nowrap tabular-nums">{a(u[2])}</td>
              <td className="py-2.5 pr-2 whitespace-nowrap text-[#4A5568] tabular-nums">{a(u[3])}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-6 flex items-end justify-between gap-4">
        <div>
          <p className="text-[14px] text-[#4A5568]">{L ? "Conclusion" : "Kesimpulan"}</p>
          <p className="mt-0.5 text-[18px] font-semibold text-[#177245]">{L ? "Fit for service" : "Layak beroperasi"}</p>
        </div>
        <p className="max-w-[18ch] text-right text-[13px] leading-[1.45] text-[#4A5568]">{L ? "Signed by the tester and your representative" : "Ditandatangani penguji dan wakil Anda"}</p>
      </div>
    </div>
  );
}

function Portal({ L }: { L: 0 | 1 }) {
  const kabar = L
    ? [["Wed", "Panel 2 connected and labelled"], ["Tue", "Main cable pulled to the panel room"], ["Mon", "Cable tray finished"]]
    : [["Rab", "Panel 2 tersambung dan diberi label"], ["Sel", "Kabel utama ditarik ke ruang panel"], ["Sen", "Rak kabel selesai dipasang"]];
  const dok = L ? ["Test report", "Final drawings", "Handover record"] : ["Laporan uji", "Gambar akhir", "Berita acara serah terima"];
  return (
    <div className="mx-auto w-full max-w-[640px] overflow-hidden rounded-[14px] bg-[#F3F5F9] text-[#0B192F] shadow-[0_30px_60px_-30px_rgba(11,25,47,0.45)]">
      <div className="flex items-center justify-between bg-white px-5 py-3.5 sm:px-7">
        <img src="/assets/logo.png" alt="" className="h-7 w-auto" />
        <p className="text-[14px] text-[#4A5568]">PT Contoh Industri</p>
      </div>
      <div className="p-5 sm:p-7">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h3 className="max-w-[16ch] text-[21px] leading-[1.15] font-semibold sm:text-[25px]">{L ? "New production line installation" : "Instalasi lini produksi baru"}</h3>
          <p className="text-[34px] leading-none font-semibold tracking-[-0.03em] tabular-nums sm:text-[42px]">72%</p>
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-[3px] bg-[#DCE4F0]">
          <div className="h-full w-[72%] bg-[#15499A]" />
        </div>
        <div className="mt-7 grid gap-7 sm:grid-cols-5">
          <div className="sm:col-span-3">
            <p className="text-[15px] font-semibold">{L ? "News from the site" : "Kabar dari lapangan"}</p>
            <ul className="mt-2.5 space-y-2.5 text-[15px] leading-[1.4]">
              {kabar.map((k) => (
                <li key={k[1]} className="flex gap-3">
                  <span className="w-8 shrink-0 text-[#4A5568]">{k[0]}</span>
                  {k[1]}
                </li>
              ))}
            </ul>
          </div>
          <div className="sm:col-span-2">
            <p className="text-[15px] font-semibold">{L ? "Documents" : "Dokumen"}</p>
            <ul className="mt-2.5 space-y-2.5 text-[15px] leading-[1.4] text-[#15499A]">
              {dok.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Contoh laporan dan Portal Klien, digambar dengan data rekaan. */
export function ContohHasil({ L }: { L: 0 | 1 }) {
  const [p, setP] = useState(0);
  const isi = L
    ? [["The report", "Results next to their limits, with a conclusion anyone can read."], ["The Client Portal", "Progress, site news and documents in one place, on your phone or laptop."]]
    : [["Laporan uji", "Hasil di sebelah batas amannya, dengan kesimpulan yang mudah dibaca."], ["Portal Klien", "Kemajuan, kabar lapangan, dan dokumen di satu tempat, dari HP atau laptop."]];
  return (
    <section className="bg-[#DFE8F5] py-12 sm:py-16 lg:py-20">
      <div className="ant-section grid items-center gap-8 lg:grid-cols-12 lg:gap-14">
        <div className="lg:col-span-5">
          <h2 className="u-h3 text-[#0B192F]">{L ? "What you will receive" : "Yang akan Anda terima"}</h2>
          <div role="group" aria-label={L ? "Examples" : "Contoh"} className="mt-6 sm:mt-8">
            {isi.map((x, i) => (
              <button key={x[0]} type="button" aria-pressed={p === i} onClick={() => setP(i)} className="group block w-full border-t border-[#0B192F]/15 py-4 text-left last:border-b sm:py-5">
                <span className={`text-[20px] font-medium transition-colors sm:text-[22px] ${p === i ? "text-[#15499A]" : "text-[#0B192F]/70 group-hover:text-[#0B192F]"}`}>{x[0]}</span>
                {p === i && <span className="mt-1.5 block max-w-[42ch] text-[16px] leading-[1.5] text-[#243247]">{x[1]}</span>}
              </button>
            ))}
          </div>
          <p className="mt-4 text-[14px] text-[#4A5568]">{L ? "Shown with made-up data." : "Ditampilkan dengan data rekaan."}</p>
        </div>
        <div className="grid min-h-[430px] items-center lg:col-span-7 lg:min-h-[480px]">{p === 0 ? <Laporan L={L} /> : <Portal L={L} />}</div>
      </div>
    </section>
  );
}
