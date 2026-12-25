import { formatRupiah, formatTanggalPendek } from "@/lib/format";
import { nomorWa } from "@/lib/server/wa";

/** Pesan pengingat yang sudah terisi; staf membaca dan mengirimnya sendiri dari WhatsApp. */
export function pesanPenagihan(t: { nomor: string; nominal: number; jatuhTempo: string; lewat: boolean; kontak: string | null; hp: string | null }) {
  const isi = [
    `Yth. ${t.kontak || "Bapak/Ibu"},`,
    `kami dari PT. Magflow Elektrindo Persada mengingatkan invoice ${t.nomor} sebesar ${formatRupiah(t.nominal)} yang ${t.lewat ? "sudah jatuh tempo pada" : "jatuh tempo"} ${formatTanggalPendek(t.jatuhTempo)}.`,
    "Bila sudah ditransfer, mohon kirim bukti transfernya agar segera kami cocokkan. Terima kasih.",
  ].join("\n\n");
  return `https://wa.me/${(nomorWa([t.hp])[0] ?? "").replace(/^0/, "62")}?text=${encodeURIComponent(isi)}`;
}
