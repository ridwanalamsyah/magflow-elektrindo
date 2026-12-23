import type { IsianForm } from "@/components/kantor/aksi";

/** Isian perjanjian, dipakai saat menambah investor dan saat mengubah perjanjiannya. */
export function isianPerjanjian(b: Partial<Record<"nomor" | "tanggal" | "skema" | "persen" | "periode" | "ketentuan", string>> = {}): IsianForm[] {
  return [
    { nama: "nomorPerjanjian", label: "Nomor perjanjian", wajib: true, bawaan: b.nomor },
    { nama: "tanggalPerjanjian", label: "Tanggal perjanjian", tipe: "tanggal", wajib: true, bawaan: b.tanggal },
    {
      nama: "skema",
      label: "Cara bagi hasil",
      tipe: "pilih",
      wajib: true,
      bawaan: b.skema,
      opsi: [
        { nilai: "laba_proyek", label: "Persen dari laba proyek" },
        { nilai: "tetap_tahunan", label: "Persen tetap per tahun dari modal" },
        { nilai: "lainnya", label: "Ketentuan lain" },
      ],
    },
    { nama: "persen", label: "Persen", bawaan: b.persen, petunjuk: "Contoh 12,5. Kosongkan untuk ketentuan lain." },
    {
      nama: "periode",
      label: "Dibayar",
      tipe: "pilih",
      wajib: true,
      bawaan: b.periode,
      opsi: [
        { nilai: "bulanan", label: "Setiap bulan" },
        { nilai: "triwulan", label: "Setiap tiga bulan" },
        { nilai: "semester", label: "Setiap enam bulan" },
        { nilai: "tahunan", label: "Setiap tahun" },
        { nilai: "akhir_proyek", label: "Setelah proyek selesai" },
      ],
    },
    { nama: "ketentuan", label: "Ketentuan tambahan", tipe: "panjang", bawaan: b.ketentuan, petunjuk: "Terlihat oleh investor ini." },
  ];
}
