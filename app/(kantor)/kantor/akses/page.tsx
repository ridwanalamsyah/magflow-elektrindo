import { FormAksi, TombolAksi } from "@/components/kantor/aksi";
import { FormSandi } from "@/components/kantor/form-sandi";
import { ResetDuaLangkah } from "@/components/kantor/dua-langkah";
import { Bagian, Kepala, Kosong, Lencana, Sel, Sub, Tab, Tabel, TanpaAkses } from "@/components/kantor/ui";
import { formatTanggalPendek } from "@/lib/format";
import { LABEL_PERAN, PERAN, type Peran } from "@/lib/peran";
import { konteksKantor, punyaGlobal } from "@/lib/server/kantor";

export const dynamic = "force-dynamic";

export default async function AksesKantor({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const ctx = await konteksKantor();
  if (!punyaGlobal(ctx, ["hr", "direktur"])) return <TanpaAkses />;
  const { tab: t } = await searchParams;
  const tab = t === "klien" ? "klien" : t === "riwayat" ? "riwayat" : "karyawan";
  const direktur = punyaGlobal(ctx, ["direktur"]);

  const [{ data: emp }, { data: peran }, { data: dev }, { data: proyek }, { data: audit }, { data: totp }] = await Promise.all([
    ctx.sb.from("employees").select("id, nama, jabatan, email, no_hp, jenis, auth_user_id").eq("aktif", true).order("nama"),
    ctx.sb.from("user_roles").select("id, employee_id, role, project_id"),
    ctx.sb.from("devices").select("id, employee_id, nama_perangkat, alasan_pindah, status, aktif, didaftarkan").order("didaftarkan", { ascending: false }),
    ctx.sb.from("projects").select("id, kode, nama").order("kode"),
    tab === "riwayat"
      ? ctx.sb.from("audit_log").select("id, aktor_id, aksi, tabel, waktu").in("tabel", ["user_roles", "employees", "devices", "semua_tabel", "employee_totp"]).order("waktu", { ascending: false }).limit(60)
      : Promise.resolve({ data: [] }),
    // Hanya status aktif (bukan rahasia) yang dibaca, lewat klien admin karena tabel ini tertutup untuk klien biasa.
    ctx.admin.from("employee_totp").select("employee_id").eq("aktif", true),
  ]);
  const totpAktif = new Set((totp ?? []).map((t) => t.employee_id as string));
  const namaProyek = new Map((proyek ?? []).map((p) => [p.id as string, `${p.kode}`]));
  const namaEmp = new Map((emp ?? []).map((e) => [e.id as string, e.nama as string]));
  const tunggu = (dev ?? []).filter((d) => d.status === "menunggu");
  const daftar = (emp ?? []).filter((e) => (tab === "klien" ? e.jenis === "klien" : e.jenis === "internal"));
  const opsiPeran = PERAN.filter((r) => (tab === "klien" ? r === "klien" : r !== "klien" && (direktur || r !== "direktur")));

  return (
    <>
      <Kepala
        judul="Akun dan akses"
        keterangan="Kata sandi, HP terdaftar, dan peran setiap akun. Semua perubahan tercatat."
        aksi={
          direktur ? (
            <a href="/api/kantor/backup" download className="tombol tombol-kedua !min-h-10 text-label">
              Unduh backup database
            </a>
          ) : undefined
        }
      />
      <Tab
        aktif={tab}
        item={[
          { id: "karyawan", label: "Karyawan", href: "/kantor/akses" },
          { id: "klien", label: "Klien", href: "/kantor/akses?tab=klien" },
          { id: "riwayat", label: "Riwayat perubahan", href: "/kantor/akses?tab=riwayat" },
        ]}
      />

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
                    {String(a.aksi).replaceAll("_", " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase())}
                    <span className="text-samar"> · {namaEmp.get(a.aktor_id as string) ?? "Sistem"}</span>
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
            <div className="px-5 pt-2">
              <Tabel kepala={[tab === "klien" ? "Klien" : "Karyawan", tab === "klien" ? "Proyek" : "Peran", tab === "klien" ? "Masuk portal" : "HP terdaftar", ""]}>
                {daftar.map((e) => {
                  const pr = (peran ?? []).filter((r) => r.employee_id === e.id);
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
                        <span className="inline-flex flex-col items-end gap-1.5">
                          <FormSandi employeeId={e.id as string} nama={e.nama as string} sudahAda={Boolean(e.auth_user_id)} />
                          {totpAktif.has(e.id as string) && (
                            <span className="inline-flex items-center gap-2 text-[12px] text-samar">
                              2FA aktif{e.id !== ctx.pegawai.id && <ResetDuaLangkah employeeId={e.id as string} nama={e.nama as string} />}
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
