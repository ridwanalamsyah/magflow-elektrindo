import { persenSerapan, tingkatAnggaran } from "@/lib/anggaran";
import { geserBulan } from "@/lib/buku";
import { formatRupiahRingkas } from "@/lib/format";
import { geserHari, selisihHari } from "@/lib/hak-kerja";
import { JENIS_LAPOR, tenggat } from "@/lib/pajak-masa";
import { muatAnggaran } from "@/lib/server/anggaran";
import { proyekSaya, punya, punyaGlobal } from "@/lib/server/kantor";
import type { Konteks } from "@/lib/server/konteks";
import type { NamaIkon } from "@/components/kantor/ui";

export interface Pekerjaan {
  id: string;
  ikon: NamaIkon;
  judul: string;
  ket: string;
  tombol: string;
  href: string;
  mendesak?: boolean;
}

type R = Record<string, unknown>;
const daftarNama = (x: string[], maks = 3) => x.slice(0, maks).join(", ") + (x.length > maks ? `, dan ${x.length - maks} lainnya` : "");
const jumlah = (x: R[] | null) => (x ?? []).reduce((s, r) => s + Number(r.nominal ?? 0), 0);

/**
 * Pekerjaan rutin sesuai peran yang belum beres hari ini. Keputusan atas pengajuan orang lain ada di antrean,
 * jadi tidak diulang di sini. Yang mendesak di atas.
 */
export async function muatPekerjaan(ctx: Konteks, hariIni: string): Promise<Pekerjaan[]> {
  const dir = punyaGlobal(ctx, ["direktur"]);
  const hr = dir || punyaGlobal(ctx, ["hr"]);
  const fin = dir || punyaGlobal(ctx, ["finance"]);
  const pm = dir || punya(ctx, ["pm"]);
  const hse = punya(ctx, ["hse"]);
  const sb = ctx.sb;
  const kosong = Promise.resolve({ data: [] as R[] });
  const ids = proyekSaya(ctx);
  const pegang = (id: unknown) => !ids || ids.includes(String(id));
  const [d7, d30] = [geserHari(hariIni, 7), geserHari(hariIni, 30)];
  const bulan = hariIni.slice(0, 7);
  const masa = geserBulan(bulan, -1);

  const [kontrak, periode, lamaran, sert, inv, draf, bill, bank, lapor, profil, anggaran, proyek, telat, izin, dana] = await Promise.all([
    hr ? sb.from("employees").select("nama, kontrak_sampai").eq("jenis", "internal").eq("aktif", true).in("status_kontrak", ["pkwt", "harian"]).lte("kontrak_sampai", d30).order("kontrak_sampai") : kosong,
    hr ? sb.from("payroll_periods").select("bulan, status").in("bulan", [`${masa}-01`, `${bulan}-01`]) : kosong,
    hr ? sb.from("daily_worker_applications").select("nama").eq("status", "baru") : kosong,
    hr || hse || pm ? sb.from("certificates").select("jenis, berlaku_sampai, employees(nama, aktif)").lte("berlaku_sampai", d30).order("berlaku_sampai") : kosong,
    fin ? sb.from("invoices").select("nomor, nominal, jatuh_tempo").in("status", ["terkirim", "lewat_tempo"]).lt("jatuh_tempo", hariIni) : kosong,
    fin ? sb.from("invoices").select("nomor, nominal").eq("status", "draf").is("batal_at", null) : kosong,
    fin ? sb.from("vendor_bills").select("vendor, nominal, jatuh_tempo").in("status", ["terbuka", "dijadwalkan"]).lte("jatuh_tempo", d7).order("jatuh_tempo") : kosong,
    fin ? sb.from("bank_transactions").select("id").eq("status", "perlu_cek") : kosong,
    fin ? sb.from("pajak_lapor").select("jenis, setor_tanggal, lapor_tanggal").eq("masa", masa) : kosong,
    fin ? ctx.admin.from("profil_perusahaan").select("buku_mulai, pajak_pkp").maybeSingle() : Promise.resolve({ data: null }),
    pm || fin ? muatAnggaran(ctx.admin.db) : Promise.resolve([]),
    pm ? sb.from("projects").select("id, kode, sites(id)").eq("status", "berjalan") : kosong,
    pm ? sb.from("project_tasks").select("nama, project_id, selesai").lt("selesai", hariIni).lt("progres", 100) : kosong,
    hse ? sb.from("work_permits").select("id, jenis, mulai").eq("status", "aktif") : kosong,
    fin ? sb.from("dana_operasional").select("id, nominal").eq("status", "disetujui") : kosong,
  ]);

  const h: Pekerjaan[] = [];
  const kt = (kontrak.data ?? []) as R[];
  if (kt.length) {
    const lewat = kt.filter((k) => String(k.kontrak_sampai) < hariIni).length;
    h.push({ id: "kontrak", ikon: "kalender", judul: `${kt.length} kontrak perlu diputuskan`, ket: `${daftarNama(kt.map((k) => String(k.nama)))}${lewat ? `. ${lewat} sudah lewat` : ""}`, tombol: "Buka kontrak", href: "/kantor/payroll?tab=hak", mendesak: lewat > 0 });
  }
  if (hr) {
    const st = (b: string) => ((periode.data ?? []) as R[]).find((p) => String(p.bulan).startsWith(b))?.status;
    // Payroll bulan ini mulai ditagih menjelang tanggal gajian; bulan lalu ditagih sampai dikunci.
    const perlu = st(masa) && st(masa) !== "dikunci" ? masa : Number(hariIni.slice(8)) >= 20 && st(bulan) !== "dikunci" ? bulan : null;
    if (perlu) h.push({ id: "payroll", ikon: "uang", judul: st(perlu) === "direkap" ? "Payroll belum dikunci" : "Payroll belum direkap", ket: `Periode ${new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${perlu}-01T00:00:00Z`))}`, tombol: "Buka payroll", href: `/kantor/payroll?bulan=${perlu}`, mendesak: perlu === masa });
  }
  if ((lamaran.data ?? []).length) h.push({ id: "lamaran", ikon: "hadir", judul: `${lamaran.data!.length} lamaran baru`, ket: daftarNama((lamaran.data as R[]).map((l) => String(l.nama))), tombol: "Periksa", href: "/kantor/rekrutmen" });
  const sr = ((sert.data ?? []) as R[]).map((s) => ({ ...s, e: ((Array.isArray(s.employees) ? s.employees[0] : s.employees) ?? null) as R | null }) as R & { e: R | null }).filter((s) => s.e?.aktif);
  if (sr.length) {
    const habis = sr.filter((s) => String(s.berlaku_sampai) < hariIni).length;
    h.push({ id: "sertifikat", ikon: "laporan", judul: `${sr.length} sertifikat habis atau segera habis`, ket: daftarNama(sr.map((s) => `${s.e?.nama} (${s.jenis})`)), tombol: "Atur pelatihan", href: "/kantor/tim?tab=pelatihan", mendesak: habis > 0 });
  }

  const lewat = (inv.data ?? []) as R[];
  if (lewat.length) h.push({ id: "piutang", ikon: "uang", judul: `${lewat.length} tagihan klien lewat tempo`, ket: `${formatRupiahRingkas(jumlah(lewat))} belum masuk, paling lama ${Math.max(...lewat.map((i) => selisihHari(String(i.jatuh_tempo).slice(0, 10), hariIni)))} hari`, tombol: "Tagih", href: "/kantor/keuangan?saring=belum", mendesak: true });
  if ((draf.data ?? []).length) h.push({ id: "draf", ikon: "penawaran", judul: `${draf.data!.length} invoice belum dikirim`, ket: formatRupiahRingkas(jumlah(draf.data as R[])), tombol: "Kirim", href: "/kantor/keuangan?saring=draf" });
  const vb = (bill.data ?? []) as R[];
  if (vb.length) h.push({ id: "hutang", ikon: "po", judul: `${vb.length} tagihan vendor jatuh tempo minggu ini`, ket: `${formatRupiahRingkas(jumlah(vb))} ke ${daftarNama([...new Set(vb.map((v) => String(v.vendor)))])}`, tombol: "Bayar", href: "/kantor/keuangan?tab=hutang", mendesak: vb.some((v) => String(v.jatuh_tempo) < hariIni) });
  if ((dana.data ?? []).length) h.push({ id: "dana", ikon: "reimburse", judul: `${dana.data!.length} dana site siap dicairkan`, ket: formatRupiahRingkas(jumlah(dana.data as R[])), tombol: "Cairkan", href: "/kantor/dana" });
  if ((bank.data ?? []).length) h.push({ id: "bank", ikon: "opname", judul: `${bank.data!.length} mutasi bank perlu dicek`, ket: "Belum ketemu pasangan tagihannya", tombol: "Cocokkan", href: "/kantor/keuangan?tab=bank" });
  if (fin && profil.data?.buku_mulai) {
    const belum = (["pph21", "unifikasi", "ppn"] as const)
      .filter((j) => j !== "ppn" || Number(profil.data?.pajak_pkp ?? 1) === 1)
      .map((j) => ({ j, t: tenggat(masa, j), c: ((lapor.data ?? []) as R[]).find((x) => x.jenis === j) }))
      .filter((x) => !x.c?.lapor_tanggal)
      .map((x) => ({ ...x, batas: x.c?.setor_tanggal ? x.t.lapor! : x.t.setor }))
      .filter((x) => x.batas <= d7);
    if (belum.length) h.push({ id: "pajak", ikon: "kalender", judul: "Tenggat pajak minggu ini", ket: belum.map((x) => `${JENIS_LAPOR[x.j]} ${x.c?.setor_tanggal ? "lapor" : "setor"} ${x.batas < hariIni ? "sudah lewat" : `tanggal ${Number(x.batas.slice(8))}`}`).join(", "), tombol: "Buka pajak", href: `/kantor/keuangan?tab=pajak&bulan=${masa}`, mendesak: true });
  }

  for (const a of anggaran.filter((x) => pegang(x.id))) {
    const t = tingkatAnggaran(a);
    if (t !== "aman") h.push({ id: `rab-${a.id}`, ikon: "uang", judul: t === "lewat" ? `Biaya ${a.kode} melewati RAB` : `Biaya ${a.kode} mendekati batas RAB`, ket: `${persenSerapan(a)}% terpakai, ${formatRupiahRingkas(a.biaya)} dari ${formatRupiahRingkas(a.rab)}`, tombol: "Periksa biaya", href: `/kantor/proyek/${a.id}?tab=biaya`, mendesak: t === "lewat" });
  }
  const jalan = ((proyek.data ?? []) as R[]).filter((p) => pegang(p.id));
  const tl = ((telat.data ?? []) as R[]).filter((t) => jalan.some((p) => p.id === t.project_id));
  if (tl.length) {
    const satu = new Set(tl.map((t) => t.project_id));
    h.push({ id: "jadwal", ikon: "kalender", judul: `${tl.length} pekerjaan proyek terlambat`, ket: daftarNama(tl.map((t) => `${t.nama} (${jalan.find((p) => p.id === t.project_id)?.kode})`), 2), tombol: "Buka jadwal", href: satu.size === 1 ? `/kantor/proyek/${tl[0].project_id}?tab=jadwal` : "/kantor/proyek", mendesak: true });
  }
  const tanpaSite = jalan.filter((p) => !((p.sites ?? []) as R[]).length);
  if (tanpaSite.length) h.push({ id: "tanpa-site", ikon: "proyek", judul: `${tanpaSite.length} proyek berjalan belum punya site`, ket: daftarNama(tanpaSite.map((p) => String(p.kode))), tombol: "Lengkapi", href: `/kantor/proyek/${tanpaSite[0].id}?tab=tim` });

  const lama = ((izin.data ?? []) as R[]).filter((x) => String(x.mulai) < new Date(Date.parse(`${hariIni}T00:00:00+07:00`)).toISOString());
  if (lama.length) h.push({ id: "izin", ikon: "insiden", judul: `${lama.length} izin kerja belum ditutup`, ket: "Dibuka sebelum hari ini", tombol: "Periksa", href: "/kantor/k3", mendesak: true });
  return h.sort((a, b) => Number(Boolean(b.mendesak)) - Number(Boolean(a.mendesak)));
}
