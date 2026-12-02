"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { NavBawahHp } from "@/components/nav-bawah-hp";
import { keluarAkun } from "@/lib/akun/layanan";

const KERJA_HARIAN = [
  { href: "/absen", judul: "Absen", sub: "Masuk, pulang, riwayat" },
  { href: "/laporan", judul: "Laporan harian", sub: "Progres dan foto" },
  { href: "/k3/tbm", judul: "Toolbox meeting", sub: "TBM, PTW, LOTO" },
  { href: "/reimburse", judul: "Reimburse", sub: "Foto struk otomatis" },
  { href: "/pengajuan", judul: "Pengajuan", sub: "Izin, cuti, lembur, SPPD" },
  { href: "/jadwal", judul: "Jadwal dan cuti", sub: "Shift, libur, sisa cuti" },
  { href: "/k3/jsa", judul: "Siap kerja", sub: "Fit to work dan JSA" },
  { href: "/bantuan", judul: "Gambar dan SOP", sub: "Bisa dibuka offline" },
  { href: "/k3/insiden", judul: "Lapor insiden", sub: "Kecelakaan, nyaris celaka" },
  { href: "/notifikasi", judul: "Notifikasi", sub: "Pengingat dan status" },
  { href: "/akun", judul: "Akun", sub: "Kartu identitas, ganti HP, PIN" },
  { href: "/bantuan", judul: "Bantuan", sub: "Pengumuman dan panduan" },
];

const PENGUJIAN_SERAH_TERIMA = [
  { href: "/padam", judul: "Jendela padam", sub: "Hitung mundur, cek energize" },
  { href: "/alat", judul: "Terima alat uji", sub: "Pindai label aset" },
  { href: "/uji", judul: "Form uji", sub: "Uji rasio VT & template" },
  { href: "/survei", judul: "Survei PLTS", sub: "Atap dan kapasitas kWp" },
  { href: "/bast", judul: "Tanda tangan BAST", sub: "Di lokasi bersama klien" },
  { href: "/mode-lapangan", judul: "Mode lapangan", sub: "Teks besar, tahan absen" },
];

const SITE_LEAD_PM = [
  { href: "/periksa", judul: "Periksa laporan", sub: "3 perlu dicek hari ini" },
  { href: "/timesheet", judul: "Timesheet klien", sub: "Tanda tangan pengawas" },
  { href: "/absen-tim", judul: "Absen tim", sub: "Saat sinyal lemah, mobilisasi" },
  { href: "/temuan", judul: "Temuan", sub: "Punch list dan hambatan" },
  { href: "/k3/inspeksi", judul: "Inspeksi K3", sub: "Inspeksi, tamu, limbah B3" },
  { href: "/persetujuan", judul: "Persetujuan", sub: "Geser kartu untuk putuskan" },
  { href: "/kantor", judul: "Web kantor", sub: "Untuk layar besar" },
];

/** Layar M-Menu (Semua fitur) lengkap Fase 1–3 mengikuti kanvas hal-02. */
export default function HalamanMenu() {
  const router = useRouter();

  async function handleKeluar() {
    await keluarAkun();
    router.replace("/masuk");
  }

  return (
    <main className="min-h-dvh bg-latar pb-24">
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-garis bg-kartu px-4 py-3">
        <h1 className="text-[20px] font-semibold text-teks">Semua fitur</h1>
        <Link
          href="/k3/sos"
          className="flex h-9 items-center rounded-tombol bg-bahaya px-3.5 text-label font-semibold text-white"
        >
          SOS
        </Link>
      </header>

      <div className="space-y-5 px-4 pt-4">
        {[
          { judul: "Kerja harian", items: KERJA_HARIAN },
          { judul: "Pengujian dan serah terima", items: PENGUJIAN_SERAH_TERIMA },
          { judul: "Untuk site lead dan PM", items: SITE_LEAD_PM },
        ].map((grup) => (
          <section key={grup.judul} className="space-y-2">
            <h2 className="px-1 text-label text-samar">{grup.judul}</h2>
            <div className="grid grid-cols-2 gap-2.5">
              {grup.items.map((item) => (
                <Link
                  key={item.judul}
                  href={item.href}
                  className="kartu flex min-h-[78px] flex-col justify-between p-3.5 active:bg-latar"
                >
                  <p className="text-isi font-semibold text-teks">{item.judul}</p>
                  <p className="text-[12px] text-samar">{item.sub}</p>
                </Link>
              ))}
            </div>
          </section>
        ))}

        <button
          type="button"
          onClick={() => void handleKeluar()}
          className="block min-h-[48px] w-full text-center text-isi font-medium text-bahaya underline underline-offset-4"
        >
          Keluar dari akun
        </button>
      </div>

      <NavBawahHp />
    </main>
  );
}
