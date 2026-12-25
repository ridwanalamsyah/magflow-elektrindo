import Link from "next/link";
import { Kelola } from "@/components/kantor/kelola";
import { FormAksi, TombolAksi } from "@/components/kantor/aksi";
import { FormSandi } from "@/components/kantor/form-sandi";
import { ResetDuaLangkah } from "@/components/kantor/dua-langkah";
import { Bagian, Kepala, Kosong, Lencana, Sel, Sub, Tab, Tabel, TanpaAkses } from "@/components/kantor/ui";
import { formatTanggalPendek } from "@/lib/format";
import { LABEL_PERAN, PERAN, type Peran } from "@/lib/peran";
import { ambilBinding } from "@/lib/cloudflare/env";
import type { RingkasanBackup } from "@/lib/server/backup-db";
import { konfigLuar, type StatusLuar } from "@/lib/server/cadangan-luar";
import { konteksKantor, punyaGlobal } from "@/lib/server/kantor";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { Pulihkan, UnduhLengkap } from "@/components/kantor/cadangan";
import { BagianDrive } from "./drive";

export const dynamic = "force-dynamic";

const OBJEK_UBAH: Record<string, string> = { user_roles: "Peran", employees: "Data akun", devices: "HP terdaftar", employee_totp: "Kode masuk dua langkah", semua_tabel: "Data" };
const PERUBAHAN: Record<string, string> = {
  TOTP_AKTIF: "Kode masuk dua langkah diaktifkan",
  TOTP_RESET: "Kode masuk dua langkah direset",
  TOTP_MATI: "Kode masuk dua langkah dimatikan",
  TOTP_CADANGAN: "Masuk memakai kode cadangan",
  TOTP_CADANGAN_BARU: "Kode cadangan dibuat ulang",
  DRIVE_HUBUNG: "Google Drive disambungkan",
  DRIVE_PUTUS: "Google Drive diputus",
  DRIVE_ATUR: "Pilihan arsip Google Drive diubah",
  DRIVE_SIMPAN: "Berkas disimpan ke Google Drive",
  PULIHKAN_DATABASE: "Data dipulihkan dari cadangan",
  UNDUH_BACKUP_DATABASE: "Cadangan data diunduh",
  ADMIN_BUAT: "Akun admin dibuat",
  DIREKTUR_GANTI: "Direktur ditetapkan",
  GANTI_SANDI_SENDIRI: "Kata sandi diganti sendiri",
  TERBIT_SANDI_APLIKASI: "Kata sandi baru diterbitkan",
};
/** Kalimat riwayat perubahan dari catatan sistem. */
function namaPerubahan(aksi: string, tabel: string) {
  const o = OBJEK_UBAH[tabel] ?? "Data";
  if (aksi === "INSERT") return `${o} ditambahkan`;
  if (aksi === "UPDATE") return `${o} diubah`;
  if (aksi === "DELETE") return `${o} dihapus`;
  return PERUBAHAN[aksi] ?? aksi.replaceAll("_", " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase());
}

export default async function AksesKantor({ searchParams }: { searchParams: Promise<{ tab?: string; drive?: string }> }) {
  const ctx = await konteksKantor();
  if (!punyaGlobal(ctx, ["hr", "direktur"])) return <TanpaAkses />;
  const { tab: t, drive } = await searchParams;
  const tab = t === "klien" ? "klien" : t === "riwayat" ? "riwayat" : "karyawan";
  const direktur = punyaGlobal(ctx, ["direktur"]);
  if (t === "cadangan" && direktur) return <Cadangan ctx={ctx} hasil={drive} />;
  if (t === "gangguan" && direktur) return <Gangguan ctx={ctx} />;

  const [{ data: emp }, { data: peran }, { data: dev }, { data: proyek }, { data: audit }, { data: totp }, { data: investor }] = await Promise.all([
    ctx.sb.from("employees").select("id, nama, jabatan, email, no_hp, jenis, auth_user_id").eq("aktif", true).order("nama"),
    ctx.sb.from("user_roles").select("id, employee_id, role, project_id"),
    ctx.sb.from("devices").select("id, employee_id, nama_perangkat, alasan_pindah, status, aktif, didaftarkan").order("didaftarkan", { ascending: false }),
    ctx.sb.from("projects").select("id, kode, nama").order("kode"),
    tab === "riwayat"
      // batas-ok: riwayat perubahan terbaru
      ? ctx.sb.from("audit_log").select("id, aktor_id, aksi, tabel, data_lama, data_baru, waktu").in("tabel", ["user_roles", "employees", "devices", "semua_tabel", "employee_totp"]).order("waktu", { ascending: false }).limit(60)
      : Promise.resolve({ data: [] }),
    // Hanya status aktif (bukan rahasia) yang dibaca, lewat klien admin karena tabel ini tertutup untuk klien biasa.
    ctx.admin.from("employee_totp").select("employee_id").eq("aktif", true),
    // Akun investor diatur di Keuangan, Investor; tidak ikut daftar klien.
    ctx.admin.from("investors").select("employee_id"),
  ]);
  const totpAktif = new Set((totp ?? []).map((t) => t.employee_id as string));
  const namaProyek = new Map((proyek ?? []).map((p) => [p.id as string, `${p.kode}`]));
  const namaEmp = new Map((emp ?? []).map((e) => [e.id as string, e.nama as string]));
  /** Nama akun yang diubah, dari isi catatan perubahan. */
  const pemilik = (a: Record<string, unknown>) => {
    const isi = { ...((a.data_lama as object) ?? {}), ...((a.data_baru as object) ?? {}) } as Record<string, unknown>;
    return (isi.nama as string) ?? namaEmp.get((isi.employee_id ?? isi.employeeId ?? isi.id) as string) ?? null;
  };
  const tunggu = (dev ?? []).filter((d) => d.status === "menunggu");
  const akunInvestor = new Set((investor ?? []).map((i) => i.employee_id as string));
  const daftar = (emp ?? []).filter((e) => !akunInvestor.has(e.id as string)).filter((e) => (tab === "klien" ? e.jenis === "klien" : e.jenis === "internal"));
  const opsiPeran = PERAN.filter((r) => (tab === "klien" ? r === "klien" : r !== "klien" && (direktur || r !== "direktur")));

  return (
    <>
      <KepalaAkses tab={tab} direktur={direktur} />

      {tab !== "riwayat" && tunggu.length > 0 && tab === "karyawan" && (
        <div className="mb-5">
          <Bagian judul="Permintaan pindah HP" keterangan="Menyetujui akan menonaktifkan HP lama karyawan tersebut.">
            <ul className="divide-y divide-garis">
              {tunggu.map((d) => (
                <li key={d.id as string} className="flex flex-wrap items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div>
                    <p className="text-isi font-medium text-teks">
                      {namaEmp.get(d.employee_id as string)} · {(d.nama_perangkat as string) ?? "HP baru"}
                    </p>
                    <p className="text-label text-teks-2">{(d.alasan_pindah as string) ?? "Tanpa alasan"}</p>
                    <p className="text-[12px] text-samar">{formatTanggalPendek(d.didaftarkan as string)}</p>
                  </div>
                  <div className="flex gap-2">
                    <TombolAksi aksi="pengajuan_putuskan" payload={{ objek: "devices", id: d.id, keputusan: "disetujui" }} label="Setujui" tahan />
                    <TombolAksi aksi="pengajuan_putuskan" payload={{ objek: "devices", id: d.id, keputusan: "ditolak" }} label="Tolak" varian="bahaya" alasan={{ label: "Alasan", wajib: true }} kunciAlasan="catatan" />
                  </div>
                </li>
              ))}
            </ul>
          </Bagian>
        </div>
      )}

      {tab === "riwayat" ? (
        <Bagian rapat>
          {(audit ?? []).length === 0 ? (
            <div className="p-5">
              <Kosong>Belum ada perubahan akses.</Kosong>
            </div>
          ) : (
            <ul className="divide-y divide-garis">
              {(audit ?? []).map((a) => (
                <li key={a.id as number} className="flex justify-between gap-3 px-5 py-3 text-label">
                  <span className="text-teks">
                    {namaPerubahan(a.aksi as string, a.tabel as string)}
                    {pemilik(a) ? `: ${pemilik(a)}` : ""}
                    <span className="block text-[12px] text-samar">oleh {namaEmp.get(a.aktor_id as string) ?? "sistem"}</span>
                  </span>
                  <span className="shrink-0 text-samar tabular-nums">
                    {new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }).format(new Date(a.waktu as string))}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Bagian>
      ) : (
        <div className="space-y-5">
          <Bagian rapat>
            <div className="px-5">
              <Tabel kepala={[tab === "klien" ? "Klien" : "Karyawan", tab === "klien" ? "Proyek" : "Peran", tab === "klien" ? "Masuk portal" : "HP terdaftar", ""]} ringkas={2}>
                {daftar.map((e) => {
                  const pr = (peran ?? []).filter((r) => r.employee_id === e.id);
                  // Akun direktur hanya diatur direktur.
                  const bolehAkun = direktur || !pr.some((r) => r.role === "direktur");
                  const hp = (dev ?? []).find((d) => d.employee_id === e.id && d.aktif);
                  return (
                    <tr key={e.id as string}>
                      <Sel>
                        <span className="font-medium">{e.nama as string}</span>
                        <Sub>{[e.jabatan, e.email ?? e.no_hp].filter(Boolean).join(" · ")}</Sub>
                      </Sel>
                      <Sel>
                        {pr.length === 0 ? (
                          <span className="text-samar">Belum ada</span>
                        ) : (
                          <span className="flex flex-col items-start gap-1.5">
                            {pr.map((r) => (
                              <span key={r.id as string} className="flex flex-wrap items-center gap-2">
                                <Lencana nada="aksen">
                                  {tab === "klien" ? namaProyek.get(r.project_id as string) : LABEL_PERAN[r.role as Peran]}
                                  {tab !== "klien" && r.project_id ? ` · ${namaProyek.get(r.project_id as string)}` : ""}
                                </Lencana>
                                {(r.role !== "direktur" || direktur) && !(e.id === ctx.pegawai.id && ["hr", "direktur"].includes(r.role as string)) && <TombolAksi aksi="peran_hapus" payload={{ id: r.id }} label="Cabut" varian="bahaya" tahan />}
                              </span>
                            ))}
                          </span>
                        )}
                      </Sel>
                      <Sel>
                        {tab === "klien" ? (
                          e.auth_user_id ? <Lencana nada="baik">Aktif</Lencana> : <span className="text-samar">Belum dibuat</span>
                        ) : hp ? (
                          <>
                            {(hp.nama_perangkat as string) ?? "Terdaftar"}
                            <Sub>sejak {formatTanggalPendek(hp.didaftarkan as string)}</Sub>
                          </>
                        ) : (
                          <span className="text-samar">{e.auth_user_id ? "Belum masuk di HP" : "Belum punya akun"}</span>
                        )}
                      </Sel>
                      <Sel kanan>
                        <span className="inline-flex flex-wrap items-center gap-2 sm:flex-col sm:items-end sm:gap-1.5">
                          <Link prefetch={false} href={`/kantor/tim/${e.id}`} className="tombol tombol-kedua !min-h-9 !px-3.5 text-label">
                            Ubah data
                          </Link>
                          {tab === "klien" && !e.auth_user_id && <Kelola jenis="karyawan" id={e.id as string} label="Hapus" />}
                          {bolehAkun && <FormSandi employeeId={e.id as string} nama={e.nama as string} sudahAda={Boolean(e.auth_user_id)} />}
                          {totpAktif.has(e.id as string) && (
                            <span className="inline-flex items-center gap-2 text-[12px] text-samar">
                              2FA aktif{bolehAkun && e.id !== ctx.pegawai.id && <ResetDuaLangkah employeeId={e.id as string} nama={e.nama as string} />}
                            </span>
                          )}
                        </span>
                      </Sel>
                    </tr>
                  );
                })}
              </Tabel>
            </div>
          </Bagian>

          <Bagian judul={tab === "klien" ? "Tautkan klien ke proyek" : "Beri peran"} keterangan={tab === "klien" ? "Klien hanya melihat proyek yang ditautkan." : "Direktur, HR, dan finance berlaku untuk semua proyek. Peran lain berlaku per proyek."}>
            <FormAksi
              aksi="peran_tambah"
              tombol={tab === "klien" ? "Tautkan" : "Beri peran"}
              berhasil="Peran tersimpan"
              tetap={tab === "klien" ? { role: "klien" } : {}}
              isian={[
                { nama: "employeeId", label: tab === "klien" ? "Klien" : "Karyawan", tipe: "pilih", wajib: true, opsi: daftar.map((e) => ({ nilai: e.id as string, label: e.nama as string })) },
                ...(tab === "klien"
                  ? []
                  : [{ nama: "role", label: "Peran", tipe: "pilih" as const, wajib: true, opsi: opsiPeran.map((r) => ({ nilai: r, label: LABEL_PERAN[r] })) }]),
                {
                  nama: "projectId",
                  label: "Proyek",
                  tipe: "pilih",
                  kosongNull: true,
                  wajib: tab === "klien",
                  petunjuk: tab === "klien" ? undefined : "Kosongkan untuk direktur, HR, dan finance.",
                  opsi: (proyek ?? []).map((p) => ({ nilai: p.id as string, label: `${p.kode} · ${p.nama}` })),
                },
              ]}
            />
          </Bagian>

          {tab === "karyawan" && direktur && (
            <Bagian judul="Buat akun admin" keterangan="Akun pengelola terpisah dengan akses penuh seperti direktur. Tidak masuk daftar gaji. Saat pertama masuk, pemiliknya diminta memasang kode dua langkah.">
              <FormAksi
                aksi="admin_buat"
                bisaTutup="Buat akun admin"
                tombol="Tahan untuk membuat akun"
                tahan
                berhasil="Akun admin dibuat. Sudah bisa dipakai masuk."
                isian={[
                  { nama: "nama", label: "Nama", wajib: true, bawaan: "Admin Magflow" },
                  { nama: "email", label: "Email untuk masuk", tipe: "email", wajib: true, petunjuk: "Belum dipakai akun lain di sini." },
                  { nama: "noHp", label: "Nomor HP", tipe: "hp", wajib: true },
                  { nama: "sandi", label: "Kata sandi", wajib: true, petunjuk: "Minimal 10 karakter, berisi huruf dan angka. Catat, karena tidak ditampilkan lagi." },
                ]}
              />
            </Bagian>
          )}

          {tab === "karyawan" && direktur && (
            <Bagian judul="Ganti atau tambah direktur" keterangan="Direktur adalah admin: bisa membuka semua menu, menyetujui semua pengajuan, dan mengubah semua akun, tanpa lewat HR.">
              <FormAksi
                aksi="direktur_ganti"
                bisaTutup="Tetapkan direktur"
                tombol="Tahan untuk menetapkan"
                tahan
                berhasil="Direktur ditetapkan"
                isian={[
                  {
                    nama: "employeeId",
                    label: "Karyawan yang menjadi direktur",
                    tipe: "pilih",
                    wajib: true,
                    petunjuk: "Hanya yang sudah punya kata sandi.",
                    opsi: daftar.filter((e) => e.auth_user_id && e.id !== ctx.pegawai.id).map((e) => ({ nilai: e.id as string, label: e.nama as string })),
                  },
                  { nama: "lepas", label: "Peran saya", tipe: "centang", petunjuk: "Lepas peran direktur dari akun saya. Kosongkan bila keduanya tetap direktur." },
                ]}
              />
            </Bagian>
          )}

          {tab === "klien" && (
            <Bagian judul="Akun klien baru" keterangan="Klien masuk portal dengan email dan kata sandi.">
              <FormAksi
                aksi="karyawan_tambah"
                tetap={{ jenis: "klien", statusKontrak: "eksternal" }}
                bisaTutup="Tambah akun klien"
                tombol="Simpan"
                berhasil="Akun klien tersimpan. Tautkan ke proyek lalu buat kata sandinya"
                isian={[
                  { nama: "nama", label: "Nama dan perusahaan", wajib: true, petunjuk: "Contoh: Bu Lestari · PT Garmen Cikarang" },
                  { nama: "email", label: "Email", tipe: "email", wajib: true },
                  { nama: "noHp", label: "Nomor HP", tipe: "hp", wajib: true },
                  { nama: "jabatan", label: "Jabatan" },
                ]}
              />
            </Bagian>
          )}
        </div>
      )}
    </>
  );
}

function KepalaAkses({ tab, direktur }: { tab: string; direktur: boolean }) {
  return (
    <>
      <Kepala judul="Akun dan akses" keterangan="Kata sandi, HP terdaftar, dan peran setiap akun. Semua perubahan tercatat." />
      <Tab
        aktif={tab}
        item={[
          { id: "karyawan", label: "Karyawan", href: "/kantor/akses" },
          { id: "klien", label: "Klien", href: "/kantor/akses?tab=klien" },
          { id: "riwayat", label: "Riwayat perubahan", href: "/kantor/akses?tab=riwayat" },
          ...(direktur ? [{ id: "cadangan", label: "Cadangan data", href: "/kantor/akses?tab=cadangan" }, { id: "gangguan", label: "Gangguan", href: "/kantor/akses?tab=gangguan" }] : []),
        ]}
      />
    </>
  );
}

async function bacaJson<T>(kunci: string): Promise<T | null> {
  try {
    const { media } = await ambilBinding();
    const o = await media.get(kunci);
    return o ? (JSON.parse(new TextDecoder().decode(await o.arrayBuffer())) as T) : null;
  } catch {
    return null;
  }
}

const waktuWib = (iso: string) => `${formatTanggalPendek(iso)}, ${new Date(iso).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" })} WIB`;

async function Cadangan({ ctx, hasil }: { ctx: Awaited<ReturnType<typeof konteksKantor>>; hasil?: string }) {
  const { env } = await getCloudflareContext({ async: true });
  const luarAktif = Boolean(konfigLuar(env as unknown as Record<string, unknown>));
  const [akhir, luar] = await Promise.all([bacaJson<RingkasanBackup>("backup/terakhir.json"), luarAktif ? bacaJson<StatusLuar>("backup/luar.json") : null]);
  const umurJam = akhir ? (Date.now() - Date.parse(akhir.dibuatPada)) / 3600_000 : Infinity;
  return (
    <>
      <KepalaAkses tab="cadangan" direktur />
      <div className="space-y-5">
        <BagianDrive ctx={ctx} hasil={hasil} />
        <Bagian judul="Cadangan otomatis" keterangan="Database dicadangkan tiap hari pukul 10.15 WIB dan disimpan 14 hari.">
          <dl className="grid gap-x-10 gap-y-4 sm:grid-cols-2">
            <div>
              <dt className="text-label text-samar">Terakhir</dt>
              <dd className={`text-isi ${umurJam > 36 ? "text-bahaya" : "text-teks"}`}>{akhir ? waktuWib(akhir.dibuatPada) : "Belum pernah berjalan"}</dd>
              {akhir && <dd className="text-label text-teks-2">{akhir.jumlahBaris.toLocaleString("id-ID")} baris dalam {akhir.jumlahTabel} tabel</dd>}
            </div>
            <div>
              <dt className="text-label text-samar">Salinan di penyimpanan luar</dt>
              {!luarAktif ? (
                <dd className="text-isi text-teks">Belum diatur. Unduh cadangan lengkap seminggu sekali sebagai gantinya.</dd>
              ) : !luar ? (
                <dd className="text-isi text-teks">Aktif, menunggu giliran pertama (tiap jam).</dd>
              ) : luar.ok ? (
                <>
                  <dd className="text-isi text-teks">{waktuWib(luar.waktu)}</dd>
                  <dd className="text-label text-teks-2">
                    {luar.tersalin.toLocaleString("id-ID")} foto tersalin{luar.tersisa ? `, ${luar.tersisa.toLocaleString("id-ID")} menunggu giliran` : ""}
                  </dd>
                </>
              ) : (
                <dd className="text-isi text-bahaya">Gagal pada {waktuWib(luar.waktu)}. {luar.pesan}</dd>
              )}
            </div>
          </dl>
        </Bagian>
        <Bagian judul="Unduh sendiri" keterangan="Satu ZIP berisi database, foto, dan dokumen. Simpan juga di flashdisk, bukan hanya di komputer kantor.">
          <UnduhLengkap />
        </Bagian>
        <Bagian judul="Pulihkan dari cadangan" keterangan="Pakai hanya bila data hilang atau rusak. Isi panel kembali seperti saat cadangan dibuat.">
          <Pulihkan />
        </Bagian>
      </div>
    </>
  );
}

const NAMA_SUMBER: Record<string, string> = { situs: "Situs", panel: "Panel Kantor", portal: "Portal Klien", server: "Server", aplikasi: "Aplikasi Android" };

/** Galat yang tercatat otomatis dari situs, panel, portal, server, dan aplikasi. */
async function Gangguan({ ctx }: { ctx: Awaited<ReturnType<typeof konteksKantor>> }) {
  const { data } = await ctx.sb.from("galat_log").select("kunci, sumber, pesan, lokasi, rincian, versi, jumlah, pertama, terakhir").eq("selesai", false).order("terakhir", { ascending: false });
  const daftar = (data ?? []) as Record<string, string | number>[];
  return (
    <>
      <KepalaAkses tab="gangguan" direktur />
      <Bagian judul="Gangguan yang tercatat" keterangan="Kesalahan di situs, panel, portal, server, dan aplikasi masuk ke sini sendiri. Email, nomor, dan isi data tidak ikut tersimpan.">
        {daftar.length === 0 ? (
          <Kosong>Tidak ada gangguan yang perlu diperiksa.</Kosong>
        ) : (
          <ul className="divide-y divide-garis">
            {daftar.map((g) => (
              <li key={g.kunci} className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 py-4 first:pt-0 last:pb-0">
                <div className="min-w-0 flex-1 basis-72">
                  <p className="text-label text-teks-2">
                    {NAMA_SUMBER[g.sumber] ?? g.sumber}
                    {g.lokasi ? ` · ${g.lokasi}` : ""}
                    {g.versi ? ` · versi ${g.versi}` : ""}
                  </p>
                  <p className="mt-0.5 text-isi font-medium break-words text-teks">{g.pesan}</p>
                  <p className="mt-0.5 text-[12px] text-samar">
                    {Number(g.jumlah) === 1 ? "1 kali" : `${Number(g.jumlah).toLocaleString("id-ID")} kali sejak ${waktuWib(String(g.pertama))}`}, terakhir {waktuWib(String(g.terakhir))}
                  </p>
                  {g.rincian && (
                    <details className="mt-2">
                      <summary className="cursor-pointer text-label text-aksen">Rincian teknis</summary>
                      <pre className="mt-2 max-h-56 overflow-auto rounded-lg bg-latar p-3 text-[12px] leading-relaxed whitespace-pre-wrap text-teks-2">{g.rincian}</pre>
                    </details>
                  )}
                </div>
                <TombolAksi aksi="galat_selesai" payload={{ kunci: g.kunci }} label="Selesai" />
              </li>
            ))}
          </ul>
        )}
      </Bagian>
    </>
  );
}
