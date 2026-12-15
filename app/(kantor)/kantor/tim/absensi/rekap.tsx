import Link from "next/link";
import { FormAksi, TombolAksi } from "@/components/kantor/aksi";
import { Bagian, Kosong, Sel, Sub, Tabel } from "@/components/kantor/ui";
import { punya } from "@/lib/server/kantor";
import type { Konteks as KonteksKantor } from "@/lib/server/konteks";
import { muatRekapAbsen } from "@/lib/server/rekap-absen";

const WARNA = ["#0549A4", "#B6302A", "#1F8A4C", "#B26B00", "#6B3FA0", "#0E7C86", "#8A4B2B", "#4A5568"];

export async function RekapBulanan({ ctx, bulan, siteId }: { ctx: KonteksKantor; bulan: string; siteId?: string }) {
  const r = await muatRekapAbsen(ctx.sb, ctx.admin, bulan, siteId);
  const hr = punya(ctx, ["hr", "direktur"]);
  const warna = new Map(r.site.map((s, i) => [s.id, WARNA[i % WARNA.length]]));
  const kode = new Map(r.site.map((s) => [s.id, s]));
  const dipakai = r.site.filter((s) => r.karyawan.some((k) => k.perSite[s.id]));
  const hariIni = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
  const geser = (n: number) => {
    const [y, m] = bulan.split("-").map(Number);
    return new Date(Date.UTC(y, m - 1 + n, 15)).toISOString().slice(0, 7);
  };
  const label = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${bulan}-15T00:00:00Z`));
  const hariMinggu = (t: string) => new Date(`${t}T00:00:00Z`).getUTCDay() === 0;
  const q = (extra: Record<string, string | undefined>) =>
    "/kantor/tim/absensi?" + new URLSearchParams(Object.entries({ tab: "bulanan", bulan, site: siteId, ...extra }).filter(([, v]) => v) as [string, string][]).toString();
  const namaEmp = new Map((await semuaKaryawan(ctx)).map((k) => [k.id, k.nama]));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Link prefetch={false} href={q({ bulan: geser(-1) })} className="tombol tombol-kedua !min-h-10 !px-3 text-label" aria-label="Bulan sebelumnya">
            ‹
          </Link>
          <div className="min-w-40 text-center">
            <p className="text-isi-lg font-semibold text-teks">{label}</p>
            <p className="text-[12px] text-samar">
              {r.tanggal[0]} s/d {r.tanggal[r.tanggal.length - 1]}
            </p>
          </div>
          <Link prefetch={false} href={q({ bulan: geser(1) })} className="tombol tombol-kedua !min-h-10 !px-3 text-label" aria-label="Bulan berikutnya">
            ›
          </Link>
        </div>
        <a href={`/api/kantor/absensi?bulan=${bulan}${siteId ? `&site=${siteId}` : ""}`} className="tombol tombol-kedua !min-h-9 !px-3.5 text-label">
          Unduh Excel (CSV)
        </a>
      </div>

      <div className="flex flex-wrap gap-2">
        <Link prefetch={false} href={q({ site: "" })} className={`rounded-full border px-3 py-1 text-[12px] ${!siteId ? "border-aksen bg-aksen text-white" : "border-garis text-teks"}`}>
          Semua site
        </Link>
        {r.site.map((s) => (
          <Link prefetch={false} key={s.id} href={q({ site: s.id })} className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] ${siteId === s.id ? "border-aksen bg-aksen text-white" : "border-garis text-teks"}`}>
            <span className="inline-block size-2.5 rounded-full" style={{ background: warna.get(s.id) }} />
            {s.kode} · {s.nama}
          </Link>
        ))}
      </div>

      <Bagian rapat>
        {r.karyawan.length === 0 ? (
          <div className="p-5">
            <Kosong>Belum ada kehadiran pada periode ini.</Kosong>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-max min-w-full border-collapse text-[12px]">
              <thead>
                <tr className="border-b border-garis text-samar">
                  <th className="sticky left-0 z-10 bg-kartu px-3 py-2 text-left font-medium">Karyawan</th>
                  {r.tanggal.map((t) => (
                    <th key={t} className={`w-7 px-0.5 py-2 text-center font-medium tabular-nums ${hariMinggu(t) ? "text-bahaya" : ""} ${t === hariIni ? "text-aksen" : ""}`}>
                      {Number(t.slice(8))}
                    </th>
                  ))}
                  {dipakai.map((s) => (
                    <th key={s.id} className="px-2 py-2 text-right font-medium" title={s.nama}>
                      {s.kode}
                    </th>
                  ))}
                  <th className="px-3 py-2 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody>
                {r.karyawan.map((k) => (
                  <tr key={k.id} className="border-b border-garis/60 last:border-0">
                    <td className="sticky left-0 z-10 bg-kartu px-3 py-1.5">
                      <span className="block max-w-44 truncate text-teks">{k.nama}</span>
                      {k.jabatan && <span className="block max-w-44 truncate text-[11px] text-samar">{k.jabatan}</span>}
                    </td>
                    {r.tanggal.map((t) => {
                      const h = k.hari[t];
                      return (
                        <td key={t} className={`px-0.5 py-1.5 text-center ${hariMinggu(t) ? "bg-[#FDF2F2]" : ""}`}>
                          {h ? (
                            <span
                              title={`${kode.get(h.site)?.nama ?? "Site"}${h.manual ? " (absen manual)" : ""}`}
                              className="inline-flex size-6 items-center justify-center rounded-md text-[11px] font-semibold text-white"
                              style={{ background: warna.get(h.site) ?? "#888", opacity: h.manual ? 0.6 : 1 }}
                            >
                              {kode.get(h.site)?.kode ?? "?"}
                            </span>
                          ) : null}
                        </td>
                      );
                    })}
                    {dipakai.map((s) => (
                      <td key={s.id} className="px-2 py-1.5 text-right tabular-nums text-teks">
                        {k.perSite[s.id] ?? ""}
                      </td>
                    ))}
                    <td className="px-3 py-1.5 text-right font-semibold tabular-nums text-teks">{k.total}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Bagian>
      <p className="text-[12px] text-samar">Kotak berwarna = hadir di site tersebut. Kotak pudar = absen manual dari HR. Hari Minggu diberi latar merah muda.</p>

      {hr && (
        <Bagian judul="Absen manual" keterangan="Untuk karyawan yang lupa absen, HP rusak, atau memindahkan data absen lama dari Excel. Tanggal yang sudah punya absen tidak digandakan.">
          <FormAksi
            aksi="absen_manual_buat"
            tombol="Simpan absen manual"
            berhasil="Absen manual tersimpan"
            isian={[
              { nama: "employeeId", label: "Karyawan", tipe: "pilih", wajib: true, opsi: (await semuaKaryawan(ctx)).map((k) => ({ nilai: k.id, label: k.nama })) },
              { nama: "siteId", label: "Site", tipe: "pilih", wajib: true, bawaan: siteId, opsi: r.site.map((s) => ({ nilai: s.id, label: s.nama })) },
              { nama: "dari", label: "Dari tanggal", tipe: "tanggal", wajib: true },
              { nama: "sampai", label: "Sampai tanggal", tipe: "tanggal", petunjuk: "Kosongkan bila hanya satu hari." },
              { nama: "alasan", label: "Alasan", tipe: "teks", wajib: true, lebar: "penuh" },
            ]}
          />
          {r.manual.length > 0 && (
            <div className="mt-5">
              <Tabel kepala={["Tanggal", "Karyawan", "Site", "Alasan", ""]}>
                {r.manual.map((m) => (
                  <tr key={m.id}>
                    <Sel>{m.tanggal}</Sel>
                    <Sel>{namaEmp.get(m.employee_id) ?? "Karyawan"}</Sel>
                    <Sel>
                      {kode.get(m.site_id)?.nama ?? "Site"}
                      <Sub>{kode.get(m.site_id)?.kode}</Sub>
                    </Sel>
                    <Sel>{m.alasan}</Sel>
                    <Sel>
                      <TombolAksi aksi="absen_manual_hapus" payload={{ id: m.id }} label="Hapus" varian="bahaya" tahan />
                    </Sel>
                  </tr>
                ))}
              </Tabel>
            </div>
          )}
        </Bagian>
      )}
    </div>
  );
}

async function semuaKaryawan(ctx: KonteksKantor) {
  const { data } = await ctx.admin.from("employees").select("id, nama").eq("jenis", "internal").eq("aktif", true).order("nama");
  return (data ?? []).map((e) => ({ id: e.id as string, nama: e.nama as string }));
}
