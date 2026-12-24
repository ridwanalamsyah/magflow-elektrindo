import { Lencana } from "@/components/kantor/ui";
import { persenSerapan, tingkatAnggaran, type AnggaranProyek } from "@/lib/anggaran";

/** Lencana di kartu proyek; diam selama biaya masih jauh dari RAB. */
export function PeringatanRab({ a }: { a: AnggaranProyek }) {
  const t = tingkatAnggaran(a);
  if (t === "aman") return null;
  return (
    <span className="mt-3 inline-block">
      <Lencana nada={t === "lewat" ? "bahaya" : "peringatan"}>{t === "lewat" ? "Biaya melewati RAB" : "Biaya mendekati RAB"} ({persenSerapan(a)}%)</Lencana>
    </span>
  );
}
