import { LogoNama } from "@/components/logo";

/** Halaman cadangan saat tanpa sinyal dan halaman belum tersimpan di HP. */
export default function Offline() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
      <LogoNama />
      <h1 className="text-judul font-medium">Tidak ada sinyal</h1>
      <p className="max-w-xs text-teks-2">
        Data yang kamu buat tetap tersimpan di HP dan dikirim otomatis saat sinyal kembali.
      </p>
    </main>
  );
}
