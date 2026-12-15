/**
 * Tampil seketika saat pindah halaman panel, sambil data halaman berikutnya dimuat di server.
 * Bentuknya meniru isi halaman (judul, ringkasan, daftar) supaya tidak ada lompatan tata letak.
 */
export default function MemuatKantor() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Memuat halaman">
      <div className="space-y-2">
        <div className="kilau h-7 w-56 rounded-md" />
        <div className="kilau h-4 w-80 max-w-full rounded-md" />
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-xl border border-garis bg-kartu p-4">
            <div className="kilau h-3 w-20 rounded" />
            <div className="kilau mt-3 h-6 w-16 rounded" />
          </div>
        ))}
      </div>
      <div className="overflow-hidden rounded-xl border border-garis bg-kartu">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 border-b border-garis px-4 py-4 last:border-b-0">
            <div className="kilau h-9 w-9 shrink-0 rounded-full" />
            <div className="flex-1 space-y-2">
              <div className="kilau h-3.5 w-1/3 rounded" />
              <div className="kilau h-3 w-1/2 rounded" />
            </div>
            <div className="kilau h-6 w-20 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
