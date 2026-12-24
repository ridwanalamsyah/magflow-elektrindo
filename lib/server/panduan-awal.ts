import { geserHari } from "@/lib/hak-kerja";
import { punyaGlobal } from "@/lib/server/kantor";
import type { Konteks } from "@/lib/server/konteks";
import { hariIniWib } from "@/lib/server/buku";

/** Isian yang dibutuhkan panel supaya hitungannya benar. Selesai atau belum dibaca dari data, tidak dicentang tangan. */
export interface LangkahAwal {
  id: string;
  kelompok: "Perusahaan" | "Karyawan" | "Gaji" | "Pembukuan" | "Proyek" | "Keamanan";
  judul: string;
  /** Mengapa perlu, atau berapa yang masih kurang. */
  ket: string;
  selesai: boolean;
  tombol: string;
  href: string;
}

type R = Record<string, unknown>;
const isi = (v: unknown) => v !== null && v !== undefined && String(v).trim() !== "";

export const bolehPanduan = (ctx: Konteks) => punyaGlobal(ctx, ["hr", "finance", "direktur"]);

export async function muatPanduanAwal(ctx: Konteks): Promise<LangkahAwal[]> {
  const hr = punyaGlobal(ctx, ["hr", "direktur"]);
  const fin = punyaGlobal(ctx, ["finance", "direktur"]);
  const dir = punyaGlobal(ctx, ["direktur"]);
  if (!hr && !fin) return [];
  const db = ctx.admin;
  const kosong = Promise.resolve({ data: [] as R[] });
  const tahun = hariIniWib().slice(0, 4);
  const [profil, emp, gaji, peserta, saldo, bank, kontrak, proyek, rab, tugas, totp, peran, payroll, awal] = await Promise.all([
    db.from("profil_perusahaan").select("*").maybeSingle(),
    hr ? db.from("employees").select("id, nama, status_kontrak, mulai_kerja, kontrak_mulai, kontrak_sampai, rekening, bpjs_tk, bpjs_kes").eq("jenis", "internal").eq("aktif", true).neq("status_kontrak", "eksternal").order("nama") : kosong,
    hr ? db.from("salary_components").select("employee_id, skema, gaji_pokok, upah_harian, status_ptkp, npwp") : kosong,
    hr ? db.from("bpjs_peserta").select("employee_id") : kosong,
    fin ? db.from("jurnal_manual").select("id").eq("jenis", "saldo_awal").limit(1) : kosong,
    fin ? db.from("bank_transactions").select("id").gte("tanggal", geserHari(hariIniWib(), -45)).limit(1) : kosong,
    fin ? db.from("kontrak_klien").select("id").limit(1) : kosong,
    dir ? db.from("projects").select("id, kode").eq("status", "berjalan").order("kode") : kosong,
    dir ? db.from("project_budget").select("project_id") : kosong,
    dir ? db.from("project_tasks").select("project_id") : kosong,
    db.from("employee_totp").select("aktif").eq("employee_id", ctx.pegawai.id).maybeSingle(),
    dir ? db.from("user_roles").select("employee_id, employees(aktif)").eq("role", "direktur") : kosong,
    hr ? db.from("payroll_periods").select("bulan").gte("bulan", `${tahun}-01-01`).lte("bulan", `${tahun}-12-31`).order("bulan").limit(1) : kosong,
    hr ? db.from("gaji_awal").select("employee_id").eq("tahun", Number(tahun)) : kosong,
  ]);
  const p = (profil.data ?? {}) as R;
  const orang = (emp.data ?? []) as R[];
  const komponen = new Map(((gaji.data ?? []) as R[]).map((g) => [g.employee_id, g]));
  const h: LangkahAwal[] = [];
  /** Satu langkah tentang semua karyawan: menyebut siapa yang kurang dan menuju orang pertama. */
  const perOrang = (id: string, kelompok: LangkahAwal["kelompok"], judul: string, alasan: string, kurang: R[], href: (e: R) => string) =>
    h.push({
      id, kelompok, judul, selesai: orang.length > 0 && kurang.length === 0,
      ket: !orang.length ? "Belum ada karyawan" : kurang.length ? `${alasan} Kurang ${kurang.length} orang: ${kurang.slice(0, 3).map((e) => String(e.nama)).join(", ")}${kurang.length > 3 ? ", dan lainnya" : ""}.` : alasan,
      tombol: "Lengkapi", href: kurang[0] ? href(kurang[0]) : "/kantor/tim",
    });
  const keOrang = (e: R) => `/kantor/tim/${e.id}`;

  if (fin) {
    const profilHref = "/kantor/keuangan?tab=profil";
    h.push({ id: "kop", kelompok: "Perusahaan", judul: "Alamat, NPWP, dan rekening perusahaan", ket: "Tercetak di semua invoice dan surat.", selesai: [p.alamat, p.npwp, p.bank_nama, p.bank_rekening, p.bank_atas_nama].every(isi), tombol: "Isi data", href: profilHref });
    h.push({ id: "ttd", kelompok: "Perusahaan", judul: "Cap dan tanda tangan", ket: "Dibubuhkan otomatis di invoice, PO, dan berita acara.", selesai: isi(p.penandatangan_nama) && isi(p.ttd_url), tombol: "Unggah", href: profilHref });
    h.push({ id: "klien", kelompok: "Perusahaan", judul: "Kontrak klien pertama", ket: "Invoice bertermin dibuat dari kontrak atau PO klien.", selesai: (kontrak.data ?? []).length > 0, tombol: "Tambah kontrak", href: "/kantor/keuangan?tab=kontrak" });
  }
  if (hr) {
    perOrang("mulai", "Karyawan", "Tanggal mulai bekerja", "Dasar hitungan THR, cuti, dan pajak setahun.", orang.filter((e) => !isi(e.mulai_kerja)), keOrang);
    perOrang("kontrak", "Karyawan", "Tanggal kontrak PKWT dan harian", "Dasar uang kompensasi dan pengingat kontrak habis.", orang.filter((e) => ["pkwt", "harian"].includes(String(e.status_kontrak)) && !(isi(e.kontrak_mulai) && isi(e.kontrak_sampai))), keOrang);
    perOrang("rekening", "Karyawan", "Rekening gaji", "Dipakai saat gaji ditransfer.", orang.filter((e) => !isi(e.rekening)), keOrang);
    perOrang("gaji", "Gaji", "Komponen gaji", "Tanpa ini gaji tidak terhitung.", orang.filter((e) => !komponen.has(e.id)), () => "/kantor/payroll?tab=komponen");
    perOrang("ptkp", "Gaji", "Status pajak dan NIK karyawan", "Dasar PPh 21 dan bukti potongnya.", orang.filter((e) => !isi(komponen.get(e.id)?.status_ptkp) || !isi(komponen.get(e.id)?.npwp)), () => "/kantor/payroll?tab=komponen");
    const terdaftar = new Set(((peserta.data ?? []) as R[]).map((x) => x.employee_id));
    perOrang("bpjs", "Gaji", "Kepesertaan BPJS", "Menentukan iuran yang dipotong dan dibayar kantor.", orang.filter((e) => !terdaftar.has(e.id)), () => "/kantor/payroll?tab=bpjs");
    h.push({ id: "jkk", kelompok: "Gaji", judul: "Tarif kecelakaan kerja (JKK)", ket: "Angkanya ada di surat BPJS Ketenagakerjaan perusahaan.", selesai: isi(p.bpjs_jkk_persen), tombol: "Isi tarif", href: "/kantor/payroll?tab=bpjs" });
    const pertama = String((payroll.data ?? [])[0]?.bulan ?? "").slice(5, 7);
    if (pertama && pertama !== "01") {
      const ada = new Set(((awal.data ?? []) as R[]).map((x) => x.employee_id));
      perOrang("gaji-awal", "Gaji", `Gaji ${tahun} sebelum memakai panel`, "Pajak bulan Desember menghitung gaji setahun penuh.", orang.filter((e) => isi(e.mulai_kerja) && String(e.mulai_kerja).slice(0, 7) < `${tahun}-${pertama}` && !ada.has(e.id)), () => "/kantor/payroll?tab=hak");
    }
  }
  if (fin) {
    h.push({ id: "buku", kelompok: "Pembukuan", judul: "Bulan mulai pembukuan", ket: "Laporan keuangan dihitung sejak bulan ini.", selesai: isi(p.buku_mulai), tombol: "Pilih bulan", href: "/kantor/keuangan?tab=buku" });
    h.push({ id: "saldo", kelompok: "Pembukuan", judul: "Saldo awal", ket: "Saldo bank, piutang, hutang, dan modal saat pembukuan dimulai.", selesai: (saldo.data ?? []).length > 0, tombol: "Catat saldo", href: "/kantor/keuangan?tab=buku&lihat=besar" });
    h.push({ id: "potongan", kelompok: "Pembukuan", judul: "Pajak yang dipotong klien", ket: "PPh 23 atau PPh final jasa konstruksi, supaya tagihan dianggap lunas dengan angka yang benar.", selesai: isi(p.pajak_pph_klien) && p.pajak_pph_klien !== "belum", tombol: "Pilih", href: "/kantor/keuangan?tab=pajak&lihat=atur" });
    h.push({ id: "bank", kelompok: "Pembukuan", judul: "Mutasi bank bulan ini", ket: "Unggah berkas mutasi dari internet banking paling lambat sebulan sekali.", selesai: (bank.data ?? []).length > 0, tombol: "Unggah mutasi", href: "/kantor/keuangan?tab=bank" });
  }
  if (dir) {
    const jalan = (proyek.data ?? []) as R[];
    const punya = (x: { data: unknown }, id: unknown) => ((x.data ?? []) as R[]).some((r) => r.project_id === id);
    const perProyek = (id: string, judul: string, alasan: string, kurang: R[], tab: string) =>
      h.push({ id, kelompok: "Proyek", judul, selesai: jalan.length > 0 && !kurang.length, ket: kurang.length ? `${alasan} Belum ada di ${kurang.slice(0, 3).map((x) => String(x.kode)).join(", ")}${kurang.length > 3 ? ", dan lainnya" : ""}.` : alasan, tombol: "Lengkapi", href: kurang[0] ? `/kantor/proyek/${kurang[0].id}?tab=${tab}` : "/kantor/proyek" });
    perProyek("rab", "RAB proyek berjalan", "Dasar peringatan biaya hampir melewati anggaran.", jalan.filter((x) => !punya(rab, x.id)), "biaya");
    perProyek("jadwal", "Jadwal proyek berjalan", "Dasar kurva S dan peringatan terlambat.", jalan.filter((x) => !punya(tugas, x.id)), "jadwal");
  }
  h.push({ id: "2fa", kelompok: "Keamanan", judul: "Verifikasi dua langkah akun Anda", ket: "Kode dari ponsel saat masuk, supaya kata sandi yang bocor tidak cukup.", selesai: Boolean(totp.data?.aktif), tombol: "Aktifkan", href: "/kantor/akun" });
  if (dir) {
    const aktif = new Set(((peran.data ?? []) as R[]).filter((r) => ((Array.isArray(r.employees) ? r.employees[0] : r.employees) as R | null)?.aktif).map((r) => r.employee_id));
    h.push({ id: "cadangan", kelompok: "Keamanan", judul: "Direktur cadangan", ket: "Satu akun direktur lagi, supaya panel tetap bisa diatur bila akun utama terkunci.", selesai: aktif.size > 1, tombol: "Tambah akun", href: "/kantor/akses" });
  }
  return h;
}
export const ringkasPanduan = (l: LangkahAwal[]) => {
  const selesai = l.filter((x) => x.selesai).length;
  return { total: l.length, selesai, persen: l.length ? Math.round((selesai / l.length) * 100) : 100, berikut: l.find((x) => !x.selesai) ?? null };
};
