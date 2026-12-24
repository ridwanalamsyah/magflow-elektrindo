import Link from "next/link";
import { notFound } from "next/navigation";
import { FormAksi, TombolAksi } from "@/components/kantor/aksi";
import { FormSertifikat } from "@/components/kantor/form-sertifikat";
import { Bagian, Kepala, Kosong, Lencana, Sel, Sub, Tabel, TanpaAkses } from "@/components/kantor/ui";
import { PROGRAM_TK, programTkSah } from "@/lib/bpjs";
import { formatTanggalPendek } from "@/lib/format";
import { LABEL_PERAN, type Peran } from "@/lib/peran";
import { bolehBukaKaryawan, bolehBukaProyek, konteksKantor, punya, punyaGlobal } from "@/lib/server/kantor";

export const dynamic = "force-dynamic";

const KONTRAK: Record<string, string> = { tetap: "Tetap", pkwt: "PKWT", harian: "Harian", eksternal: "Eksternal" };

export default async function DetailKaryawan({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await konteksKantor();
  if (!bolehBukaKaryawan(ctx)) return <TanpaAkses />;
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const kelolaData = punyaGlobal(ctx, ["hr", "direktur"]);
  const kelolaSertifikat = punya(ctx, ["hr", "hse", "direktur"]);

  const { data: e } = await ctx.sb
    .from("employees")
    .select("id, nik, nama, jabatan, no_hp, email, status_kontrak, mulai_kerja, kontrak_mulai, kontrak_sampai, berhenti, bpjs_tk, bpjs_kes, rekening, sisa_cuti, aktif, auth_user_id, jenis")
    .eq("id", id)
    .maybeSingle();
  if (!e) notFound();
  const klien = e.jenis === "klien";
  if (klien && !kelolaData) notFound();
  const [{ data: sert }, { data: tugas }, { data: peran }, { data: bpjs }] = await Promise.all([
    ctx.sb.from("certificates").select("id, jenis, nomor, berlaku_sampai, file_url").eq("employee_id", id).order("berlaku_sampai"),
    ctx.sb.from("assignments").select("id, tanggal_mulai, sites(nama, project_id, projects(kode, nama))").eq("employee_id", id).is("tanggal_selesai", null),
    ctx.sb.from("user_roles").select("role, project_id").eq("employee_id", id),
    kelolaData ? ctx.admin.from("bpjs_peserta").select("tk_program, kes").eq("employee_id", id).maybeSingle() : { data: null },
  ]);
  const hariIni = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
  const batas = new Date(Date.now() + 7 * 3_600_000 + 30 * 86_400_000).toISOString().slice(0, 10);
  const statusSert = (t: string | null): [string, "baik" | "peringatan" | "bahaya" | "netral"] =>
    !t ? ["Tanpa batas", "netral"] : t < hariIni ? ["Habis", "bahaya"] : t <= batas ? ["Segera habis", "peringatan"] : ["Berlaku", "baik"];

  type Tugas = { id: string; tanggal_mulai: string; sites: { nama: string; project_id: string; projects: { kode: string; nama: string } | null } | null };
  const daftarTugas = (tugas ?? []) as unknown as Tugas[];

  return (
    <>
      <Kepala
        judul={e.nama as string}
        keterangan={
          <>
            {[e.jabatan, KONTRAK[e.status_kontrak as string], e.nik].filter(Boolean).join(" · ")}
            {!e.aktif && " · Nonaktif"}
          </>
        }
        aksi={
          <Link href={klien ? "/kantor/akses?tab=klien" : punya(ctx, ["pm", "hr", "direktur"]) ? "/kantor/tim" : "/kantor/dokumen?tab=sertifikat"} className="tombol tombol-kedua !min-h-9 !px-3.5 text-label">
            Kembali ke daftar
          </Link>
        }
      />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-5">
          {!klien && (
          <Bagian
            rapat
            judul="Sertifikat"
            keterangan="Sertifikat AK3 yang habis memblokir penugasan ke site. Yang habis dalam 30 hari ditandai."
          >
            {(sert ?? []).length === 0 ? (
              <div className="px-5 pb-5">
                <Kosong>Belum ada sertifikat.</Kosong>
              </div>
            ) : (
              <div className="px-5">
                <Tabel kepala={["Sertifikat", "Berlaku sampai", "Status", ""]}>
                  {(sert ?? []).map((c) => {
                    const [l, n] = statusSert(c.berlaku_sampai as string | null);
                    return (
                      <tr key={c.id as string} data-baris>
                        <Sel>
                          <span className="font-medium">{c.jenis as string}</span>
                          <Sub>{(c.nomor as string) || "Tanpa nomor"}</Sub>
                        </Sel>
                        <Sel>{c.berlaku_sampai ? formatTanggalPendek(c.berlaku_sampai as string) : "–"}</Sel>
                        <Sel>
                          <Lencana nada={n}>{l}</Lencana>
                        </Sel>
                        <Sel kanan>
                          <span className="inline-flex flex-wrap items-center justify-end gap-2">
                            {c.file_url ? (
                              <a
                                href={`/api/kantor/berkas?path=${encodeURIComponent(c.file_url as string)}`}
                                target="_blank"
                                rel="noreferrer"
                                className="text-label font-medium text-aksen hover:underline"
                              >
                                Buka berkas
                              </a>
                            ) : (
                              <span className="text-[12px] text-samar">Belum ada berkas</span>
                            )}
                            {kelolaSertifikat && (
                              <>
                                <FormSertifikat
                                  employeeId={id}
                                  label="Ubah"
                                  awal={{
                                    id: c.id as string,
                                    jenis: c.jenis as string,
                                    nomor: (c.nomor as string) ?? null,
                                    berlakuSampai: (c.berlaku_sampai as string) ?? null,
                                    adaBerkas: Boolean(c.file_url),
                                  }}
                                />
                                <TombolAksi aksi="sertifikat_hapus" payload={{ id: c.id }} label="Hapus" varian="bahaya" tahan />
                              </>
                            )}
                          </span>
                        </Sel>
                      </tr>
                    );
                  })}
                </Tabel>
              </div>
            )}
            {kelolaSertifikat && (
              <div className="border-t border-garis p-5">
                <FormSertifikat employeeId={id} label="Tambah sertifikat" />
              </div>
            )}
          </Bagian>
          )}

          {klien ? (
            <Bagian judul="Data klien" keterangan="Mengganti email juga mengganti email masuk Portal Klien.">
              <FormAksi
                aksi="karyawan_ubah"
                tetap={{ id, statusKontrak: "eksternal" }}
                tombol="Simpan perubahan"
                berhasil="Data klien tersimpan"
                isian={[
                  { nama: "nama", label: "Nama dan perusahaan", wajib: true, bawaan: e.nama as string },
                  { nama: "email", label: "Email", tipe: "email", wajib: true, bawaan: (e.email as string) ?? "" },
                  { nama: "noHp", label: "Nomor HP", tipe: "hp", wajib: true, bawaan: (e.no_hp as string) ?? "" },
                  { nama: "jabatan", label: "Jabatan", bawaan: (e.jabatan as string) ?? "", kosongNull: true },
                ]}
              />
            </Bagian>
          ) : kelolaData ? (
            <Bagian judul="Data karyawan" keterangan="Nomor HP dipakai untuk masuk aplikasi. Mengganti email juga mengganti email masuk Panel Kantor.">
              <FormAksi
                aksi="karyawan_ubah"
                tetap={{ id }}
                tombol="Simpan perubahan"
                berhasil="Data karyawan tersimpan"
                langkah={[
                  { judul: "Data diri", isian: ["nama", "nik", "noHp", "email", "jabatan"] },
                  { judul: "Kontrak", isian: ["statusKontrak", "mulaiKerja", "kontrakMulai", "kontrakSampai", "berhenti", "sisaCuti"] },
                  { judul: "BPJS dan rekening", isian: ["bpjsTk", "bpjsKes", "rekening"] },
                ]}
                isian={[
                  { nama: "nama", label: "Nama lengkap", wajib: true, bawaan: e.nama as string },
                  { nama: "nik", label: "NIK karyawan", bawaan: (e.nik as string) ?? "", kosongNull: true },
                  { nama: "noHp", label: "Nomor HP", tipe: "hp", wajib: true, bawaan: (e.no_hp as string) ?? "" },
                  { nama: "email", label: "Email kantor", tipe: "email", bawaan: (e.email as string) ?? "", kosongNull: true },
                  { nama: "jabatan", label: "Jabatan", bawaan: (e.jabatan as string) ?? "", kosongNull: true },
                  {
                    nama: "statusKontrak",
                    label: "Status kontrak",
                    tipe: "pilih",
                    wajib: true,
                    bawaan: e.status_kontrak as string,
                    opsi: Object.entries(KONTRAK)
                      .filter(([k]) => k !== "eksternal")
                      .map(([nilai, label]) => ({ nilai, label })),
                  },
                  { nama: "mulaiKerja", label: "Mulai bekerja", tipe: "tanggal", bawaan: (e.mulai_kerja as string) ?? "", kosongNull: true, petunjuk: "Dasar THR, cuti, dan pajak akhir tahun." },
                  { nama: "kontrakMulai", label: "Kontrak ini mulai (PKWT/harian)", tipe: "tanggal", bawaan: (e.kontrak_mulai as string) ?? "", kosongNull: true },
                  { nama: "kontrakSampai", label: "Kontrak sampai (PKWT/harian)", tipe: "tanggal", bawaan: (e.kontrak_sampai as string) ?? "", kosongNull: true, petunjuk: "Sebelum diperpanjang, masukkan dulu kompensasi kontrak lama di Payroll." },
                  { nama: "berhenti", label: "Hari kerja terakhir", tipe: "tanggal", bawaan: (e.berhenti as string) ?? "", kosongNull: true, petunjuk: "Isi hanya bila berhenti, sebelum gaji terakhirnya direkap." },
                  { nama: "sisaCuti", label: "Sisa cuti (hari)", tipe: "angka", bawaan: String(e.sisa_cuti ?? 0) },
                  { nama: "bpjsTk", label: "No. BPJS Ketenagakerjaan", bawaan: (e.bpjs_tk as string) ?? "", kosongNull: true },
                  { nama: "bpjsKes", label: "No. BPJS Kesehatan", bawaan: (e.bpjs_kes as string) ?? "", kosongNull: true },
                  { nama: "rekening", label: "Rekening gaji (bank · nomor · atas nama)", bawaan: (e.rekening as string) ?? "", kosongNull: true, lebar: "penuh" },
                ]}
              />
            </Bagian>
          ) : (
            <Bagian judul="Data karyawan">
              <dl className="grid gap-x-6 gap-y-3 text-label sm:grid-cols-2">
                {[
                  ["Nomor HP", e.no_hp],
                  ["Email", e.email],
                  ["Status kontrak", KONTRAK[e.status_kontrak as string]],
                  ["Mulai bekerja", e.mulai_kerja ? formatTanggalPendek(e.mulai_kerja as string) : null],
                  ["Kontrak sampai", e.kontrak_sampai ? formatTanggalPendek(e.kontrak_sampai as string) : null],
                ].map(([k, v]) => (
                  <div key={k as string}>
                    <dt className="text-samar">{k as string}</dt>
                    <dd className="text-teks">{(v as string) || "–"}</dd>
                  </div>
                ))}
              </dl>
            </Bagian>
          )}
        </div>

        <div className="min-w-0 space-y-5">
          {!klien && (
          <Bagian judul="Penugasan aktif" keterangan="Penugasan diatur dari halaman proyek, tab Tim dan site.">
            {daftarTugas.length === 0 ? (
              <p className="text-label text-samar">Di kantor, tidak sedang ditugaskan.</p>
            ) : (
              <ul className="space-y-2">
                {daftarTugas.map((t) => {
                  const isi = (
                    <>
                      <span className="block text-label font-medium text-teks">{t.sites?.nama}</span>
                      <span className="block text-[12px] text-samar">
                        {t.sites?.projects?.kode} · sejak {formatTanggalPendek(t.tanggal_mulai)}
                      </span>
                    </>
                  );
                  return (
                    <li key={t.id}>
                      {bolehBukaProyek(ctx, t.sites?.project_id) ? (
                        <Link href={`/kantor/proyek/${t.sites?.project_id}?tab=tim`} className="block rounded-lg border border-garis px-3 py-2 transition-colors hover:border-aksen/40 hover:bg-latar/60">
                          {isi}
                        </Link>
                      ) : (
                        <div className="block rounded-lg border border-garis px-3 py-2">{isi}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </Bagian>
          )}
          <Bagian judul="Akun">
            <dl className="space-y-3 text-label">
              <div>
                <dt className="text-samar">Akun aplikasi</dt>
                <dd className="text-teks">{e.auth_user_id ? "Aktif" : "Belum diterbitkan"}</dd>
              </div>
              <div>
                <dt className="text-samar">Peran</dt>
                <dd className="text-teks">
                  {(peran ?? []).length ? (peran ?? []).map((r) => LABEL_PERAN[r.role as Peran]).join(", ") : "Belum ada"}
                </dd>
              </div>
            </dl>
            {kelolaData && (
              <Link href="/kantor/akses" className="mt-4 inline-block text-label font-medium text-aksen hover:underline">
                Atur peran dan kata sandi
              </Link>
            )}
          </Bagian>
          {!klien && kelolaData && (
            <Bagian judul="BPJS" keterangan="Nomor saja belum memotong gaji. Program yang diikuti diatur di Payroll.">
              <p className="text-label text-teks">
                Ketenagakerjaan: {bpjs && e.bpjs_tk && programTkSah(bpjs.tk_program) ? PROGRAM_TK[bpjs.tk_program] : PROGRAM_TK.tidak}
                <br />
                Kesehatan: {bpjs?.kes && e.bpjs_kes ? "Ikut" : "Tidak ikut"}
              </p>
              <Link href={`/kantor/payroll?tab=bpjs&orang=${id}`} className="mt-4 inline-block text-label font-medium text-aksen hover:underline">
                Atur BPJS
              </Link>
            </Bagian>
          )}
        </div>
      </div>
    </>
  );
}
