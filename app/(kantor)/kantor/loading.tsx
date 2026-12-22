export default function MemuatKantor() {
  return (
    <div aria-busy="true" aria-label="Memuat halaman">
      <div className="kepala-foto">
        <div className="h-8 w-52 max-w-full rounded-lg bg-current opacity-15" />
        <div className="mt-3 h-4 w-80 max-w-full rounded-md bg-current opacity-10" />
      </div>
      <div className="space-y-4 pt-2">
        <div className="kilau h-5 w-44 rounded" />
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="kilau h-12 w-full rounded-lg" />
        ))}
      </div>
    </div>
  );
}
