"use client";

import { buatClientBrowser } from "@/lib/supabase/client";
import { isModeDemo } from "@/lib/akun/layanan";
import { simpanKeAntrean } from "@/lib/offline/sinkron";
import type { Peran } from "@/lib/peran";

/**
 * Layanan data terpadu Fase 1 (langkah 4, 5, 6):
 * K3 harian, laporan harian & pemeriksaan site lead, pengajuan & persetujuan geser,
 * notifikasi, serta web kantor (antrean hari ini, tim & sertifikat, karyawan,
 * payroll Excel, dan peran/hak akses).
 *
 * Otomatis menyinkronkan ke Supabase bila .env.local terhubung, dan menyimpan
 * state lokal yang saling terhubung antara layar HP dan Web Kantor pada mode uji.
 */

export interface PesertaSite {
  id: string;
  nama: string;
  namaPendek: string;
  jabatan: string;
  area: "Switchyard" | "Ruang kontrol" | "Pos K3";
  x: number; // persen di peta site
  y: number;
  sudahAbsen: boolean;
  jamMasuk?: string;
}

export interface CatatanLoto {
  id: string;
  nomorIzin: string;
  jenis: string;
  pemasangNama: string;
  pemasangId: string;
  terpasangSejak: string;
  pembumianTerpasang: boolean;
  status: "aktif" | "dicabut";
  dicabutPada?: string;
}

export interface LaporanHarianItem {
  id: string;
  employeeId: string;
  namaTeknisi: string;
  siteNama: string;
  tanggal: string;
  dikirimJam: string;
  progresPersen: number;
  progresKemarin: number;
  uraian: string;
  fotoSebelum?: string;
  fotoProgres?: string;
  fotoSesudah?: string;
  status: "dikirim" | "diterima" | "dikembalikan" | "belum_kirim";
  alasanPengembalian?: string;
  diperiksaOleh?: string;
}

export interface PengajuanItem {
  id: string;
  employeeId: string;
  namaPemohon: string;
  jenis: "izin" | "cuti" | "lembur" | "sppd";
  ringkasan: string;
  detail: string;
  alasan: string;
  jamLembur?: number;
  status: "menunggu" | "disetujui" | "ditolak";
  labelStatus: string;
  dibuatPada: string;
}

export interface KartuPersetujuan {
  id: string;
  objek: "attendance" | "requests" | "reimburse" | "devices";
  kategori: string;
  judul: string;
  alasan: string;
  catatanTambahan: string;
  site: string;
  wajahCocok?: string;
  gps?: string;
  status: "menunggu" | "disetujui" | "ditolak";
}

export interface NotifikasiItem {
  id: string;
  kategori: "persetujuan" | "k3" | "tugas" | "sistem";
  judul: string;
  isi: string;
  waktu: string;
  dibaca: boolean;
  tautan?: string;
}

export interface AntreanKantorItem {
  id: string;
  tag: string;
  jenis: "sos" | "luar_area" | "wajah" | "tbm" | "kasbon" | "pindah_hp";
  judul: string;
  deskripsi: string;
  aksiUtama: string;
  aksiKedua?: string;
  selesai: boolean;
  hasil?: string;
}

export interface TimSertifikatItem {
  id: string;
  nik: string;
  nama: string;
  jabatan: string;
  siteSekarang: string;
  statusKontrak: "Tetap" | "PKWT" | "Harian lepas";
  kontrakSampai: string;
  kontrakSegeraHabis?: boolean;
  bpjsTk: string;
  bpjsKes: string;
  npwp: string;
  rekening: string;
  gajiPokok: number;
  tunjanganJabatan: number;
  tunjanganLapangan: number;
  potonganBpjs: number;
  sertifikat: {
    nama: string;
    berlakuTeks: string;
    status: "baik" | "peringatan" | "habis";
  }[];
  ak3Habis: boolean;
  pesanBlokirAk3?: string;
}

export interface BarisPayroll {
  id: string;
  nama: string;
  jabatan: string;
  hariMasuk: number;
  lemburJam: number;
  diSite: number;
  sppd: number;
  potongKasbon: number;
  gajiPerkiraan: number;
}

export interface RiwayatAudit {
  id: string;
  judul: string;
  waktu: string;
}

export interface StateFase1 {
  pesertaSite: PesertaSite[];
  loto: CatatanLoto;
  laporanTim: LaporanHarianItem[];
  pengajuan: PengajuanItem[];
  persetujuan: KartuPersetujuan[];
  notifikasi: NotifikasiItem[];
  antreanKantor: AntreanKantorItem[];
  tim: TimSertifikatItem[];
  payroll: {
    bulanLabel: string;
    rentangLabel: string;
    dikunci: boolean;
    checklist: {
      lemburDisetujui: boolean;
      absenLuarDiputuskan: boolean;
      kasbonDiingatkan: boolean;
    };
    baris: BarisPayroll[];
  };
  matriksAkses: Record<string, Record<Exclude<Peran, "klien">, boolean>>;
  riwayatAudit: RiwayatAudit[];
  tbmHariIniTersimpan: boolean;
  fitToWorkHariIni?: {
    waktu: string;
    perluHse: boolean;
  };
}

export const DAFTAR_HAK_AKSES: { id: string; judul: string; deskripsi: string }[] = [
  { id: "lihat_margin", judul: "Lihat margin proyek", deskripsi: "Biaya, RAB, nilai kontrak" },
  { id: "setujui_lembur", judul: "Setujui lembur dan absen luar area", deskripsi: "Dari tim sendiri" },
  { id: "setujui_pr", judul: "Setujui PR dan PO", deskripsi: "Sampai Rp200 jt" },
  { id: "terbitkan_tagihan", judul: "Terbitkan tagihan", deskripsi: "Invoice dan faktur pajak" },
  { id: "lihat_gaji", judul: "Lihat gaji karyawan", deskripsi: "Komponen dan slip" },
  { id: "tutup_insiden", judul: "Tutup laporan insiden", deskripsi: "Setelah investigasi" },
  { id: "ubah_karyawan", judul: "Ubah data karyawan", deskripsi: "Termasuk BPJS dan rekening" },
  { id: "ubah_hak_akses", judul: "Ubah hak akses", deskripsi: "Halaman ini" },
];

export const PERAN_MATRIKS: { id: Exclude<Peran, "klien">; label: string }[] = [
  { id: "direktur", label: "Direktur" },
  { id: "pm", label: "PM" },
  { id: "site_lead", label: "Site lead" },
  { id: "hse", label: "HSE" },
  { id: "finance", label: "Finance" },
  { id: "hr", label: "HR" },
  { id: "teknisi", label: "Teknisi" },
];

const KUNCI_STORE = "magflow_fase1_store_v1";

function stateAwal(): StateFase1 {
  return {
    pesertaSite: [
      { id: "p1", nama: "Andi Saputra", namaPendek: "Andi P.", jabatan: "Teknisi T&C", area: "Switchyard", x: 30, y: 36, sudahAbsen: true, jamMasuk: "07.38" },
      { id: "p2", nama: "Dedi Saputra", namaPendek: "Dedi S.", jabatan: "Teknisi T&C", area: "Switchyard", x: 52, y: 28, sudahAbsen: true, jamMasuk: "07.40" },
      { id: "p3", nama: "Hendra Wijaya", namaPendek: "Hendra", jabatan: "Site lead", area: "Switchyard", x: 74, y: 42, sudahAbsen: true, jamMasuk: "07.21" },
      { id: "p4", nama: "Rizki Aditya", namaPendek: "Rizki A.", jabatan: "Teknisi", area: "Switchyard", x: 22, y: 70, sudahAbsen: true, jamMasuk: "07.35" },
      { id: "p5", nama: "Yusuf", namaPendek: "Yusuf", jabatan: "Teknisi", area: "Switchyard", x: 46, y: 66, sudahAbsen: true, jamMasuk: "07.33" },
      { id: "p6", nama: "Fikri Ramadhan", namaPendek: "Fikri", jabatan: "Helper", area: "Switchyard", x: 65, y: 74, sudahAbsen: true, jamMasuk: "07.44" },
      { id: "p7", nama: "Galih", namaPendek: "Galih", jabatan: "Teknisi", area: "Switchyard", x: 84, y: 70, sudahAbsen: true, jamMasuk: "07.39" },
      { id: "p8", nama: "Iwan", namaPendek: "Iwan", jabatan: "Teknisi", area: "Ruang kontrol", x: 26, y: 55, sudahAbsen: true, jamMasuk: "07.31" },
      { id: "p9", nama: "Kurnia", namaPendek: "Kurnia", jabatan: "Teknisi proteksi", area: "Ruang kontrol", x: 54, y: 55, sudahAbsen: true, jamMasuk: "07.36" },
      { id: "p10", nama: "Lutfi", namaPendek: "Lutfi", jabatan: "Teknisi SCADA", area: "Ruang kontrol", x: 80, y: 55, sudahAbsen: true, jamMasuk: "07.41" },
      { id: "p11", nama: "Wahyu", namaPendek: "Wahyu", jabatan: "HSE officer", area: "Pos K3", x: 35, y: 55, sudahAbsen: true, jamMasuk: "07.15" },
      { id: "p12", nama: "Siti Rahma", namaPendek: "Siti R.", jabatan: "HSE", area: "Pos K3", x: 70, y: 55, sudahAbsen: true, jamMasuk: "07.18" },
      { id: "p13", nama: "Joko Susilo", namaPendek: "Joko", jabatan: "Teknisi", area: "Switchyard", x: 15, y: 25, sudahAbsen: false },
      { id: "p14", nama: "Bayu Nugroho", namaPendek: "Bayu", jabatan: "Teknisi T&C", area: "Switchyard", x: 88, y: 24, sudahAbsen: false },
    ],
    loto: {
      id: "loto-1",
      nomorIzin: "PTW-0412",
      jenis: "Gembok LOTO PMT 150 kV",
      pemasangNama: "Andi Saputra",
      pemasangId: "00000000-0000-0000-0000-000000000005",
      terpasangSejak: "07.25 WIB",
      pembumianTerpasang: false,
      status: "aktif",
    },
    laporanTim: [
      {
        id: "lap-1",
        employeeId: "00000000-0000-0000-0000-000000000005",
        namaTeknisi: "Andi Saputra",
        siteNama: "GI 150 kV Sukarame",
        tanggal: "Selasa 1 Desember",
        dikirimJam: "16.12",
        progresPersen: 72,
        progresKemarin: 68,
        uraian: "Uji tahanan isolasi trafo 60 MVA selesai. Uji rasio belitan tap 1 sampai 9.",
        status: "dikirim",
      },
      {
        id: "lap-2",
        employeeId: "emp-dedi",
        namaTeknisi: "Dedi Saputra",
        siteNama: "GI 150 kV Sukarame",
        tanggal: "Selasa 1 Desember",
        dikirimJam: "16.20",
        progresPersen: 72,
        progresKemarin: 68,
        uraian: "Uji proteksi bay 2 tahap awal, pengecekan terminasi CT dan wiring panel.",
        status: "dikirim",
      },
      {
        id: "lap-3",
        employeeId: "emp-fikri",
        namaTeknisi: "Fikri Ramadhan",
        siteNama: "GI 150 kV Sukarame",
        tanggal: "Selasa 1 Desember",
        dikirimJam: "16.31",
        progresPersen: 70,
        progresKemarin: 66,
        uraian: "Penarikan kabel kontrol panel P3 dan perapian jalur duct bay 2.",
        status: "dikirim",
      },
      {
        id: "lap-4",
        employeeId: "emp-joko",
        namaTeknisi: "Joko Susilo",
        siteNama: "GI 150 kV Sukarame",
        tanggal: "Selasa 1 Desember",
        dikirimJam: "Diingatkan otomatis 17.00",
        progresPersen: 0,
        progresKemarin: 65,
        uraian: "",
        status: "belum_kirim",
      },
    ],
    pengajuan: [
      {
        id: "req-1",
        employeeId: "00000000-0000-0000-0000-000000000005",
        namaPemohon: "Andi Saputra",
        jenis: "lembur",
        ringkasan: "Lembur 30 Nov",
        detail: "3 jam 30 menit, uji rasio",
        alasan: "Menyelesaikan uji rasio belitan sebelum padam berakhir.",
        jamLembur: 3.5,
        status: "disetujui",
        labelStatus: "Disetujui",
        dibuatPada: "30 Nov",
      },
      {
        id: "req-2",
        employeeId: "00000000-0000-0000-0000-000000000005",
        namaPemohon: "Andi Saputra",
        jenis: "cuti",
        ringkasan: "Cuti 22 sampai 23 Des",
        detail: "Acara keluarga",
        alasan: "Acara keluarga di Bandung.",
        status: "menunggu",
        labelStatus: "Menunggu PM",
        dibuatPada: "1 Des",
      },
      {
        id: "req-3",
        employeeId: "00000000-0000-0000-0000-000000000005",
        namaPemohon: "Andi Saputra",
        jenis: "sppd",
        ringkasan: "SPPD GITET Lampung",
        detail: "7 sampai 11 Des, Rp1.850.000",
        alasan: "Mobilisasi uji proteksi GITET 275 kV Lampung.",
        status: "menunggu",
        labelStatus: "Menunggu HR",
        dibuatPada: "29 Nov",
      },
      {
        id: "req-4",
        employeeId: "00000000-0000-0000-0000-000000000005",
        namaPemohon: "Andi Saputra",
        jenis: "izin",
        ringkasan: "Izin sakit 12 Nov",
        detail: "Surat dokter terlampir",
        alasan: "Demam, surat dokter terlampir.",
        status: "disetujui",
        labelStatus: "Disetujui",
        dibuatPada: "12 Nov",
      },
    ],
    persetujuan: [
      {
        id: "apr-1",
        objek: "attendance",
        kategori: "Absen luar area",
        judul: "Dedi Saputra absen 312 m di luar area",
        alasan: "Alasan: survei lahan tambahan di sisi timur gardu.",
        catatanTambahan: "Pertama kali bulan ini. Rekan satu tim, Fikri, absen dari titik yang sama.",
        site: "GI 150 kV Sukarame",
        wajahCocok: "93%",
        gps: "Asli, akurasi 9 m",
        status: "menunggu",
      },
      {
        id: "apr-2",
        objek: "requests",
        kategori: "Lembur",
        judul: "Andi Saputra lembur 3 jam 30 menit",
        alasan: "Uji rasio belitan belum selesai, padam hanya sampai besok pagi.",
        catatanTambahan: "Jam dihitung otomatis dari absen pulang server.",
        site: "GI 150 kV Sukarame",
        wajahCocok: "96%",
        gps: "Asli, 42 m dari pusat",
        status: "menunggu",
      },
      {
        id: "apr-3",
        objek: "reimburse",
        kategori: "Reimburse BBM",
        judul: "Reimburse BBM Andi Pratama Rp350.000",
        alasan: "BBM kendaraan operasional angkut alat uji dari gudang ke GI Sukarame.",
        catatanTambahan: "Nominal dan tanggal cocok dengan struk. Site lead sudah setuju.",
        site: "GI 150 kV Sukarame",
        status: "menunggu",
      },
      {
        id: "apr-4",
        objek: "devices",
        kategori: "Pindah HP",
        judul: "Fikri Ramadhan minta pindah ke Samsung A55",
        alasan: "HP lama layar pecah saat turun dari panel.",
        catatanTambahan: "Jika disetujui, sesi di HP lama keluar otomatis.",
        site: "GI 150 kV Sukarame",
        status: "menunggu",
      },
    ],
    notifikasi: [
      {
        id: "n-1",
        kategori: "k3",
        judul: "Pembumian sementara belum dicentang",
        isi: "Toolbox meeting GI 150 kV Sukarame. Kerja belum boleh dimulai.",
        waktu: "07.36",
        dibaca: false,
        tautan: "/k3/tbm",
      },
      {
        id: "n-2",
        kategori: "persetujuan",
        judul: "Reimburse BBM disetujui site lead",
        isi: "Rp350.000, sekarang menunggu PM.",
        waktu: "08.06",
        dibaca: false,
        tautan: "/pengajuan",
      },
      {
        id: "n-3",
        kategori: "tugas",
        judul: "Laporan harian belum diisi",
        isi: "Batas 16.30 (pengingat WhatsApp 17.00). Butuh foto sebelum, progres, sesudah.",
        waktu: "08.00",
        dibaca: false,
        tautan: "/laporan",
      },
      {
        id: "n-4",
        kategori: "tugas",
        judul: "Omicron CPC 100 harus kembali 5 Des",
        isi: "Atas namamu sejak 30 Nov.",
        waktu: "Kemarin",
        dibaca: true,
      },
      {
        id: "n-5",
        kategori: "persetujuan",
        judul: "Lembur 30 Nov disetujui PM",
        isi: "3 jam 30 menit, masuk rekap payroll November.",
        waktu: "Kemarin",
        dibaca: true,
        tautan: "/pengajuan",
      },
      {
        id: "n-6",
        kategori: "sistem",
        judul: "2 absen offline sudah terkirim",
        isi: "Tersimpan saat tidak ada sinyal di bay 2.",
        waktu: "Kemarin",
        dibaca: true,
      },
    ],
    antreanKantor: [
      {
        id: "ak-1",
        tag: "SOS",
        jenis: "sos",
        judul: "Rudi Hartono menekan SOS",
        deskripsi: "PLTS atap, dekat inverter B, 07.51. HSE officer sudah membaca.",
        aksiUtama: "Tandai aman",
        aksiKedua: "Telepon Rudi",
        selesai: false,
      },
      {
        id: "ak-2",
        tag: "Luar area",
        jenis: "luar_area",
        judul: "Dedi Saputra absen 312 m di luar area",
        deskripsi: "GI 150 kV Sukarame. Alasan: survei lahan tambahan. Wajah cocok 93%, GPS asli.",
        aksiUtama: "Setujui",
        aksiKedua: "Tolak",
        selesai: false,
      },
      {
        id: "ak-3",
        tag: "Wajah 71%",
        jenis: "wajah",
        judul: "Wajah Fajar Ramadhan di bawah ambang 85%",
        deskripsi: "Panel room. Absen ditahan sampai diperiksa.",
        aksiUtama: "Sahkan",
        aksiKedua: "Tandai curang",
        selesai: false,
      },
      {
        id: "ak-4",
        tag: "TBM",
        jenis: "tbm",
        judul: "Foto toolbox meeting GITET 275 kV belum masuk",
        deskripsi: "11 orang sudah absen. Site lead: Bambang.",
        aksiUtama: "Ingatkan lewat WhatsApp",
        selesai: false,
      },
      {
        id: "ak-5",
        tag: "Kasbon",
        jenis: "kasbon",
        judul: "Reimburse BBM Andi Pratama Rp350.000",
        deskripsi: "Nominal dan tanggal cocok dengan struk. Site lead sudah setuju.",
        aksiUtama: "Setujui",
        aksiKedua: "Tolak",
        selesai: false,
      },
    ],
    tim: [
      {
        id: "t-1",
        nik: "MEP-0142",
        nama: "Andi Saputra",
        jabatan: "Teknisi T&C",
        siteSekarang: "GI 150 kV Sukarame",
        statusKontrak: "PKWT",
        kontrakSampai: "31 Jan 2027",
        bpjsTk: "1802 xxxx 0142",
        bpjsKes: "0001 xxxx 0142",
        npwp: "09.xxx.xxx.x-442.000",
        rekening: "BCA, akhiran 4471",
        gajiPokok: 5800000,
        tunjanganJabatan: 0,
        tunjanganLapangan: 3500000,
        potonganBpjs: 232000,
        sertifikat: [
          { nama: "AK3 listrik, Mei 2028", berlakuTeks: "Mei 2028", status: "baik" },
          { nama: "SKK teknisi, Agu 2027", berlakuTeks: "Agu 2027", status: "baik" },
        ],
        ak3Habis: false,
      },
      {
        id: "t-2",
        nik: "MEP-0124",
        nama: "Rudi Hartono",
        jabatan: "Teknisi",
        siteSekarang: "PLTS atap",
        statusKontrak: "PKWT",
        kontrakSampai: "30 Apr 2027",
        bpjsTk: "1802 xxxx 0124",
        bpjsKes: "0001 xxxx 0124",
        npwp: "09.xxx.xxx.x-124.000",
        rekening: "Mandiri, akhiran 8812",
        gajiPokok: 5400000,
        tunjanganJabatan: 0,
        tunjanganLapangan: 3200000,
        potonganBpjs: 216000,
        sertifikat: [
          { nama: "AK3 listrik, habis 28 Nov", berlakuTeks: "28 Nov", status: "habis" },
          { nama: "Kerja di ketinggian, Jan 2027", berlakuTeks: "Jan 2027", status: "baik" },
        ],
        ak3Habis: true,
        pesanBlokirAk3:
          "Rudi Hartono belum bisa ditugaskan ke site mana pun: AK3 listrik habis 28 November. Mulai perpanjangan dulu.",
      },
      {
        id: "t-3",
        nik: "MEP-0118",
        nama: "Bayu Nugroho",
        jabatan: "Teknisi T&C",
        siteSekarang: "GITET 275 kV",
        statusKontrak: "PKWT",
        kontrakSampai: "15 Des 2026",
        kontrakSegeraHabis: true,
        bpjsTk: "1802 xxxx 0118",
        bpjsKes: "0001 xxxx 0118",
        npwp: "09.xxx.xxx.x-118.000",
        rekening: "BCA, akhiran 2019",
        gajiPokok: 5600000,
        tunjanganJabatan: 0,
        tunjanganLapangan: 3300000,
        potonganBpjs: 224000,
        sertifikat: [
          { nama: "AK3 listrik, 24 hari lagi", berlakuTeks: "24 hari lagi", status: "peringatan" },
          { nama: "SKK teknisi, Mar 2028", berlakuTeks: "Mar 2028", status: "baik" },
        ],
        ak3Habis: false,
      },
      {
        id: "t-4",
        nik: "MEP-0064",
        nama: "Hendra Wijaya",
        jabatan: "Site lead",
        siteSekarang: "GI 150 kV Sukarame",
        statusKontrak: "Tetap",
        kontrakSampai: "Tidak terbatas",
        bpjsTk: "1802 xxxx 0064",
        bpjsKes: "0001 xxxx 0064",
        npwp: "09.xxx.xxx.x-064.000",
        rekening: "BCA, akhiran 6640",
        gajiPokok: 8200000,
        tunjanganJabatan: 1500000,
        tunjanganLapangan: 4200000,
        potonganBpjs: 388000,
        sertifikat: [
          { nama: "AK3 listrik, Feb 2027", berlakuTeks: "Feb 2027", status: "baik" },
          { nama: "SKK ahli muda, Okt 2028", berlakuTeks: "Okt 2028", status: "baik" },
        ],
        ak3Habis: false,
      },
      {
        id: "t-5",
        nik: "MEP-0131",
        nama: "Dedi Saputra",
        jabatan: "Teknisi T&C",
        siteSekarang: "GI 150 kV Sukarame",
        statusKontrak: "PKWT",
        kontrakSampai: "30 Jun 2027",
        bpjsTk: "1802 xxxx 0131",
        bpjsKes: "0001 xxxx 0131",
        npwp: "09.xxx.xxx.x-131.000",
        rekening: "BNI, akhiran 3190",
        gajiPokok: 5500000,
        tunjanganJabatan: 0,
        tunjanganLapangan: 3300000,
        potonganBpjs: 220000,
        sertifikat: [
          { nama: "AK3 listrik, 41 hari lagi", berlakuTeks: "41 hari lagi", status: "peringatan" },
        ],
        ak3Habis: false,
      },
      {
        id: "t-6",
        nik: "MEP-0157",
        nama: "Fikri Ramadhan",
        jabatan: "Helper",
        siteSekarang: "GI 150 kV Sukarame",
        statusKontrak: "Harian lepas",
        kontrakSampai: "20 Des 2026",
        kontrakSegeraHabis: true,
        bpjsTk: "1802 xxxx 0157",
        bpjsKes: "0001 xxxx 0157",
        npwp: "09.xxx.xxx.x-157.000",
        rekening: "BRI, akhiran 7751",
        gajiPokok: 3900000,
        tunjanganJabatan: 0,
        tunjanganLapangan: 2100000,
        potonganBpjs: 156000,
        sertifikat: [{ nama: "AK3 umum, Sep 2027", berlakuTeks: "Sep 2027", status: "baik" }],
        ak3Habis: false,
      },
      {
        id: "t-7",
        nik: "MEP-0109",
        nama: "Siti Rahma",
        jabatan: "HSE officer",
        siteSekarang: "PLTS atap",
        statusKontrak: "PKWT",
        kontrakSampai: "28 Feb 2027",
        bpjsTk: "1802 xxxx 0109",
        bpjsKes: "0001 xxxx 0109",
        npwp: "09.xxx.xxx.x-109.000",
        rekening: "BCA, akhiran 9104",
        gajiPokok: 6400000,
        tunjanganJabatan: 750000,
        tunjanganLapangan: 3000000,
        potonganBpjs: 286000,
        sertifikat: [{ nama: "Ahli K3 umum, Jul 2027", berlakuTeks: "Jul 2027", status: "baik" }],
        ak3Habis: false,
      },
      {
        id: "t-8",
        nik: "MEP-0021",
        nama: "Agus Prasetyo",
        jabatan: "Project manager",
        siteSekarang: "GI 150 kV Sukarame",
        statusKontrak: "Tetap",
        kontrakSampai: "Tidak terbatas",
        bpjsTk: "1802 xxxx 0021",
        bpjsKes: "0001 xxxx 0021",
        npwp: "09.xxx.xxx.x-021.000",
        rekening: "BCA, akhiran 0021",
        gajiPokok: 12500000,
        tunjanganJabatan: 3000000,
        tunjanganLapangan: 2500000,
        potonganBpjs: 540000,
        sertifikat: [{ nama: "SKK ahli madya, Nov 2028", berlakuTeks: "Nov 2028", status: "baik" }],
        ak3Habis: false,
      },
      {
        id: "t-9",
        nik: "MEP-0033",
        nama: "Rina Anggraini",
        jabatan: "HR dan GA",
        siteSekarang: "Kantor Tangerang",
        statusKontrak: "Tetap",
        kontrakSampai: "Tidak terbatas",
        bpjsTk: "1802 xxxx 0033",
        bpjsKes: "0001 xxxx 0033",
        npwp: "09.xxx.xxx.x-033.000",
        rekening: "BCA, akhiran 3309",
        gajiPokok: 8500000,
        tunjanganJabatan: 1200000,
        tunjanganLapangan: 0,
        potonganBpjs: 388000,
        sertifikat: [],
        ak3Habis: false,
      },
    ],
    payroll: {
      bulanLabel: "November 2026",
      rentangLabel: "1 sampai 30 November, 52 karyawan lapangan. Jam memakai jam server.",
      dikunci: false,
      checklist: {
        lemburDisetujui: false,
        absenLuarDiputuskan: false,
        kasbonDiingatkan: false,
      },
      baris: [
        { id: "p-1", nama: "Andi Pratama", jabatan: "Teknisi", hariMasuk: 24, lemburJam: 18, diSite: 22, sppd: 6, potongKasbon: 0, gajiPerkiraan: 9840000 },
        { id: "p-2", nama: "Dedi Saputra", jabatan: "Teknisi", hariMasuk: 23, lemburJam: 12, diSite: 21, sppd: 6, potongKasbon: 150000, gajiPerkiraan: 8920000 },
        { id: "p-3", nama: "Hendra", jabatan: "Site lead", hariMasuk: 25, lemburJam: 26, diSite: 25, sppd: 8, potongKasbon: 0, gajiPerkiraan: 14750000 },
        { id: "p-4", nama: "Rudi Hartono", jabatan: "Teknisi", hariMasuk: 22, lemburJam: 8, diSite: 20, sppd: 0, potongKasbon: 425000, gajiPerkiraan: 7815000 },
        { id: "p-5", nama: "Siti Nurhaliza", jabatan: "HSE officer", hariMasuk: 21, lemburJam: 4, diSite: 15, sppd: 2, potongKasbon: 0, gajiPerkiraan: 9680000 },
      ],
    },
    matriksAkses: {
      lihat_margin: { direktur: true, pm: true, site_lead: false, hse: false, finance: true, hr: false, teknisi: false },
      setujui_lembur: { direktur: true, pm: true, site_lead: true, hse: false, finance: false, hr: true, teknisi: false },
      setujui_pr: { direktur: true, pm: true, site_lead: false, hse: false, finance: true, hr: false, teknisi: false },
      terbitkan_tagihan: { direktur: true, pm: false, site_lead: false, hse: false, finance: true, hr: false, teknisi: false },
      lihat_gaji: { direktur: true, pm: false, site_lead: false, hse: false, finance: true, hr: true, teknisi: false },
      tutup_insiden: { direktur: true, pm: false, site_lead: false, hse: true, finance: false, hr: false, teknisi: false },
      ubah_karyawan: { direktur: true, pm: false, site_lead: false, hse: false, finance: false, hr: true, teknisi: false },
      ubah_hak_akses: { direktur: true, pm: false, site_lead: false, hse: false, finance: false, hr: true, teknisi: false },
    },
    riwayatAudit: [
      { id: "au-1", judul: "Rina mengubah: HSE boleh menutup laporan insiden", waktu: "Kemarin 15.20" },
      { id: "au-2", judul: "Agus ditambahkan sebagai PM PLTS atap Cikupa", waktu: "28 Nov, oleh Rina" },
      { id: "au-3", judul: "Masuk dari perangkat baru: laptop Rudi", waktu: "27 Nov, Jakarta" },
      { id: "au-4", judul: "Rina mencabut akses Finance dari Yoga", waktu: "20 Nov, karyawan keluar" },
      { id: "au-5", judul: "Batas persetujuan PM diubah dari Rp150 jt ke Rp200 jt", waktu: "2 Nov, oleh Rudi" },
    ],
    tbmHariIniTersimpan: false,
  };
}

export function bacaStateFase1(): StateFase1 {
  if (typeof window === "undefined") return stateAwal();
  try {
    const raw = localStorage.getItem(KUNCI_STORE);
    if (!raw) return stateAwal();
    return { ...stateAwal(), ...JSON.parse(raw) };
  } catch {
    return stateAwal();
  }
}

let timerSync1: ReturnType<typeof setTimeout> | null = null;

function jadwalkanPushFase1(data: StateFase1) {
  if (typeof window === "undefined" || isModeDemo() || !navigator.onLine) return;
  if (timerSync1) clearTimeout(timerSync1);
  timerSync1 = setTimeout(() => {
    fetch("/api/state/fase1", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data }),
      keepalive: true,
    }).catch(() => {});
  }, 250);
}

/** Tarik data relasional nyata Fase 1 langsung dari PostgreSQL Supabase (/api/db/bootstrap). */
export async function sinkronDariServerFase1(): Promise<StateFase1> {
  const lokal = bacaStateFase1();
  if (typeof window === "undefined" || isModeDemo() || !navigator.onLine) return lokal;
  try {
    const res = await fetch("/api/db/bootstrap", { cache: "no-store" });
    if (res.ok) {
      const body = (await res.json()) as {
        ok?: boolean;
        fase1?: {
          tim?: TimSertifikatItem[];
          laporanTim?: LaporanHarianItem[];
          pengajuan?: PengajuanItem[];
          lotoAktif?: CatatanLoto[];
          kartuPersetujuan?: KartuPersetujuan[];
          riwayatAudit?: { id: string; judul: string; waktu: string }[];
          notifikasi?: NotifikasiItem[];
          payrollDikunci?: boolean;
        };
      };
      if (body.ok && body.fase1) {
        const f1 = body.fase1;
        const gabung: StateFase1 = {
          ...lokal,
          ...(f1.tim?.length ? { tim: f1.tim } : {}),
          ...(f1.laporanTim?.length ? { laporanTim: f1.laporanTim } : {}),
          ...(f1.pengajuan?.length ? { pengajuan: f1.pengajuan } : {}),
          ...(f1.lotoAktif?.length ? { lotoAktif: f1.lotoAktif } : {}),
          ...(f1.kartuPersetujuan?.length ? { kartuPersetujuan: f1.kartuPersetujuan } : {}),
          ...(f1.riwayatAudit?.length ? { riwayatAudit: f1.riwayatAudit } : {}),
          ...(f1.notifikasi?.length ? { notifikasi: f1.notifikasi } : {}),
          payroll: {
            ...lokal.payroll,
            dikunci: f1.payrollDikunci ?? lokal.payroll.dikunci,
          },
        };
        localStorage.setItem(KUNCI_STORE, JSON.stringify(gabung));
        window.dispatchEvent(new Event("magflow-sync-fase1"));
        return gabung;
      }
    }
  } catch {
    // Tetap pakai cache lokal saat offline
  }
  return lokal;
}

export function ubahStateFase1(mutator: (s: StateFase1) => StateFase1): StateFase1 {
  const baru = mutator(bacaStateFase1());
  if (typeof window !== "undefined") {
    localStorage.setItem(KUNCI_STORE, JSON.stringify(baru));
    window.dispatchEvent(new Event("magflow-sync-fase1"));
    jadwalkanPushFase1(baru);
  }
  return baru;
}

/** Kirim Fit to work (M-JSA). Jawaban tidak sesuai mengirim notifikasi ke HSE tanpa memblokir. */
export async function kirimFitToWork(jawaban: {
  tidurCukup: boolean;
  tidakSakit: boolean;
  tidakObatKantuk: boolean;
  siapKetinggian: boolean;
}): Promise<{ perluHse: boolean }> {
  const perluHse = !(
    jawaban.tidurCukup &&
    jawaban.tidakSakit &&
    jawaban.tidakObatKantuk &&
    jawaban.siapKetinggian
  );

  ubahStateFase1((s) => ({
    ...s,
    fitToWorkHariIni: { waktu: new Date().toISOString(), perluHse },
    notifikasi: perluHse
      ? [
          {
            id: `n-${Date.now()}`,
            kategori: "k3",
            judul: "Fit to work perlu perhatian HSE",
            isi: "HSE officer (Wahyu) menerima notifikasi dan akan menghubungimu sebelum TBM.",
            waktu: "Baru saja",
            dibaca: false,
            tautan: "/k3/jsa",
          },
          ...s.notifikasi,
        ]
      : s.notifikasi,
  }));

  if (!isModeDemo() && navigator.onLine) {
    const supabase = buatClientBrowser();
    const { data: emp } = await supabase.from("employees").select("id").single();
    if (emp) {
      await supabase.from("fit_to_work_checks").upsert(
        {
          employee_id: emp.id,
          site_id: "00000000-0000-0000-0000-000000000201",
          tidur_cukup: jawaban.tidurCukup,
          tidak_sakit: jawaban.tidakSakit,
          tidak_obat_kantuk: jawaban.tidakObatKantuk,
          siap_ketinggian: jawaban.siapKetinggian,
        },
        { onConflict: "employee_id,site_id,tanggal" },
      );
    }
  }
  return { perluHse };
}

/** Simpan SOS (antrekan offline jika tanpa sinyal) & tampilkan langsung di Web Kantor. */
export async function kirimSos(input: {
  jenis: string;
  lat: number | null;
  lng: number | null;
}): Promise<string> {
  const id = crypto.randomUUID();
  const jam = new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(new Date());

  ubahStateFase1((s) => ({
    ...s,
    antreanKantor: [
      {
        id,
        tag: "SOS",
        jenis: "sos",
        judul: `Andi Saputra menekan SOS (${input.jenis})`,
        deskripsi: `GI 150 kV Sukarame, ${jam} WIB. Lokasi terkirim ke HSE, site lead, dan PM.`,
        aksiUtama: "Tandai aman",
        aksiKedua: "Telepon Andi",
        selesai: false,
      },
      ...s.antreanKantor,
    ],
    riwayatAudit: [
      { id: `au-${Date.now()}`, judul: `SOS dikirim oleh Andi Saputra (${input.jenis})`, waktu: `Hari ini ${jam}` },
      ...s.riwayatAudit,
    ],
  }));

  if (!isModeDemo()) {
    const payload = {
      id,
      jenis: input.jenis,
      lat: input.lat,
      lng: input.lng,
      status: "terkirim",
    };
    if (!navigator.onLine) {
      await simpanKeAntrean("sos_events", payload, { cobaKirim: false });
    } else {
      const supabase = buatClientBrowser();
      const { data: emp } = await supabase.from("employees").select("id").single();
      if (emp) await supabase.from("sos_events").insert({ ...payload, employee_id: emp.id });
    }
  }
  return id;
}

export async function batalkanSos(id: string): Promise<void> {
  ubahStateFase1((s) => ({
    ...s,
    antreanKantor: s.antreanKantor.filter((a) => a.id !== id),
    riwayatAudit: [
      { id: `au-${Date.now()}`, judul: "SOS dibatalkan oleh pengirim dalam 5 detik", waktu: "Baru saja" },
      ...s.riwayatAudit,
    ],
  }));
  if (!isModeDemo() && navigator.onLine) {
    const supabase = buatClientBrowser();
    await supabase.from("sos_events").update({ status: "dibatalkan" }).eq("id", id);
  }
}

/** Kirim laporan insiden (otomatis simpan sebagai draf di IndexedDB bila offline). */
export async function kirimInsiden(input: {
  jenis: string;
  kronologi: string;
  cedera: boolean;
  tindakan: string;
  jumlahFoto: number;
}): Promise<{ offline: boolean }> {
  const offline = typeof navigator !== "undefined" && !navigator.onLine;
  const id = crypto.randomUUID();

  ubahStateFase1((s) => ({
    ...s,
    notifikasi: [
      {
        id: `n-${Date.now()}`,
        kategori: "k3",
        judul: offline ? `Draf insiden tersimpan (${input.jenis})` : `Laporan ${input.jenis.toLowerCase()} terkirim ke HSE`,
        isi: input.kronologi.slice(0, 90),
        waktu: "Baru saja",
        dibaca: false,
        tautan: "/k3/insiden",
      },
      ...s.notifikasi,
    ],
    riwayatAudit: [
      { id: `au-${Date.now()}`, judul: `Laporan insiden: ${input.jenis} (${input.cedera ? "ada cedera" : "tanpa cedera"})`, waktu: "Baru saja" },
      ...s.riwayatAudit,
    ],
  }));

  if (offline) {
    await simpanKeAntrean(
      "incidents",
      {
        id,
        site_id: "00000000-0000-0000-0000-000000000201",
        jenis: input.jenis,
        cedera: input.cedera,
        kronologi: input.kronologi,
        tindakan_diambil: input.tindakan,
        status: "draf",
      },
      { cobaKirim: false },
    );
  } else if (!isModeDemo()) {
    const supabase = buatClientBrowser();
    const { data: emp } = await supabase.from("employees").select("id").single();
    if (emp) {
      await supabase.from("incidents").insert({
        id,
        site_id: "00000000-0000-0000-0000-000000000201",
        jenis: input.jenis,
        cedera: input.cedera,
        kronologi: input.kronologi,
        tindakan_diambil: input.tindakan,
        pelapor_id: emp.id,
        status: "dilaporkan",
      });
    }
  }
  return { offline };
}

/** Kirim laporan harian teknisi -> langsung muncul di M-Periksa site lead. */
export async function kirimLaporanHarian(input: {
  progresPersen: number;
  uraian: string;
  fotoSebelum?: string;
  fotoProgres?: string;
  fotoSesudah?: string;
}): Promise<{ offline: boolean }> {
  const offline = typeof navigator !== "undefined" && !navigator.onLine;
  const jam = new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(new Date());

  ubahStateFase1((s) => ({
    ...s,
    laporanTim: s.laporanTim.map((l) =>
      l.id === "lap-1"
        ? {
            ...l,
            progresPersen: input.progresPersen,
            uraian: input.uraian,
            fotoSebelum: input.fotoSebelum ?? l.fotoSebelum,
            fotoProgres: input.fotoProgres ?? l.fotoProgres,
            fotoSesudah: input.fotoSesudah ?? l.fotoSesudah,
            dikirimJam: jam,
            status: "dikirim",
            alasanPengembalian: undefined,
          }
        : l,
    ),
  }));

  if (offline) {
    await simpanKeAntrean(
      "daily_reports",
      {
        site_id: "00000000-0000-0000-0000-000000000201",
        progres_persen: input.progresPersen,
        uraian: input.uraian,
        status: "dikirim",
      },
      { cobaKirim: false },
    );
  } else if (!isModeDemo()) {
    await fetch("/api/db/mutasi", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        aksi: "laporan_kirim",
        payload: { progresPersen: input.progresPersen, uraian: input.uraian },
      }),
    }).catch(() => {});
  }
  return { offline };
}
