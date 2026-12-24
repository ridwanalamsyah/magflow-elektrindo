const LABEL: Record<string, string> = {
  konsumsi_kwh_hari: "Pemakaian per hari",
  sistem: "Sistem",
  dipakai_siang_persen: "Dipakai siang hari",
  kapasitas_kwp: "Kapasitas",
  panel: "Jumlah panel",
  watt_panel: "Daya per panel",
  wilayah: "Wilayah",
  balik_modal_tahun: "Balik modal",
};
const SATUAN: Record<string, string> = { konsumsi_kwh_hari: " kWh", dipakai_siang_persen: "%", kapasitas_kwp: " kWp", panel: " lembar", watt_panel: " Wp", balik_modal_tahun: " tahun" };
const SISTEM: Record<string, string> = { ongrid: "On-grid", offgrid: "Off-grid", hybrid: "Hybrid" };

const nilai = (k: string, v: unknown) => {
  if (typeof v === "boolean") return v ? "Ya" : "Tidak";
  if (k === "sistem") return SISTEM[String(v)] ?? String(v);
  return `${typeof v === "number" ? v.toLocaleString("id-ID", { maximumFractionDigits: 2 }) : String(v)}${SATUAN[k] ?? ""}`;
};

/** Isian lengkap yang dikirim pengunjung dari formulir atau kalkulator situs. */
export function RincianProspek({ detail }: { detail: unknown }) {
  const isi = Object.entries((detail ?? {}) as Record<string, unknown>).filter(([k, v]) => k !== "input" && v !== null && v !== "");
  if (!isi.length) return null;
  return (
    <details className="mt-1.5">
      <summary className="inline-block cursor-pointer text-label font-medium text-aksen">Lihat isian lengkap</summary>
      <dl className="mt-2 grid max-w-2xl grid-cols-[auto_minmax(0,1fr)] gap-x-5 gap-y-1 rounded-lg bg-latar px-4 py-3 text-label">
        {isi.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-samar">{LABEL[k] ?? k.replaceAll("_", " ").replace(/^\w/, (c) => c.toUpperCase())}</dt>
            <dd className="break-words text-teks">{nilai(k, v)}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
