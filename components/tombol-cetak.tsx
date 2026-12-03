"use client";

export function TombolCetakSertifikat() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="tombol tombol-kedua w-full text-label print:hidden"
    >
      Cetak / Simpan PDF Sertifikat
    </button>
  );
}
