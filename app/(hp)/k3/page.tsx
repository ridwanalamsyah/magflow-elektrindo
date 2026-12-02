import Link from "next/link";
import { NavBawahHp } from "@/components/nav-bawah-hp";

const MENU_K3 = [
  {
    href: "/k3/jsa",
    judul: "Fit to work dan JSA",
    ket: "4 pertanyaan kesiapan kerja sebelum rapat pagi",
  },
  {
    href: "/k3/tbm",
    judul: "Toolbox meeting, PTW, dan LOTO",
    ket: "Daftar hadir peserta yang sudah absen, izin kerja, dan gembok LOTO",
  },
  {
    href: "/k3/insiden",
    judul: "Lapor insiden",
    ket: "Nyaris celaka, kecelakaan, kondisi tidak aman, kerusakan alat",
  },
];

export default function HalamanK3() {
  return (
    <main className="min-h-dvh bg-latar pb-24">
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-garis bg-kartu px-4 py-3">
        <h1 className="text-[20px] font-semibold text-teks">K3 harian</h1>
        <Link
          href="/k3/sos"
          className="flex h-9 items-center rounded-tombol bg-bahaya px-3.5 text-label font-semibold text-white"
        >
          SOS
        </Link>
      </header>

      <div className="space-y-4 px-4 pt-4">
        <section className="rounded-kartu border border-bahaya/30 bg-[#FEF2F2] p-4">
          <p className="text-isi font-semibold text-bahaya">Darurat di lapangan?</p>
          <p className="mt-0.5 text-label text-teks-2">
            Tahan tombol SOS selama 2 detik untuk mengirim lokasi langsung ke HSE, site lead, dan
            PM.
          </p>
          <Link href="/k3/sos" className="tombol mt-3 w-full bg-bahaya text-white">
            Buka darurat SOS
          </Link>
        </section>

        <div className="daftar">
          {MENU_K3.map((m) => (
            <Link
              key={m.href}
              href={m.href}
              className="flex min-h-[64px] items-center justify-between gap-3 px-4 py-3.5 active:bg-latar"
            >
              <div>
                <p className="text-isi font-medium text-teks">{m.judul}</p>
                <p className="text-label text-samar">{m.ket}</p>
              </div>
              <span className="text-samar">›</span>
            </Link>
          ))}
        </div>
      </div>

      <NavBawahHp />
    </main>
  );
}
