import { ObrolanAsisten } from "@/components/kantor/asisten";
import { Kepala } from "@/components/kantor/ui";
import { konteksKantor, punya, punyaGlobal } from "@/lib/server/kantor";

export const dynamic = "force-dynamic";

export default async function Asisten() {
  const ctx = await konteksKantor();
  const saran = [
    "Apa saja yang perlu saya putuskan hari ini?",
    ...(punyaGlobal(ctx, ["finance", "direktur"]) ? ["Tagihan mana yang terlambat atau jatuh tempo minggu ini?"] : []),
    ...(punya(ctx, ["hr", "hse", "direktur", "pm"]) ? ["Sertifikat siapa yang habis dalam 30 hari?"] : []),
    "Buatkan ringkasan kondisi proyek yang sedang berjalan.",
    "Tuliskan draf pengumuman safety briefing untuk semua site.",
  ];
  return (
    <>
      <Kepala judul="Asisten AI" keterangan="Tanya kondisi proyek, tagihan, K3, dan tim, atau minta dibuatkan draf tulisan. Asisten hanya melihat data yang boleh Anda lihat." />
      <ObrolanAsisten nama={ctx.pegawai.nama.split(" ")[0]} saran={saran.slice(0, 4)} />
    </>
  );
}
