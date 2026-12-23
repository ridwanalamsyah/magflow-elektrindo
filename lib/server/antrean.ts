import { cache } from "react";
import { namaInsiden } from "@/lib/kontrak/hp";
import type { Konteks } from "@/lib/server/konteks";
import { proyekSaya, punya, punyaGlobal } from "@/lib/server/kantor";

/** Antrean keputusan Panel Kantor per peran. Dibaca dengan JWT pengguna (RLS berlaku). */

export interface ButirAntrean {
  id: string;
  judul: string;
  rincian: string;
  waktu: string;
  tautan?: { href: string; label: string };
}

export interface GrupAntrean {
  id:
    | "pengajuan"
    | "absen"
    | "reimburse"
    | "laporan"
    | "perangkat"
    | "po"
    | "opname"
    | "penawaran"
    | "sos"
    | "insiden"
    | "tiket"
    | "bast"
    | "uji"
    | "investor";
  judul: string;
  butir: ButirAntrean[];
}

const LABEL_PENGAJUAN: Record<string, string> = { cuti: "Cuti", izin: "Izin", sppd: "Perjalanan dinas", lembur: "Lembur" };
const rp = (n: number) => `Rp${Number(n).toLocaleString("id-ID")}`;
const tgl = (s: string) =>
  new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "Asia/Jakarta" }).format(
    new Date(/^\d{4}-\d{2}-\d{2}$/.test(s) ? `${s}T12:00:00+07:00` : s),
  );
const jam = (s: string) =>
  new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }).format(new Date(s));

/** Keputusan direktur dan pertanyaan investor yang belum dijawab. */
const antreanInvestor = cache(async (ctx: Konteks): Promise<ButirAntrean[]> => {
  if (!punyaGlobal(ctx, ["finance", "direktur"])) return [];
  const dir = punyaGlobal(ctx, ["direktur"]);
  const kosong = Promise.resolve({ data: [] as Record<string, unknown>[] });
  const menunggu = (tabel: string, status = "menunggu") => (dir ? ctx.sb.from(tabel).select("id, investor_id, nominal, created_at").eq("status", status).order("created_at") : kosong);
  const [dep, alo, mov, pay, tny, iv] = await Promise.all([
    menunggu("investor_deposits"),
    menunggu("investor_allocations"),
    menunggu("investor_moves", "menunggu_direktur"),
    menunggu("investor_payouts"),
    ctx.sb.from("investor_questions").select("id, investor_id, tanya, created_at").is("jawab", null).order("created_at"),
    ctx.sb.from("investors").select("id, employees(nama)"),
  ]);
  const nama = new Map((iv.data ?? []).map((i) => [i.id as string, ((Array.isArray(i.employees) ? i.employees[0] : i.employees) as { nama?: string } | null)?.nama ?? "Investor"]));
  const susun = (data: Record<string, unknown>[] | null, judul: string): ButirAntrean[] =>
    (data ?? []).map((r) => ({
      id: r.id as string,
      judul: `${judul} ${rp(Number(r.nominal))}`,
      rincian: nama.get(r.investor_id as string) ?? "Investor",
      waktu: tgl(r.created_at as string),
      tautan: { href: `/kantor/investor/${r.investor_id}`, label: "Periksa" },
    }));
  return [
    ...susun(dep.data, "Setoran"),
    ...susun(alo.data, "Penempatan modal"),
    ...susun(mov.data, "Pindah modal"),
    ...susun(pay.data, "Bagi hasil"),
    ...(tny.data ?? []).map((r) => ({
      id: r.id as string,
      judul: "Pertanyaan investor",
      rincian: `${nama.get(r.investor_id as string) ?? "Investor"}: ${r.tanya}`,
      waktu: tgl(r.created_at as string),
      tautan: { href: "/kantor/investor?tab=tanya", label: "Jawab" },
    })),
  ];
});

export const muatAntrean = cache(async (ctx: Konteks): Promise<GrupAntrean[]> => {
  const sb = ctx.sb;
  const hrDir = punyaGlobal(ctx, ["hr", "direktur"]);
  const finDir = punyaGlobal(ctx, ["finance", "direktur"]);
  const pm = punya(ctx, ["pm"]);
  const dir = punyaGlobal(ctx, ["direktur"]);
  const hse = punya(ctx, ["hse"]);

  const kosong = Promise.resolve({ data: [] as Record<string, unknown>[] });
  const [rq, at, rb, dr, dv, po, op, qt, sos, ins, tk, bs, uj, inv, emp, st] = await Promise.all([
    hrDir || pm ? sb.from("requests").select("id, employee_id, jenis, mulai, selesai, jam, alasan, created_at").eq("status", "menunggu").order("created_at") : kosong,
    hrDir || pm
      ? sb.from("attendance").select("id, employee_id, site_id, jenis, waktu_server, jarak_m, alasan_luar_area, skor_wajah, wajah_cocok").eq("status", "menunggu").order("waktu_server")
      : kosong,
    finDir || pm ? sb.from("reimbursements").select("id, employee_id, kategori, tanggal, nominal, keterangan, struk_url, created_at").eq("status", "menunggu").order("created_at") : kosong,
    pm || dir ? sb.from("daily_reports").select("id, employee_id, site_id, tanggal, progres_persen, uraian, created_at").eq("status", "dikirim").order("created_at") : kosong,
    hrDir ? sb.from("devices").select("id, employee_id, nama_perangkat, alasan_pindah, didaftarkan").eq("status", "menunggu").order("didaftarkan") : kosong,
    dir || finDir
      ? sb
          .from("purchase_orders")
          .select("id, nomor, vendor, nominal, uraian, status, created_at")
          .in("status", dir ? ["menunggu", "menunggu_direktur"] : ["menunggu"])
          .order("created_at")
      : kosong,
    pm || dir ? sb.from("subcon_opnames").select("id, subkon, pekerjaan, proyek_nama, persen_opname, nominal_termin, created_at").eq("status", "menunggu").order("created_at") : kosong,
    dir ? sb.from("quotations").select("id, nomor, klien, judul, total, margin_persen, created_at").eq("status", "menunggu_direktur").order("created_at") : kosong,
    hse || pm || dir ? sb.from("sos_events").select("id, employee_id, site_id, jenis, waktu, status").in("status", ["terkirim", "ditangani"]).order("waktu", { ascending: false }) : kosong,
    hse || dir ? sb.from("incidents").select("id, site_id, jenis, cedera, kronologi, status, created_at").in("status", ["dilaporkan", "diselidiki"]).order("created_at") : kosong,
    pm || dir ? sb.from("service_tickets").select("id, klien, judul, batas_respons, status, created_at").eq("status", "terbuka").order("batas_respons") : kosong,
    pm || dir ? sb.from("bast_handovers").select("id, nomor, judul, project_id, revisi_catatan, revisi_at").eq("status", "menunggu_ttd").not("revisi_at", "is", null).order("revisi_at") : kosong,
    pm || dir ? sb.from("test_records").select("id, kode_verif, judul, lulus, project_id, tanggal").is("ditinjau_at", null).not("project_id", "is", null).order("tanggal") : kosong,
    antreanInvestor(ctx),
    ctx.admin.from("employees").select("id, nama"),
    ctx.admin.from("sites").select("id, nama"),
  ]);

  const nama = new Map((emp.data ?? []).map((e) => [e.id as string, e.nama as string]));
  const site = new Map((st.data ?? []).map((s) => [s.id as string, s.nama as string]));
  const n = (id: unknown) => nama.get(id as string) ?? "Karyawan";
  const s = (id: unknown) => site.get(id as string) ?? "site";
  const D = <T,>(r: { data: unknown }) => (r.data ?? []) as T[];

  type R = Record<string, unknown>;
  // Pemohon tidak memutuskan pengajuannya sendiri.
  const bukanSaya = (r: R) => r.employee_id !== ctx.pegawai.id;
  const proyekPegangan = proyekSaya(ctx);
  const pegang = (id: unknown) => !proyekPegangan || proyekPegangan.includes(id as string);

  const grup: GrupAntrean[] = [
    {
      id: "sos",
      judul: "SOS darurat",
      butir: D<R>(sos).map((r) => ({
        id: r.id as string,
        judul: `${n(r.employee_id)} · ${r.site_id ? s(r.site_id) : "lokasi HP"}`,
        rincian: `${r.status === "ditangani" ? "Sedang ditangani" : "Belum ditangani"} · ${r.jenis ?? "darurat"}`,
        waktu: `${tgl(r.waktu as string)}, ${jam(r.waktu as string)}`,
      })),
    },
    {
      id: "pengajuan",
      judul: "Pengajuan karyawan",
      butir: D<R>(rq).filter(bukanSaya).map((r) => ({
        id: r.id as string,
        judul: `${n(r.employee_id)} · ${LABEL_PENGAJUAN[r.jenis as string] ?? r.jenis}`,
        rincian: [
          r.selesai && tgl(r.selesai as string) !== tgl(r.mulai as string)
            ? `${tgl(r.mulai as string)} sampai ${tgl(r.selesai as string)}`
            : tgl(r.mulai as string),
          r.jam ? `${r.jam} jam` : null,
          r.alasan,
        ]
          .filter(Boolean)
          .join(" · "),
        waktu: tgl(r.created_at as string),
      })),
    },
    {
      id: "absen",
      judul: "Absen perlu diperiksa",
      butir: D<R>(at).filter(bukanSaya).map((r) => ({
        id: r.id as string,
        judul: `${n(r.employee_id)} · absen ${r.jenis} di ${s(r.site_id)}`,
        rincian: [
          r.jarak_m != null ? `${Math.round(Number(r.jarak_m))} m dari titik site` : null,
          r.wajah_cocok === false ? `wajah tidak cocok${r.skor_wajah != null ? ` (${Math.round(Number(r.skor_wajah) * 100)}%)` : ""}` : null,
          r.alasan_luar_area,
        ]
          .filter(Boolean)
          .join(" · "),
        waktu: `${tgl(r.waktu_server as string)}, ${jam(r.waktu_server as string)}`,
      })),
    },
    {
      id: "laporan",
      judul: "Laporan harian menunggu diperiksa",
      butir: D<R>(dr).map((r) => ({
        id: r.id as string,
        judul: `${s(r.site_id)} · progres ${r.progres_persen}%`,
        rincian: `${n(r.employee_id)}: ${r.uraian}`,
        waktu: tgl(r.tanggal as string),
      })),
    },
    {
      id: "reimburse",
      judul: "Reimburse",
      butir: D<R>(rb).filter(bukanSaya).map((r) => ({
        id: r.id as string,
        judul: `${n(r.employee_id)} · ${rp(r.nominal as number)}`,
        rincian: `${r.kategori} · ${r.keterangan}`,
        waktu: tgl(r.tanggal as string),
        tautan: { href: `/api/kantor/berkas?path=${encodeURIComponent(r.struk_url as string)}`, label: "Lihat struk" },
      })),
    },
    {
      id: "perangkat",
      judul: "Permintaan pindah HP",
      butir: D<R>(dv).map((r) => ({
        id: r.id as string,
        judul: `${n(r.employee_id)} · ${r.nama_perangkat ?? "HP baru"}`,
        rincian: (r.alasan_pindah as string) ?? "Tanpa alasan",
        waktu: tgl(r.didaftarkan as string),
      })),
    },
    {
      id: "po",
      judul: "Purchase order",
      butir: D<R>(po).map((r) => ({
        id: r.id as string,
        judul: `${r.nomor} · ${r.vendor} · ${rp(r.nominal as number)}`,
        rincian: [r.status === "menunggu_direktur" ? "Di atas Rp200 juta, perlu direktur" : null, r.uraian].filter(Boolean).join(" · "),
        waktu: tgl(r.created_at as string),
      })),
    },
    {
      id: "opname",
      judul: "Opname subkon",
      butir: D<R>(op).map((r) => ({
        id: r.id as string,
        judul: `${r.subkon} · ${r.persen_opname}% · ${rp(r.nominal_termin as number)}`,
        rincian: `${r.pekerjaan} · ${r.proyek_nama}`,
        waktu: tgl(r.created_at as string),
      })),
    },
    {
      id: "penawaran",
      judul: "Penawaran perlu persetujuan",
      butir: D<R>(qt).map((r) => ({
        id: r.id as string,
        judul: `${r.nomor} · ${r.klien} · ${rp(r.total as number)}`,
        rincian: `${r.judul} · margin ${Number(r.margin_persen).toLocaleString("id-ID")}%`,
        waktu: tgl(r.created_at as string),
      })),
    },
    {
      id: "insiden",
      judul: "Insiden K3 terbuka",
      butir: D<R>(ins).map((r) => ({
        id: r.id as string,
        judul: `${s(r.site_id)} · ${namaInsiden(r.jenis)}${r.cedera ? " · ada cedera" : ""}`,
        rincian: `${r.status === "diselidiki" ? "Sedang diselidiki" : "Baru dilaporkan"}${r.kronologi ? ` · ${r.kronologi}` : ""}`,
        waktu: tgl(r.created_at as string),
      })),
    },
    {
      id: "tiket",
      judul: "Tiket klien belum ditangani",
      butir: D<R>(tk).map((r) => {
        const lewat = Date.parse(r.batas_respons as string) < Date.now();
        return {
          id: r.id as string,
          judul: `${r.klien} · ${r.judul}`,
          rincian: lewat ? "Batas respons terlewati" : `Batas respons ${jam(r.batas_respons as string)} WIB`,
          waktu: tgl(r.created_at as string),
          tautan: { href: "/kantor/layanan", label: "Tangani" },
        };
      }),
    },
    {
      id: "bast",
      judul: "BAST diminta diperbaiki klien",
      butir: D<R>(bs).filter((r) => pegang(r.project_id)).map((r) => ({
        id: r.id as string,
        judul: `${r.nomor} · ${r.judul}`,
        rincian: (r.revisi_catatan as string) ?? "",
        waktu: tgl(r.revisi_at as string),
        tautan: { href: `/kantor/proyek/${r.project_id}?tab=keuangan`, label: "Perbaiki" },
      })),
    },
    {
      id: "uji",
      judul: "Laporan uji belum dibagikan ke klien",
      butir: D<R>(uj).filter((r) => pegang(r.project_id)).map((r) => ({
        id: r.id as string,
        judul: r.judul as string,
        rincian: `${r.kode_verif} · ${r.lulus ? "lulus" : "tidak lulus"}`,
        waktu: tgl(r.tanggal as string),
        tautan: { href: `/kantor/proyek/${r.project_id}?tab=mutu`, label: "Periksa" },
      })),
    },
    { id: "investor", judul: "Investor", butir: inv },
  ];
  return grup.filter((g) => g.butir.length > 0);
});

const TTL_CACHE_ANTREAN_MS = 10_000;
const cacheJumlahAntrean = new Map<string, { sampai: number; versi: number; nilai: number }>();

export const jumlahAntrean = cache(async (ctx: Konteks): Promise<number> => {
  const { ambilVersiMutasi } = await import("@/lib/cloudflare/bindings");
  const versiKini = ambilVersiMutasi();
  const kini = Date.now();
  const kunci = ctx.pegawai.id;
  const dariCache = cacheJumlahAntrean.get(kunci);
  if (dariCache && dariCache.versi === versiKini && dariCache.sampai > kini) {
    return dariCache.nilai;
  }

  const sb = ctx.sb;
  const hrDir = punyaGlobal(ctx, ["hr", "direktur"]);
  const finDir = punyaGlobal(ctx, ["finance", "direktur"]);
  const pm = punya(ctx, ["pm"]);
  const dir = punyaGlobal(ctx, ["direktur"]);
  const hse = punya(ctx, ["hse"]);

  const nol = Promise.resolve({ data: [] as Record<string, unknown>[], count: 0 });
  const [rq, at, rb, dr, dv, po, op, qt, sos, ins, tk, bs, uj, inv] = await Promise.all([
    hrDir || pm ? sb.from("requests").select("employee_id").eq("status", "menunggu") : nol,
    hrDir || pm ? sb.from("attendance").select("employee_id").eq("status", "menunggu") : nol,
    finDir || pm ? sb.from("reimbursements").select("employee_id").eq("status", "menunggu") : nol,
    pm || dir ? sb.from("daily_reports").select("id", { count: "exact", head: true }).eq("status", "dikirim") : nol,
    hrDir ? sb.from("devices").select("id", { count: "exact", head: true }).eq("status", "menunggu") : nol,
    dir || finDir
      ? sb
          .from("purchase_orders")
          .select("id", { count: "exact", head: true })
          .in("status", dir ? ["menunggu", "menunggu_direktur"] : ["menunggu"])
      : nol,
    pm || dir ? sb.from("subcon_opnames").select("id", { count: "exact", head: true }).eq("status", "menunggu") : nol,
    dir ? sb.from("quotations").select("id", { count: "exact", head: true }).eq("status", "menunggu_direktur") : nol,
    hse || pm || dir
      ? sb.from("sos_events").select("id", { count: "exact", head: true }).in("status", ["terkirim", "ditangani"])
      : nol,
    hse || dir
      ? sb.from("incidents").select("id", { count: "exact", head: true }).in("status", ["dilaporkan", "diselidiki"])
      : nol,
    pm || dir ? sb.from("service_tickets").select("id", { count: "exact", head: true }).eq("status", "terbuka") : nol,
    pm || dir ? sb.from("bast_handovers").select("project_id").eq("status", "menunggu_ttd").not("revisi_at", "is", null) : nol,
    pm || dir ? sb.from("test_records").select("project_id").is("ditinjau_at", null).not("project_id", "is", null) : nol,
    antreanInvestor(ctx),
  ]);

  const hitungBukanSaya = (r: { data: Record<string, unknown>[] | null }) =>
    (r.data ?? []).filter((b) => b.employee_id !== ctx.pegawai.id).length;
  const hitungHead = (r: { count?: number | null }) => Number(r.count ?? 0);

  const proyekPegangan = proyekSaya(ctx);
  const pegang = (id: unknown) => !proyekPegangan || proyekPegangan.includes(id as string);
  const total =
    hitungBukanSaya(rq) +
    hitungBukanSaya(at) +
    hitungBukanSaya(rb) +
    hitungHead(dr) +
    hitungHead(dv) +
    hitungHead(po) +
    hitungHead(op) +
    hitungHead(qt) +
    hitungHead(sos) +
    hitungHead(ins) +
    hitungHead(tk) +
    [...(bs.data ?? []), ...(uj.data ?? [])].filter((r) => pegang(r.project_id)).length +
    inv.length;

  if (cacheJumlahAntrean.size > 128) cacheJumlahAntrean.clear();
  cacheJumlahAntrean.set(kunci, { sampai: kini + TTL_CACHE_ANTREAN_MS, versi: versiKini, nilai: total });
  return total;
});
