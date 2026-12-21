import Link from "next/link";
import { FormAksi, TombolAksi } from "@/components/kantor/aksi";
import { Bagian, Kepala, Kosong, Lencana, Sel, Sub, Tabel } from "@/components/kantor/ui";
import { TombolUnduh } from "@/components/kantor/unduh";
import { formatRupiah, formatTanggalPendek } from "@/lib/format";
import { proyekSaya, punya, punyaGlobal, type konteksKantor } from "@/lib/server/kantor";

type Ctx = Awaited<ReturnType<typeof konteksKantor>>;
type R = Record<string, unknown>;
type N = "netral" | "baik" | "peringatan" | "bahaya" | "aksen";
const rel = (v: unknown) => ((Array.isArray(v) ? v[0] : v) ?? null) as R | null;
const hariIni = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());

async function opsiKaryawan(ctx: Ctx) {
  const { data } = await ctx.sb.from("employees").select("id, nama, jabatan").eq("jenis", "internal").eq("aktif", true).order("nama");
  return (data ?? []).map((e) => ({ nilai: e.id as string, label: `${e.nama as string}${e.jabatan ? ` · ${e.jabatan as string}` : ""}` }));
}

/** Tab navigasi kecil di atas halaman SDM. */
export function TabSdm({ aktif }: { aktif: string }) {
  const item = [
    { id: "karyawan", label: "Karyawan", href: "/kantor/tim" },
    { id: "pelatihan", label: "Pelatihan", href: "/kantor/tim?tab=pelatihan" },
    { id: "kinerja", label: "Penilaian kinerja", href: "/kantor/tim?tab=kinerja" },
    { id: "pengumuman", label: "Pengumuman", href: "/kantor/tim?tab=pengumuman" },
  ];
  return (
    <div className="mb-5 flex flex-wrap gap-2 text-label">
      {item.map((t) => (
        <Link key={t.id} prefetch={false} href={t.href} className={`rounded-[8px] border px-3.5 py-1.5 transition-colors ${aktif === t.id ? "border-aksen bg-aksen/10 font-medium text-aksen" : "border-garis bg-kartu text-teks-2 hover:border-aksen/40"}`}>
          {t.label}
        </Link>
      ))}
    </div>
  );
}

const STATUS_LATIH: Record<string, readonly [string, N]> = {
  direncanakan: ["Direncanakan", "peringatan"],
  terjadwal: ["Terjadwal", "aksen"],
  selesai: ["Selesai", "baik"],
  batal: ["Batal", "netral"],
};

export async function Pelatihan({ ctx }: { ctx: Ctx }) {
  const kelola = punya(ctx, ["hr", "hse", "direktur"]);
  const [{ data }, karyawan] = await Promise.all([
    ctx.sb.from("trainings").select("id, employee_id, judul, jadwal, penyelenggara, biaya, sumber, status, certificate_id, created_at, employees(nama, jabatan)").order("created_at", { ascending: false }).limit(200),
    kelola ? opsiKaryawan(ctx) : Promise.resolve([]),
  ]);
  const rows = (data ?? []) as R[];
  const aktif = rows.filter((r) => r.status === "direncanakan" || r.status === "terjadwal");
  const lalu = rows.filter((r) => r.status === "selesai" || r.status === "batal");
  const total = rows.filter((r) => r.status !== "batal").reduce((a, r) => a + Number(r.biaya ?? 0), 0);

  const tabel = (daftar: R[]) => (
    <Tabel kepala={["Karyawan", "Pelatihan", "Jadwal", "Biaya", "Status", ""]} kanan={[3]}>
      {daftar.map((r) => {
        const [l, n] = STATUS_LATIH[r.status as string] ?? [String(r.status), "netral"];
        const e = rel(r.employees);
        return (
          <tr key={r.id as string}>
            <Sel>
              <Link href={`/kantor/tim/${r.employee_id as string}`} className="font-medium hover:text-aksen hover:underline">
                {(e?.nama as string) ?? "-"}
              </Link>
              <Sub>{(e?.jabatan as string) ?? ""}</Sub>
            </Sel>
            <Sel>
              {r.judul as string}
              <Sub>{[r.penyelenggara, r.sumber === "otomatis" ? "dibuat otomatis: sertifikat hampir habis" : null].filter(Boolean).join(" · ")}</Sub>
            </Sel>
            <Sel>{r.jadwal ? formatTanggalPendek(r.jadwal as string) : <span className="text-samar">Belum dijadwalkan</span>}</Sel>
            <Sel kanan>{Number(r.biaya) ? formatRupiah(Number(r.biaya)) : "–"}</Sel>
            <Sel>
              <Lencana nada={n}>{l}</Lencana>
            </Sel>
            <Sel kanan>
              {kelola && (r.status === "direncanakan" || r.status === "terjadwal") && (
                <span className="inline-flex flex-wrap justify-end gap-2">
                  <TombolAksi aksi="pelatihan_status" payload={{ id: r.id, status: "terjadwal" }} label={r.jadwal ? "Ubah jadwal" : "Jadwalkan"} alasan={{ label: "Tanggal pelatihan", wajib: true, tipe: "tanggal" }} kunciAlasan="jadwal" />
                  <TombolAksi aksi="pelatihan_status" payload={{ id: r.id, status: "selesai" }} label="Selesai" />
                  <TombolAksi aksi="pelatihan_status" payload={{ id: r.id, status: "batal" }} label="Batal" varian="bahaya" tahan />
                </span>
              )}
            </Sel>
          </tr>
        );
      })}
    </Tabel>
  );

  return (
    <>
      <Kepala
        judul="Pelatihan"
        keterangan={`Rencana dan riwayat pelatihan karyawan. Sertifikat yang habis dalam 30 hari otomatis dibuatkan rencana pelatihan setiap pagi. Total biaya tercatat ${formatRupiah(total)}.`}
        aksi={<TombolUnduh href="/api/kantor/ekspor/pelatihan" />}
      />
      <TabSdm aktif="pelatihan" />
      <div className="space-y-5">
        <Bagian judul={`Perlu ditindaklanjuti (${aktif.length})`} keterangan="Jadwalkan, lalu tandai selesai. Setelah selesai, perbarui sertifikatnya di halaman karyawan." rapat={aktif.length > 0}>
          {aktif.length === 0 ? <Kosong>Tidak ada pelatihan yang menunggu.</Kosong> : <div className="px-5 pt-2">{tabel(aktif)}</div>}
        </Bagian>
        {kelola && (
          <Bagian judul="Rencanakan pelatihan">
            <FormAksi
              aksi="pelatihan_buat"
              bisaTutup="Tambah rencana pelatihan"
              tombol="Simpan pelatihan"
              berhasil="Pelatihan tersimpan"
              isian={[
                { nama: "employeeId", label: "Karyawan", tipe: "pilih", wajib: true, opsi: karyawan },
                { nama: "judul", label: "Nama pelatihan / sertifikasi", wajib: true, petunjuk: "Mis. AK3 Listrik, K3 Ketinggian, Operator CPC 100" },
                { nama: "jadwal", label: "Tanggal", tipe: "tanggal", petunjuk: "Kosongkan bila belum pasti" },
                { nama: "penyelenggara", label: "Penyelenggara" },
                { nama: "biaya", label: "Biaya", tipe: "rupiah" },
              ]}
            />
          </Bagian>
        )}
        <Bagian judul={`Riwayat (${lalu.length})`} rapat={lalu.length > 0}>
          {lalu.length === 0 ? <Kosong>Belum ada pelatihan yang selesai.</Kosong> : <div className="px-5 pt-2">{tabel(lalu)}</div>}
        </Bagian>
      </div>
    </>
  );
}

const ASPEK = [
  ["teknis", "Teknis"],
  ["k3", "K3"],
  ["disiplin", "Disiplin"],
  ["kerjasama", "Kerja sama"],
] as const;

function periodeKini() {
  const [y, m] = hariIni().split("-").map(Number);
  return `${y}-${m <= 6 ? "H1" : "H2"}`;
}

export async function Kinerja({ ctx, periode }: { ctx: Ctx; periode?: string }) {
  const p = periode && /^\d{4}-(H1|H2|Q[1-4])$/.test(periode) ? periode : periodeKini();
  const nilai = punyaGlobal(ctx, ["hr", "direktur"]) || punya(ctx, ["pm"]);
  const [{ data }, karyawan, { data: penilai }] = await Promise.all([
    ctx.sb.from("performance_reviews").select("id, employee_id, periode, penilai_id, teknis, k3, disiplin, kerjasama, catatan, created_at, employees(nama, jabatan)").eq("periode", p).order("created_at", { ascending: false }),
    nilai ? opsiKaryawan(ctx) : Promise.resolve([]),
    ctx.admin.from("employees").select("id, nama"),
  ]);
  const namaPenilai = new Map((penilai ?? []).map((e) => [e.id as string, e.nama as string]));
  const rows = ((data ?? []) as R[])
    .map((r): R & { rata: number } => ({ ...r, rata: ASPEK.reduce((a, [k]) => a + Number(r[k]), 0) / ASPEK.length }))
    .sort((a, b) => b.rata - a.rata);
  const [th] = p.split("-");
  const pilihan = [`${th}-H1`, `${th}-H2`, `${Number(th) - 1}-H2`, `${Number(th) - 1}-H1`];
  const sudah = new Set(rows.map((r) => r.employee_id as string));
  const belum = karyawan.filter((k) => !sudah.has(k.nilai) && k.nilai !== ctx.pegawai.id);

  return (
    <>
      <Kepala judul="Penilaian kinerja" keterangan="Skor 1–5 per aspek, satu penilaian per karyawan per semester. Menyimpan ulang di periode yang sama memperbarui nilainya." aksi={<TombolUnduh href={`/api/kantor/ekspor/kinerja?periode=${p}`} />} />
      <TabSdm aktif="kinerja" />
      <div className="mb-4 flex flex-wrap gap-2 text-label">
        {pilihan.map((x) => (
          <Link key={x} prefetch={false} href={`/kantor/tim?tab=kinerja&periode=${x}`} className={`rounded-[6px] border px-3 py-1 ${x === p ? "border-aksen bg-aksen/10 text-aksen" : "border-garis text-teks-2"}`}>
            {x.replace("-H1", " semester 1").replace("-H2", " semester 2")}
          </Link>
        ))}
      </div>
      <div className="space-y-5">
        <Bagian judul={`Hasil ${p}`} keterangan={nilai ? `${rows.length} dinilai · ${belum.length} karyawan belum dinilai` : "Penilaian Anda di periode ini."} rapat={rows.length > 0}>
          {rows.length === 0 ? (
            <Kosong>Belum ada penilaian di periode ini.</Kosong>
          ) : (
            <div className="px-5 pt-2">
              <Tabel kepala={["Karyawan", ...ASPEK.map(([, l]) => l), "Rata-rata", "Penilai"]} kanan={[1, 2, 3, 4, 5]}>
                {rows.map((r) => {
                  const e = rel(r.employees);
                  return (
                    <tr key={r.id as string}>
                      <Sel>
                        <Link href={`/kantor/tim/${r.employee_id as string}`} className="font-medium hover:text-aksen hover:underline">
                          {(e?.nama as string) ?? "-"}
                        </Link>
                        {r.catatan ? <Sub>{r.catatan as string}</Sub> : <Sub>{(e?.jabatan as string) ?? ""}</Sub>}
                      </Sel>
                      {ASPEK.map(([k]) => (
                        <Sel key={k} kanan>
                          <span className={Number(r[k]) <= 2 ? "font-medium text-bahaya" : Number(r[k]) >= 4 ? "text-baik" : ""}>{r[k] as number}</span>
                        </Sel>
                      ))}
                      <Sel kanan>
                        <Lencana nada={r.rata >= 4 ? "baik" : r.rata >= 3 ? "aksen" : "peringatan"}>{r.rata.toFixed(1)}</Lencana>
                      </Sel>
                      <Sel>{namaPenilai.get(r.penilai_id as string) ?? "-"}</Sel>
                    </tr>
                  );
                })}
              </Tabel>
            </div>
          )}
        </Bagian>
        {nilai && (
          <Bagian judul="Beri penilaian" keterangan="1 = jauh di bawah harapan, 3 = sesuai harapan, 5 = luar biasa.">
            <FormAksi
              aksi="kinerja_simpan"
              tetap={{ periode: p }}
              bisaTutup="Nilai karyawan"
              tombol="Simpan penilaian"
              berhasil="Penilaian tersimpan"
              isian={[
                { nama: "employeeId", label: "Karyawan", tipe: "pilih", wajib: true, opsi: belum.length ? belum : karyawan.filter((k) => k.nilai !== ctx.pegawai.id) },
                ...ASPEK.map(([k, l]) => ({
                  nama: k,
                  label: l,
                  tipe: "pilih" as const,
                  wajib: true,
                  bawaan: "3",
                  lebar: "setengah" as const,
                  opsi: [
                    { nilai: "1", label: "1 · Jauh di bawah" },
                    { nilai: "2", label: "2 · Di bawah" },
                    { nilai: "3", label: "3 · Sesuai" },
                    { nilai: "4", label: "4 · Di atas" },
                    { nilai: "5", label: "5 · Luar biasa" },
                  ],
                })),
                { nama: "catatan", label: "Catatan untuk karyawan", tipe: "panjang" },
              ]}
            />
          </Bagian>
        )}
      </div>
    </>
  );
}

export async function Pengumuman({ ctx }: { ctx: Ctx }) {
  const boleh = punya(ctx, ["hr", "hse", "pm", "direktur"]);
  const ids = proyekSaya(ctx);
  let pq = ctx.sb.from("projects").select("id, kode, nama").in("status", ["rencana", "berjalan"]).order("kode");
  if (ids) pq = pq.in("id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]);
  const [{ data }, { data: proyek }, { data: emp }] = await Promise.all([
    ctx.sb.from("announcements").select("id, judul, isi, penting, project_id, sampai, dibuat_oleh, created_at, projects(kode, nama)").order("created_at", { ascending: false }).limit(60),
    pq,
    ctx.admin.from("employees").select("id, nama"),
  ]);
  const nama = new Map((emp ?? []).map((e) => [e.id as string, e.nama as string]));
  const kini = hariIni();
  const rows = (data ?? []) as R[];
  const berlaku = rows.filter((r) => !r.sampai || (r.sampai as string) >= kini);
  const lewat = rows.filter((r) => r.sampai && (r.sampai as string) < kini);

  const kartu = (r: R, redup = false) => {
    const p = rel(r.projects);
    return (
      <li key={r.id as string} className={`rounded-xl border p-4 ${r.penting ? "border-bahaya/25 bg-[#FEF2F2]/60" : "border-garis bg-kartu"} ${redup ? "opacity-60" : ""}`}>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="font-medium text-teks">
              {r.penting ? <span className="mr-2 text-bahaya">Penting ·</span> : null}
              {r.judul as string}
            </p>
            <p className="mt-0.5 text-[12px] text-samar">
              {nama.get(r.dibuat_oleh as string) ?? "-"} · {formatTanggalPendek(String(r.created_at).slice(0, 10))} · {p ? `Tim ${p.kode as string}` : "Semua karyawan"}
              {r.sampai ? ` · tampil s.d. ${formatTanggalPendek(r.sampai as string)}` : ""}
            </p>
          </div>
          {boleh && <TombolAksi aksi="pengumuman_hapus" payload={{ id: r.id }} label="Hapus" varian="bahaya" tahan />}
        </div>
        <p className="mt-2 text-isi whitespace-pre-line text-teks-2">{r.isi as string}</p>
      </li>
    );
  };

  return (
    <>
      <Kepala judul="Pengumuman" keterangan="Tampil di beranda aplikasi Android karyawan dan di panel. Pengumuman penting juga dikirim sebagai notifikasi." />
      <TabSdm aktif="pengumuman" />
      <div className="space-y-5">
        {boleh && (
          <Bagian judul="Buat pengumuman">
            <FormAksi
              aksi="pengumuman_buat"
              bisaTutup="Tulis pengumuman"
              tombol="Terbitkan"
              berhasil="Pengumuman terbit"
              isian={[
                { nama: "judul", label: "Judul", wajib: true, petunjuk: "Mis. Libur nasional 25 Desember, Safety talk wajib Senin" },
                { nama: "isi", label: "Isi pengumuman", tipe: "panjang", wajib: true },
                { nama: "projectId", label: "Untuk", tipe: "pilih", kosongNull: true, opsi: [{ nilai: "", label: "Semua karyawan" }, ...(proyek ?? []).map((x) => ({ nilai: x.id as string, label: `Tim proyek ${x.kode as string} · ${x.nama as string}` }))] },
                { nama: "sampai", label: "Tampil sampai", tipe: "tanggal", petunjuk: "Kosongkan agar tampil terus" },
                { nama: "penting", label: "Penting: kirim notifikasi ke HP", tipe: "centang" },
              ]}
            />
          </Bagian>
        )}
        <Bagian judul={`Sedang tampil (${berlaku.length})`}>
          {berlaku.length === 0 ? <Kosong>Belum ada pengumuman.</Kosong> : <ul className="space-y-3">{berlaku.map((r) => kartu(r))}</ul>}
        </Bagian>
        {lewat.length > 0 && (
          <Bagian judul="Sudah berakhir">
            <ul className="space-y-3">{lewat.map((r) => kartu(r, true))}</ul>
          </Bagian>
        )}
      </div>
    </>
  );
}
