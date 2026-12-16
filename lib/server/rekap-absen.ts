import type { KlienCloudflare } from "@/lib/cloudflare/client";

export interface RekapAbsen {
  mulai: string;
  sampai: string; // eksklusif
  tanggal: string[];
  site: { id: string; nama: string; kode: string }[];
  karyawan: { id: string; nama: string; jabatan: string | null; hari: Record<string, { site: string; manual: boolean }>; perSite: Record<string, number>; total: number }[];
  manual: { id: string; employee_id: string; site_id: string; tanggal: string; alasan: string }[];
}

const tgl = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** Rekap hari hadir per karyawan per tanggal untuk satu periode payroll. Akses `sb` membatasi yang terlihat. */
export async function muatRekapAbsen(sb: KlienCloudflare, admin: KlienCloudflare, bulan: string, siteId?: string): Promise<RekapAbsen> {
  const { data: rg } = await sb.rpc("periode_payroll", { p_bulan: `${bulan}-01` }).single();
  const r = rg as { mulai: string; sampai: string } | null;
  const mulai = r?.mulai ?? `${bulan}-01`;
  const sampai = r?.sampai ?? tgl(Date.UTC(Number(bulan.slice(0, 4)), Number(bulan.slice(5, 7)), 1));
  const [{ data: absen }, { data: manual }, { data: sites }, { data: emp }] = await Promise.all([
    sb
      .from("attendance")
      .select("employee_id, site_id, waktu_server")
      .eq("jenis", "masuk")
      .eq("status", "disetujui")
      .gte("waktu_server", `${mulai}T00:00:00+07:00`)
      .lt("waktu_server", `${sampai}T00:00:00+07:00`)
      .order("waktu_server")
      .limit(20000),
    sb.from("absen_manual").select("id, employee_id, site_id, tanggal, alasan").gte("tanggal", mulai).lt("tanggal", sampai).order("tanggal"),
    sb.from("sites").select("id, nama").order("nama"),
    admin.from("employees").select("id, nama, jabatan").eq("jenis", "internal").eq("aktif", true).order("nama"),
  ]);
  const tanggal: string[] = [];
  for (let t = Date.parse(`${mulai}T00:00:00Z`); t < Date.parse(`${sampai}T00:00:00Z`); t += 86_400_000) tanggal.push(tgl(t));
  const site = (sites ?? []).map((s, i) => ({ id: s.id as string, nama: s.nama as string, kode: String.fromCharCode(65 + (i % 26)) }));
  const peta = new Map<string, Record<string, { site: string; manual: boolean }>>();
  const lokal = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date(iso));
  for (const a of absen ?? []) {
    const h = peta.get(a.employee_id as string) ?? {};
    const d = lokal(a.waktu_server as string);
    if (!h[d]) h[d] = { site: a.site_id as string, manual: false };
    peta.set(a.employee_id as string, h);
  }
  for (const m of manual ?? []) {
    const h = peta.get(m.employee_id as string) ?? {};
    if (!h[m.tanggal as string]) h[m.tanggal as string] = { site: m.site_id as string, manual: true };
    peta.set(m.employee_id as string, h);
  }
  const karyawan = (emp ?? [])
    .map((e) => {
      const semua = peta.get(e.id as string) ?? {};
      const hari = Object.fromEntries(Object.entries(semua).filter(([, v]) => !siteId || v.site === siteId));
      const perSite: Record<string, number> = {};
      for (const v of Object.values(hari)) perSite[v.site] = (perSite[v.site] ?? 0) + 1;
      return { id: e.id as string, nama: e.nama as string, jabatan: (e.jabatan as string) ?? null, hari, perSite, total: Object.keys(hari).length };
    })
    .filter((k) => !siteId || k.total > 0);
  return { mulai, sampai, tanggal, site, karyawan, manual: (manual ?? []) as RekapAbsen["manual"] };
}
