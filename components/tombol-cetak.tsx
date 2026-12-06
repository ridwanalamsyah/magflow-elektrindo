"use client";

export function TombolCetakSertifikat({ kode }: { kode?: string }) {
  return (
    <div className="flex flex-col gap-2 print:hidden">
      {kode && (
        <a
          href={`/api/pdf/sertifikat/${encodeURIComponent(kode)}`}
          className="tombol tombol-utama w-full text-label"
        >
          Unduh PDF Sertifikat Resmi (QR)
        </a>
      )}
      <button
        type="button"
        onClick={() => window.print()}
        className="tombol tombol-kedua w-full text-label"
      >
        Cetak Halaman
      </button>
    </div>
  );
}
