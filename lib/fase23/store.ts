"use client";

/**
 * Store terpadu Fase 2 & Fase 3: menghubungkan seluruh aksi lapangan (HP),
 * Web Kantor, Portal Klien, dan Website secara langsung (mis. BAST di HP ->
 * draf invoice di Keuangan; Kalkulator PLTS di website -> Pipeline Penjualan;
 * Mutasi gudang -> Surat jalan otomatis; Opname subkon disetujui PM -> Hutang vendor).
 */

export interface TemplateUji {
  id: string;
  nama: string;
  kolomCount: number;
  dipakai: number;
  batasGalat: number;
  rasioNominal: number;
  satuan: string;
  status: "Aktif" | "Draf";
}

export interface RekamUji {
  kode: string;
  judul: string;
  site: string;
  tanggal: string;
  alatUkur: string;
  lulus: boolean;
  saksi: string;
}

export interface InvoiceItem {
  id: string;
  nomor: string;
  proyekTermin: string;
  jatuhTempo: string;
  statusTempo: "draf_bast" | "lewat" | "segera" | "normal" | "retensi";
  nominal: number;
  dariBast?: boolean;
}

export interface HutangVendorItem {
  id: string;
  vendor: string;
  nomor: string;
  proyek: string;
  jatuhTempo: string;
  lewat?: boolean;
  nominal: number;
  dipilih?: boolean;
  dijadwalkan?: boolean;
}

export interface AlatUjiItem {
  id: string;
  kode: string;
  nama: string;
  dipegang: string;
  lokasi: string;
  kalibrasiTeks: string;
  kalibrasiStatus: "baik" | "segera" | "lewat";
  kembali: string;
}

export interface SuratJalanItem {
  id: string;
  nomor: string;
  tujuan: string;
  isi: string;
  status: "Draf" | "Dikirim" | "Diterima";
}

export interface PoItem {
  id: string;
  nomor: string;
  vendor: string;
  proyek: string;
  uraian: string;
  nominal: number;
  perluDirektur: boolean;
  status: "Menunggu PM" | "Menunggu direktur" | "Disetujui";
}

export interface SubkonItem {
  id: string;
  nama: string;
  pekerjaan: string;
  proyek: string;
  opnameTeks: string;
  kontrak: number;
  nominalTermin: number;
  status: "Menunggu opname" | "Disetujui" | "Lunas" | "Berjalan";
}

export interface PipelineItem {
  id: string;
  peluang: string;
  nilai: number;
  nilaiTeks: string;
  tahap: string;
  status: string;
  catatan: string;
}

export interface TemuanItem {
  id: string;
  nomor: string;
  kategori: "ncr" | "pengajuan" | "rfi" | "punch_list" | "hambatan";
  judul: string;
  bay: string;
  penanggungJawab: string;
  batasWaktu: string;
  akarMasalah?: string;
  status: "Terbuka" | "Ditutup";
}

export interface TiketLayanan {
  id: string;
  judul: string;
  klien: string;
  batasRespons: string;
  lewatSla?: boolean;
  teknisi?: string;
  status: "Terbuka" | "Ditangani" | "Selesai";
  catatan: string;
}

export interface DokumenBrankas {
  id: string;
  nama: string;
  kategori: "Legal perusahaan" | "Sertifikat badan usaha" | "K3" | "Alat uji" | "Pajak" | "Kontrak";
  nomor: string;
  berlakuTeks: string;
  status: "aman" | "peringatan" | "lewat";
}

import type { MutasiBank } from "@/lib/rekonsiliasi";

export interface LamaranHarian {
  id: string;
  posisi: string;
  nama: string;
  noHp: string;
  domisili: string;
  pengalaman: string;
  punyaAk3: boolean;
  status: "Baru" | "Seleksi" | "Diterima" | "Ditolak";
  tanggal: string;
}

export interface ProduksiPltsBulan {
  bulan: string;
  aktualKwh: number;
  targetKwh: number;
}

export interface SewaAlatItem {
  id: string;
  kodeAlat: string;
  namaAlat: string;
  penyewa: string;
  mulai: string;
  selesai: string;
  hari: number;
  tarifHarian: number;
  status: "Aktif" | "Kembali";
}

export interface StateFase23 {
  templatesUji: TemplateUji[];
  rekamUji: RekamUji[];
  invoices: InvoiceItem[];
  bastDitandatangani: boolean;
  bastKlienPortalSelesai: boolean;
  hutangVendor: HutangVendorItem[];
  alatUji: AlatUjiItem[];
  suratJalan: SuratJalanItem[];
  purchaseOrders: PoItem[];
  subkon: SubkonItem[];
  pipeline: PipelineItem[];
  temuan: TemuanItem[];
  tiket: TiketLayanan[];
  dokumen: DokumenBrankas[];
  keputusanDirektur: {
    id: string;
    judul: string;
    deskripsi: string;
    aksi: string;
    selesai: boolean;
  }[];
  pelatihan: {
    id: string;
    nama: string;
    peserta: string;
    jadwal: string;
    biaya: string;
    catatan: string;
    status: "Dijadwalkan" | "Menunggu" | "Selesai";
  }[];
  sistem: {
    verifikasi2fa: boolean;
    ringkasanWa18: boolean;
    cadanganHarian: boolean;
  };
  inspeksiK3Terakhir: {
    tanggal: string;
    lulus: number;
    total: number;
  };
  mutasiBank: MutasiBank[];
  lamaranHarian: LamaranHarian[];
  produksiPlts: ProduksiPltsBulan[];
  sewaAlat: SewaAlatItem[];
}

const KUNCI_23 = "magflow_fase23_store_v1";

function awal23(): StateFase23 {
  return {
    templatesUji: [
      { id: "tpl-vt", nama: "Uji rasio VT", kolomCount: 14, dipakai: 62, batasGalat: 0.5, rasioNominal: 1500, satuan: "150 kV : 100 V", status: "Aktif" },
      { id: "tpl-trafo", nama: "Tahanan isolasi trafo", kolomCount: 18, dipakai: 41, batasGalat: 5.0, rasioNominal: 1000, satuan: "MΩ pada 5 kV", status: "Aktif" },
      { id: "tpl-pmt", nama: "Waktu buka tutup PMT", kolomCount: 12, dipakai: 29, batasGalat: 5.0, rasioNominal: 30, satuan: "ms (maks 33 ms)", status: "Aktif" },
      { id: "tpl-plts", nama: "Uji string PLTS", kolomCount: 16, dipakai: 8, batasGalat: 2.0, rasioNominal: 820, satuan: "Voc (V DC)", status: "Draf" },
      { id: "tpl-relai", nama: "Uji relai jarak", kolomCount: 22, dipakai: 0, batasGalat: 3.0, rasioNominal: 100, satuan: "ms", status: "Draf" },
    ],
    rekamUji: [
      { kode: "UJI-2026-081", judul: "Laporan uji trafo 60 MVA — GI 150 kV Sukarame", site: "GI 150 kV Sukarame", tanggal: "30 November 2026", alatUkur: "Omicron CPC 100, MEP-AU-007", lulus: true, saksi: "Ir. Bayu Setiawan (PLN UPT)" },
      { kode: "UJI-2026-082", judul: "Uji rasio VT bay trafo 2 — GI 150 kV Sukarame", site: "GI 150 kV Sukarame", tanggal: "1 Desember 2026", alatUkur: "Omicron CPC 100, MEP-AU-007", lulus: true, saksi: "Ir. Bayu Setiawan (PLN UPT)" },
      { kode: "UJI-2026-079", judul: "Laporan uji inverter 1 sampai 5 — PLTS 500 kWp", site: "PT Garmen Cikarang", tanggal: "28 November 2026", alatUkur: "Fluke 87V, MEP-AU-031", lulus: true, saksi: "Bu Lestari (PT Garmen Cikarang)" },
    ],
    bastDitandatangani: false,
    bastKlienPortalSelesai: false,
    invoices: [
      { id: "inv-0", nomor: "INV/MEP/2612/031", proyekTermin: "GI 150 kV Sukarame — Termin BAST tahap 2 (45%)", jatuhTempo: "Jatuh tempo 30 hari", statusTempo: "draf_bast", nominal: 2122875000, dariBast: true },
      { id: "inv-1", nomor: "INV/2610/024", proyekTermin: "Gardu distribusi 20 kV Serpong, BAST akhir", jatuhTempo: "Lewat 6 hari", statusTempo: "lewat", nominal: 864000000 },
      { id: "inv-2", nomor: "INV/2611/027", proyekTermin: "PLTS atap, material on site", jatuhTempo: "3 hari lagi (pengingat H-7 terkirim)", statusTempo: "segera", nominal: 1415250000 },
      { id: "inv-3", nomor: "INV/2611/029", proyekTermin: "GITET 275 kV, DP 20%", jatuhTempo: "21 Des", statusTempo: "normal", nominal: 1258000000 },
      { id: "inv-4", nomor: "RET/2506/006", proyekTermin: "GIS Gandaria, retensi 5%", jatuhTempo: "Pemeliharaan selesai 12 Des", statusTempo: "retensi", nominal: 1842000000 },
    ],
    hutangVendor: [
      { id: "hv-1", vendor: "PT Omicron Indonesia", nomor: "INV/OMI/11/0412", proyek: "GI Sukarame", jatuhTempo: "3 Des", nominal: 48600000, dipilih: true },
      { id: "hv-2", vendor: "CV Sinar Crane", nomor: "SC-2026-118", proyek: "GI Sukarame", jatuhTempo: "4 Des", nominal: 27000000, dipilih: true },
      { id: "hv-3", vendor: "PT Kabel Nusantara", nomor: "KN/1123/77", proyek: "PLTS Cikupa", jatuhTempo: "6 Des", nominal: 247200000, dipilih: false },
      { id: "hv-4", vendor: "Hotel Bukit Randu", nomor: "HBR-8812", proyek: "GI Sukarame", jatuhTempo: "7 Des", nominal: 18400000, dipilih: false },
      { id: "hv-5", vendor: "PT Trakindo Rental", nomor: "TR-55102", proyek: "GITET Lampung", jatuhTempo: "14 Des", nominal: 61000000, dipilih: false },
      { id: "hv-6", vendor: "CV Mitra Teknik", nomor: "MT/XI/204", proyek: "GI Cengkareng", jatuhTempo: "Lewat 3 hari", lewat: true, nominal: 12800000, dipilih: false },
    ],
    alatUji: [
      { id: "au-1", kode: "MEP-AU-007", nama: "Omicron CPC 100", dipegang: "Andi Pratama", lokasi: "GI 150 kV Sukarame", kalibrasiTeks: "14 Mar 2027", kalibrasiStatus: "baik", kembali: "5 Des" },
      { id: "au-2", kode: "MEP-AU-003", nama: "Omicron CMC 356", dipegang: "Rizki Aditya", lokasi: "GITET 275 kV", kalibrasiTeks: "2 Feb 2027", kalibrasiStatus: "baik", kembali: "12 Des" },
      { id: "au-3", kode: "MEP-AU-011", nama: "Megger DLRO 200", dipegang: "Hendra", lokasi: "Gardu distribusi Serpong", kalibrasiTeks: "25 Des 2026, 24 hari lagi", kalibrasiStatus: "segera", kembali: "10 Des" },
      { id: "au-4", kode: "MEP-AU-005", nama: "Kocos ACTAS P260", dipegang: "Di gudang", lokasi: "Gudang Tangerang", kalibrasiTeks: "30 Apr 2027", kalibrasiStatus: "baik", kembali: "Tersedia" },
      { id: "au-5", kode: "MEP-AU-014", nama: "Kamera termal", dipegang: "Di gudang", lokasi: "Gudang Tangerang", kalibrasiTeks: "Lewat, tidak boleh dipinjam", kalibrasiStatus: "lewat", kembali: "Kirim kalibrasi" },
    ],
    suratJalan: [
      { id: "sj-1", nomor: "SJ-2026-118", tujuan: "GI Sukarame", isi: "Kabel kontrol 400 m, terminal", status: "Dikirim" },
      { id: "sj-2", nomor: "SJ-2026-117", tujuan: "PLTS Cikupa", isi: "Mounting 120 set", status: "Diterima" },
      { id: "sj-3", nomor: "SJ-2026-116", tujuan: "GITET Lampung", isi: "Alat uji, 6 koli", status: "Draf" },
    ],
    purchaseOrders: [
      { id: "po-1", nomor: "PO-2026-091", vendor: "PT Kabel Nusantara", proyek: "PLTS atap Cikupa", uraian: "Kabel NYY 600 m", nominal: 247200000, perluDirektur: true, status: "Menunggu direktur" },
      { id: "po-2", nomor: "PO-2026-092", vendor: "CV Sinar Crane", proyek: "GI 150 kV Sukarame", uraian: "Perpanjang sewa crane 3 hari", nominal: 27000000, perluDirektur: false, status: "Menunggu PM" },
      { id: "po-3", nomor: "PO-2026-088", vendor: "PT Schneider Indonesia", proyek: "GITET 275 kV Lampung", uraian: "Terminal block & kabel kontrol", nominal: 118500000, perluDirektur: false, status: "Disetujui" },
    ],
    subkon: [
      { id: "sk-1", nama: "CV Mitra Teknik", pekerjaan: "Pengecatan dan pagar", proyek: "GI 150 kV Sukarame", opnameTeks: "80%", kontrak: 84000000, nominalTermin: 25200000, status: "Menunggu opname" },
      { id: "sk-2", nama: "Mandor Pak Darto", pekerjaan: "Galian dan pondasi", proyek: "GI 150 kV Sukarame", opnameTeks: "100%", kontrak: 62000000, nominalTermin: 0, status: "Lunas" },
      { id: "sk-3", nama: "CV Sinar Crane", pekerjaan: "Sewa crane 25 ton", proyek: "GI 150 kV Sukarame", opnameTeks: "12 hari", kontrak: 108000000, nominalTermin: 27000000, status: "Berjalan" },
    ],
    pipeline: [
      { id: "pl-1", peluang: "GITET 275 kV Lampung", nilai: 6100000000, nilaiTeks: "Rp6,1 M", tahap: "Negosiasi", status: "Negosiasi", catatan: "Penawaran revisi 3, margin 13,9%. Keputusan klien minggu depan." },
      { id: "pl-2", peluang: "PLTS atap PT Garmen Cikarang", nilai: 5700000000, nilaiTeks: "Rp5,7 M", tahap: "Survei", status: "Berjalan", catatan: "Luas atap 2.340 m², estimasi 420–500 kWp." },
      { id: "pl-3", peluang: "Pemeliharaan GI Cengkareng 2027", nilai: 2400000000, nilaiTeks: "Rp2,4 M", tahap: "Penawaran", status: "Dikirim", catatan: "Kontrak rutin tahunan, pemeliharaan preventif trafo & relai." },
      { id: "pl-4", peluang: "PLTS hybrid Pertamina EP fase 2", nilai: 3200000000, nilaiTeks: "Rp3,2 M", tahap: "Prospek", status: "Baru", catatan: "Off-grid 200 kWp area sumur terpencil." },
      { id: "pl-5", peluang: "GIS 150 kV Gandaria", nilai: 4800000000, nilaiTeks: "Rp4,8 M", tahap: "Kalah", status: "Kalah", catatan: "Harga kompetitor 9% lebih rendah." },
    ],
    temuan: [
      { id: "tm-1", nomor: "NCR-014", kategori: "ncr", judul: "Terminasi kabel CT tidak sesuai gambar", bay: "Bay 3", penanggungJawab: "Dedi Saputra", batasWaktu: "4 Des 2026", akarMasalah: "Gambar wiring revisi 1 masih dipakai. Tindakan: tarik revisi lama dari HP tim.", status: "Terbuka" },
      { id: "tm-2", nomor: "NCR-013", kategori: "ncr", judul: "Torsi baut busbar di bawah spesifikasi", bay: "Bay 2", penanggungJawab: "Andi Saputra", batasWaktu: "5 Des 2026", akarMasalah: "Kunci torsi belum dikalibrasi ulang.", status: "Terbuka" },
      { id: "tm-3", nomor: "NCR-012", kategori: "ncr", judul: "Label panel tidak sesuai standar PLN", bay: "Bay 1", penanggungJawab: "Fikri Ramadhan", batasWaktu: "6 Des 2026", akarMasalah: "Format font kode kabel belum pakai SPLN.", status: "Terbuka" },
      { id: "tm-4", nomor: "NCR-011", kategori: "ncr", judul: "Grounding pagar belum terhubung", bay: "Umum", penanggungJawab: "Hendra Wijaya", batasWaktu: "30 Nov 2026", akarMasalah: "Selesai disambung & diuji < 1 Ω.", status: "Ditutup" },
      { id: "tm-5", nomor: "PL-018", kategori: "punch_list", judul: "Label kabel kontrol panel P3 belum lengkap", bay: "Bay 2", penanggungJawab: "Fikri", batasWaktu: "11 Des 2026", status: "Terbuka" },
      { id: "tm-6", nomor: "PL-017", kategori: "punch_list", judul: "Baut grounding trafo kurang kencang", bay: "Bay trafo 2", penanggungJawab: "Andi", batasWaktu: "11 Des 2026", akarMasalah: "Target torsi 40 Nm.", status: "Terbuka" },
      { id: "tm-7", nomor: "PL-016", kategori: "punch_list", judul: "Cat rangka PMT tergores", bay: "Bay 3", penanggungJawab: "Subkon cat", batasWaktu: "11 Des 2026", status: "Terbuka" },
      { id: "tm-8", nomor: "PL-015", kategori: "punch_list", judul: "Tutup kabel duct bay 1", bay: "Bay 1", penanggungJawab: "Andi", batasWaktu: "30 Nov 2026", status: "Ditutup" },
      { id: "tm-9", nomor: "RFI-009", kategori: "rfi", judul: "Konfirmasi kurva setting relai diferensial bay 3", bay: "Bay 3", penanggungJawab: "PLN UPT", batasWaktu: "2 Des 2026", status: "Terbuka" },
      { id: "tm-10", nomor: "SUB-012", kategori: "pengajuan", judul: "Persetujuan material kabel kontrol NYYHY 4x2.5", bay: "Umum", penanggungJawab: "Pengawas PLN", batasWaktu: "3 Des 2026", status: "Terbuka" },
    ],
    tiket: [
      { id: "tk-1", judul: "Relai trip tanpa gangguan", klien: "Bekaert", batasRespons: "Sisa 2 jam", teknisi: undefined, status: "Terbuka", catatan: "Kontrak: respons 4 jam, datang ke lokasi 24 jam. Joko paling dekat, 18 km." },
      { id: "tk-2", judul: "Inverter 3 mati", klien: "Indofood", batasRespons: "Sisa 20 jam", teknisi: undefined, status: "Terbuka", catatan: "Alarm fault kode E-104 muncul pukul 06.15." },
      { id: "tk-3", judul: "Alarm suhu trafo", klien: "Bekaert", batasRespons: "Selesai 26 Nov", teknisi: "Andi Saputra", status: "Selesai", catatan: "Sensor PT100 dibersihkan dan dikalibrasi ulang." },
    ],
    dokumen: [
      { id: "dk-1", nama: "Akta pendirian dan perubahan", kategori: "Legal perusahaan", nomor: "AHU-0031207", berlakuTeks: "Tidak ada batas", status: "aman" },
      { id: "dk-2", nama: "NIB berbasis risiko", kategori: "Legal perusahaan", nomor: "9120 1033 7xxx", berlakuTeks: "Tidak ada batas", status: "aman" },
      { id: "dk-3", nama: "SBU konstruksi EL004", kategori: "Sertifikat badan usaha", nomor: "SBU-EL004-2201", berlakuTeks: "24 Des 2026, 23 hari lagi", status: "peringatan" },
      { id: "dk-4", nama: "IUJPTL pengujian instalasi", kategori: "Sertifikat badan usaha", nomor: "IUJPTL 0418/2024", berlakuTeks: "14 Mar 2028", status: "aman" },
      { id: "dk-5", nama: "ISO 9001:2015", kategori: "Sertifikat badan usaha", nomor: "QMS-118204", berlakuTeks: "9 Jan 2027, 39 hari lagi", status: "peringatan" },
      { id: "dk-6", nama: "SMK3 tingkat awal", kategori: "K3", nomor: "SMK3-0921/2024", berlakuTeks: "30 Sep 2027", status: "aman" },
      { id: "dk-7", nama: "Kalibrasi Omicron CPC 100", kategori: "Alat uji", nomor: "KAL/2026/0312", berlakuTeks: "18 Nov 2026, lewat 13 hari", status: "lewat" },
      { id: "dk-8", nama: "SPT tahunan badan 2025", kategori: "Pajak", nomor: "BPE-2025-77412", berlakuTeks: "Tidak ada batas", status: "aman" },
      { id: "dk-9", nama: "Kontrak GI 150 kV Sukarame", kategori: "Kontrak", nomor: "0214.PJ/DAN.02", berlakuTeks: "20 Des 2026, 19 hari lagi", status: "peringatan" },
    ],
    keputusanDirektur: [
      { id: "kd-1", judul: "PO kabel NYY 600 m, Rp247,2 jt", deskripsi: "PLTS atap Cikupa. Di atas batas Rp200 jt yang bisa disetujui PM.", aksi: "Setujui", selesai: false },
      { id: "kd-2", judul: "Penawaran GITET Lampung, margin 13,9%", deskripsi: "Di bawah batas 15%. Alasan PM: klien baru, potensi kontrak pemeliharaan.", aksi: "Setujui", selesai: false },
      { id: "kd-3", judul: "Perpanjang sewa crane 3 hari", deskripsi: "Rp27 jt. Pengujian bay 3 mundur karena jadwal padam.", aksi: "Setujui", selesai: false },
    ],
    pelatihan: [
      { id: "tr-1", nama: "Perpanjangan AK3 listrik", peserta: "Bayu, Fikri, Rudi", jadwal: "14 Des", biaya: "Rp4,5 jt per orang", catatan: "Otomatis masuk jadwal (sertifikat habis < 30 hari).", status: "Dijadwalkan" },
      { id: "tr-2", nama: "Operasi CPC 100 lanjutan", peserta: "Joko", jadwal: "Jan 2027", biaya: "Rp6,2 jt", catatan: "Persiapan uji proteksi GITET 275 kV.", status: "Menunggu" },
      { id: "tr-3", nama: "Bekerja di ketinggian", peserta: "6 orang", jadwal: "Feb 2027", biaya: "Rp2,8 jt per orang", catatan: "Untuk tim instalasi PLTS atap.", status: "Menunggu" },
      { id: "tr-4", nama: "Pemadam kebakaran dasar", peserta: "Semua site", jadwal: "Selesai Okt", biaya: "Internal HSE", catatan: "Sertifikat terlampir di bukti audit SMK3.", status: "Selesai" },
    ],
    sistem: {
      verifikasi2fa: true,
      ringkasanWa18: true,
      cadanganHarian: true,
    },
    inspeksiK3Terakhir: {
      tanggal: "1 Desember 2026",
      lulus: 5,
      total: 6,
    },
    mutasiBank: [
      { id: "m-1", tanggal: "28 Nov", keterangan: "Transfer masuk PLN UIT", arah: "masuk", nominal: 1270000000, status: "Cocok", referensi: "INV/2611/029 · PLN UIT" },
      { id: "m-2", tanggal: "27 Nov", keterangan: "Transfer ke CV Mitra Teknik", arah: "keluar", nominal: 25200000, status: "Perlu dicek" },
      { id: "m-3", tanggal: "30 Nov", keterangan: "Biaya admin bank", arah: "keluar", nominal: 185000, status: "Cocok", referensi: "Biaya bank (6109)" },
      { id: "m-4", tanggal: "26 Nov", keterangan: "Setoran tunai", arah: "masuk", nominal: 3500000, status: "Perlu dicek" },
    ],
    lamaranHarian: [
      { id: "lam-1", posisi: "Helper GITET 275 kV Lampung", nama: "Bagus Pratama", noHp: "0813 7788 2104", domisili: "Bandar Lampung", pengalaman: "2 tahun proyek GI & penarikan kabel kontrol", punyaAk3: true, status: "Seleksi", tanggal: "1 Des" },
      { id: "lam-2", posisi: "Installer PLTS Atap Cikupa", nama: "Arif Budiman", noHp: "0852 9012 4411", domisili: "Tangerang", pengalaman: "3 tahun pemasangan struktur & modul surya", punyaAk3: true, status: "Baru", tanggal: "2 Des" },
    ],
    produksiPlts: [
      { bulan: "Jul", aktualKwh: 58400, targetKwh: 56000 },
      { bulan: "Agu", aktualKwh: 61200, targetKwh: 58000 },
      { bulan: "Sep", aktualKwh: 59800, targetKwh: 57500 },
      { bulan: "Okt", aktualKwh: 56100, targetKwh: 55000 },
      { bulan: "Nov", aktualKwh: 53900, targetKwh: 52000 },
      { bulan: "Des", aktualKwh: 55200, targetKwh: 53000 },
    ],
    sewaAlat: [
      { id: "sw-1", kodeAlat: "MEP-AU-005", namaAlat: "Kocos ACTAS P260", penyewa: "PT Energi Mandiri Nusantara", mulai: "25 Nov", selesai: "30 Nov", hari: 6, tarifHarian: 3500000, status: "Kembali" },
      { id: "sw-2", kodeAlat: "MEP-AU-003", namaAlat: "Omicron CMC 356", penyewa: "PT Siemens Energy Indonesia", mulai: "1 Des", selesai: "5 Des", hari: 5, tarifHarian: 5200000, status: "Aktif" },
    ],
  };
}

export function bacaState23(): StateFase23 {
  if (typeof window === "undefined") return awal23();
  try {
    const raw = localStorage.getItem(KUNCI_23);
    if (!raw) return awal23();
    return { ...awal23(), ...JSON.parse(raw) };
  } catch {
    return awal23();
  }
}

let timerSync23: ReturnType<typeof setTimeout> | null = null;

function jadwalkanPush23(data: StateFase23) {
  if (typeof window === "undefined" || !navigator.onLine) return;
  if (timerSync23) clearTimeout(timerSync23);
  timerSync23 = setTimeout(() => {
    fetch("/api/state/fase23", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data }),
      keepalive: true,
    }).catch(() => {});
  }, 250);
}

/** Tarik data relasional nyata Fase 2-4 langsung dari PostgreSQL Supabase (/api/db/bootstrap). */
export async function sinkronDariServer23(): Promise<StateFase23> {
  const lokal = bacaState23();
  if (typeof window === "undefined" || !navigator.onLine) return lokal;
  try {
    const res = await fetch("/api/db/bootstrap", { cache: "no-store" });
    if (res.ok) {
      const body = (await res.json()) as {
        ok?: boolean;
        fase23?: Partial<StateFase23>;
      };
      if (body.ok && body.fase23) {
        const f = body.fase23;
        const gabung: StateFase23 = {
          ...lokal,
          ...(f.templatesUji?.length ? { templatesUji: f.templatesUji } : {}),
          ...(f.rekamUji?.length ? { rekamUji: f.rekamUji } : {}),
          ...(f.invoices?.length ? { invoices: f.invoices } : {}),
          ...(f.hutangVendor?.length ? { hutangVendor: f.hutangVendor } : {}),
          ...(f.alatUji?.length ? { alatUji: f.alatUji } : {}),
          ...(f.suratJalan?.length ? { suratJalan: f.suratJalan } : {}),
          ...(f.purchaseOrders?.length ? { purchaseOrders: f.purchaseOrders } : {}),
          ...(f.subkon?.length ? { subkon: f.subkon } : {}),
          ...(f.pipeline?.length ? { pipeline: f.pipeline } : {}),
          ...(f.temuan?.length ? { temuan: f.temuan } : {}),
          ...(f.tiket?.length ? { tiket: f.tiket } : {}),
          ...(f.dokumen?.length ? { dokumen: f.dokumen } : {}),
          ...(f.mutasiBank?.length ? { mutasiBank: f.mutasiBank } : {}),
          ...(f.lamaranHarian?.length ? { lamaranHarian: f.lamaranHarian } : {}),
          ...(f.produksiPlts?.length ? { produksiPlts: f.produksiPlts } : {}),
          ...(f.sewaAlat?.length ? { sewaAlat: f.sewaAlat } : {}),
        };
        localStorage.setItem(KUNCI_23, JSON.stringify(gabung));
        window.dispatchEvent(new Event("magflow-sync-fase23"));
        return gabung;
      }
    }
  } catch {
    // Tetap pakai cache lokal saat offline
  }
  return lokal;
}

export function ubahState23(mutator: (s: StateFase23) => StateFase23): StateFase23 {
  const baru = mutator(bacaState23());
  if (typeof window !== "undefined") {
    localStorage.setItem(KUNCI_23, JSON.stringify(baru));
    window.dispatchEvent(new Event("magflow-sync-fase23"));
    jadwalkanPush23(baru);
  }
  return baru;
}
