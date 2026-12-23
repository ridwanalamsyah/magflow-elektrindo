"use client";

import { useRef, useState } from "react";
import { FormProspek } from "../FormProspek";
import type { Dwi } from "../isi-layanan";

type Pilih = { t: Dwi; n: number; sebab?: Dwi };
const SOAL: { t: Dwi; pilih: Pilih[] }[] = [
  {
    t: ["Berapa umur trafonya?", "How old is the transformer?"],
    pilih: [
      { t: ["Kurang dari 5 tahun", "Under 5 years"], n: 0 },
      { t: ["5 sampai 15 tahun", "5 to 15 years"], n: 1 },
      { t: ["Lebih dari 15 tahun", "Over 15 years"], n: 2, sebab: ["Umur trafo sudah lebih dari 15 tahun.", "The transformer is over 15 years old."] },
      { t: ["Tidak tahu", "Not sure"], n: 1, sebab: ["Umur trafo belum diketahui.", "Its age is unknown."] },
    ],
  },
  {
    t: ["Kapan terakhir diperiksa?", "When was it last checked?"],
    pilih: [
      { t: ["Dalam setahun terakhir", "Within the last year"], n: 0 },
      { t: ["1 sampai 3 tahun lalu", "1 to 3 years ago"], n: 1 },
      { t: ["Lebih dari 3 tahun atau belum pernah", "Over 3 years ago, or never"], n: 3, sebab: ["Sudah lama tidak diperiksa.", "It hasn't been checked for a long time."] },
      { t: ["Tidak tahu", "Not sure"], n: 2, sebab: ["Riwayat pemeriksaannya tidak tercatat.", "There is no record of past checks."] },
    ],
  },
  {
    t: ["Ada rembesan minyak, bau, atau suara yang tidak biasa?", "Any oil leaks, smells or unusual noise?"],
    pilih: [
      { t: ["Tidak ada", "None"], n: 0 },
      { t: ["Ada", "Yes"], n: 9, sebab: ["Ada rembesan, bau, atau suara yang tidak biasa.", "There is a leak, smell or unusual noise."] },
      { t: ["Belum pernah dilihat", "Haven't looked"], n: 1 },
    ],
  },
  {
    t: ["Setahun ini listrik pernah padam tanpa sebab jelas?", "Any unexplained outages this year?"],
    pilih: [
      { t: ["Tidak pernah", "Never"], n: 0 },
      { t: ["Sekali", "Once"], n: 2, sebab: ["Pernah padam tanpa sebab yang jelas.", "It has gone out without a clear cause."] },
      { t: ["Beberapa kali", "Several times"], n: 5, sebab: ["Beberapa kali padam tanpa sebab yang jelas.", "It has gone out several times without a clear cause."] },
    ],
  },
  {
    t: ["Apa dampaknya bila listrik mendadak padam?", "What happens if it suddenly fails?"],
    pilih: [
      { t: ["Masih bisa bekerja", "We can still work"], n: 0 },
      { t: ["Sebagian pekerjaan berhenti", "Some work stops"], n: 1 },
      { t: ["Produksi berhenti total", "Production stops completely"], n: 2, sebab: ["Padam mendadak akan menghentikan produksi.", "A sudden outage would stop production."] },
    ],
  },
];

const HASIL: { t: Dwi; d: Dwi }[] = [
  { t: ["Belum mendesak", "Not urgent"], d: ["Lanjutkan pemeriksaan berkala dan simpan catatannya.", "Keep up regular checks and keep the records."] },
  { t: ["Sebaiknya dijadwalkan", "Worth scheduling"], d: ["Rencanakan pemeriksaan pada jadwal padam berikutnya, sebelum menjadi gangguan.", "Plan a check at your next outage window, before it becomes a fault."] },
  { t: ["Sebaiknya segera diperiksa", "Check it soon"], d: ["Ada tanda yang perlu segera ditangani. Demi keselamatan, jangan membuka atau menyentuh trafo.", "There are signs that shouldn't wait. Don't open or touch the transformer yourself."] },
];

/** Lima pertanyaan singkat; hasilnya perkiraan awal, bukan diagnosis. */
export function CekTrafo({ L }: { L: 0 | 1 }) {
  const [jawab, setJawab] = useState<number[]>([]);
  const judul = useRef<HTMLHeadingElement>(null);
  const soal = SOAL[jawab.length];
  const terpilih = jawab.map((n, i) => SOAL[i].pilih[n]);
  const nilai = terpilih.reduce((a, p) => a + p.n, 0);
  const tingkat = nilai >= 7 ? 2 : nilai >= 3 ? 1 : 0;
  const sebab = terpilih.filter((p) => p.sebab);

  function pindah(j: number[]) {
    setJawab(j);
    requestAnimationFrame(() => judul.current?.focus({ preventScroll: true }));
  }

  return (
    <div className="flex min-h-[470px] flex-col rounded-[18px] bg-white p-6 text-[#0B192F] shadow-[0_30px_60px_-34px_rgba(11,25,47,0.35)] sm:p-8">
      <p aria-live="polite" className="text-[15px] font-medium text-[#15499A]">
        {soal ? (L ? `Question ${jawab.length + 1} of ${SOAL.length}` : `Pertanyaan ${jawab.length + 1} dari ${SOAL.length}`) : L ? "Your result" : "Hasil Anda"}
      </p>
      <div aria-hidden className="mt-3 h-1 rounded-[2px] bg-[#E3EBF6]">
        <div className="h-full rounded-[2px] bg-[#15499A] transition-[width] duration-300" style={{ width: `${(jawab.length / SOAL.length) * 100}%` }} />
      </div>
      <h2 ref={judul} tabIndex={-1} className="mt-6 text-[25px] leading-[1.18] font-medium tracking-[-0.02em] outline-none sm:text-[30px]">
        {soal ? soal.t[L] : HASIL[tingkat].t[L]}
      </h2>
      {soal ? (
        <ul className="mt-6 grid gap-2">
          {soal.pilih.map((p, n) => (
            <li key={p.t[0]}>
              <button type="button" onClick={() => pindah([...jawab, n])} className="min-h-[54px] w-full rounded-[10px] bg-[#EEF3FA] px-4 py-3 text-left text-[16.5px] font-medium transition-colors hover:bg-[#15499A] hover:text-white">
                {p.t[L]}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-3">
          <p className="text-[16.5px] leading-[1.55] text-[#243247]">{HASIL[tingkat].d[L]}</p>
          {sebab.length > 0 && (
            <>
              <p className="mt-5 text-[15px] font-medium">{L ? "Why" : "Alasannya"}</p>
              <ul className="mt-1.5 list-disc space-y-1 pl-5 text-[16px] leading-[1.5] text-[#243247]">
                {sebab.map((p) => (
                  <li key={p.t[0] + p.n}>{p.sebab![L]}</li>
                ))}
              </ul>
            </>
          )}
          <div className="mt-6">
            <FormProspek data={{ sumber: "kontak", layanan: "Pemeliharaan", ringkasan: `Cek trafo di situs: ${HASIL[tingkat].t[0]}. ${terpilih.map((p) => p.t[0]).join(", ")}`.slice(0, 290) }} isEn={L === 1} labelTombol={L ? "Ask for a check" : "Minta diperiksa"} />
          </div>
          <p className="mt-4 text-[14px] leading-[1.5] text-[#4A5568]">{L ? "An early guide based on your answers, not a replacement for an on-site check." : "Perkiraan awal dari jawaban Anda, bukan pengganti pemeriksaan di lokasi."}</p>
        </div>
      )}
      {jawab.length > 0 && (
        <button type="button" onClick={() => pindah(soal ? jawab.slice(0, -1) : [])} className="mt-auto min-h-[44px] self-start pt-4 text-[15px] text-[#4A5568] hover:text-[#0B192F]">
          {soal ? (L ? "Back" : "Kembali") : L ? "Start over" : "Ulangi"}
        </button>
      )}
    </div>
  );
}
