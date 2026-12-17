export default function MemuatKantor() {
  return (
    <div aria-busy="true" aria-label="Memuat halaman" className="space-y-5">
      <div className="space-y-2">
        <div className="kilau h-7 w-52 rounded-lg" />
        <div className="kilau h-4 w-80 max-w-full rounded-md" />
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="kartu p-4 sm:p-5">
          <div className="kilau h-3.5 w-24 rounded" />
          <div className="kilau mt-3 h-7 w-20 rounded-md" />
        </div>
        <div className="kartu p-4 sm:p-5">
          <div className="kilau h-3.5 w-28 rounded" />
          <div className="kilau mt-3 h-7 w-24 rounded-md" />
        </div>
        <div className="kartu p-4 sm:p-5">
          <div className="kilau h-3.5 w-24 rounded" />
          <div className="kilau mt-3 h-7 w-16 rounded-md" />
        </div>
        <div className="kartu p-4 sm:p-5">
          <div className="kilau h-3.5 w-28 rounded" />
          <div className="kilau mt-3 h-7 w-24 rounded-md" />
        </div>
      </div>
      <div className="kartu p-5">
        <div className="space-y-3">
          <div className="kilau h-4 w-44 rounded" />
          <div className="kilau h-11 w-full rounded-lg" />
          <div className="kilau h-11 w-full rounded-lg" />
          <div className="kilau h-11 w-full rounded-lg" />
        </div>
      </div>
    </div>
  );
}
