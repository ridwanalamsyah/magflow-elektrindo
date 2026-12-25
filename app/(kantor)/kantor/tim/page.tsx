import Link from "next/link";
import { FormAksi, TombolAksi } from "@/components/kantor/aksi";
import { Bagian, Kepala, Kosong, Lencana, Sel, Sub, Tabel, TanpaAkses } from "@/components/kantor/ui";
import { formatTanggalPendek } from "@/lib/format";
import { LABEL_PERAN, type Peran } from "@/lib/peran";
import { konteksKantor, punya, punyaGlobal } from "@/lib/server/kantor";
import { TombolUnduh } from "@/components/kantor/unduh";
import { Kelola } from "@/components/kantor/kelola";
import { SuratKaryawan } from "./surat";
import { Kinerja, Pelatihan, Pengajuan, Pengumuman } from "./lanjutan";

export const dynamic = "force-dynamic";

const KONTRAK: Record<string, string> = { tetap: "Tetap", pkwt: "PKWT", harian: "Harian", eksternal: "Eksternal" };

export default async function HalamanTim({ searchParams }: { searchParams: Promise<{ q?: string; nonaktif?: string; tab?: string; periode?: string; jenis?: string }> }) {
  const ctx = await konteksKantor();
  const { q, nonaktif, tab, periode, jenis } = await searchParams;
  if (tab === "pengajuan") return punya(ctx, ["pm", "hr", "direktur"]) ? <Pengajuan ctx={ctx} /> : <TanpaAkses />;
  if (tab === "pelatihan") return punya(ctx, ["pm", "hr", "hse", "direktur"]) ? <Pelatihan ctx={ctx} /> : <TanpaAkses />;
  if (tab === "surat") return punyaGlobal(ctx, ["hr", "direktur"]) ? <SuratKaryawan ctx={ctx} jenis={jenis} /> : <TanpaAkses />;
  if (tab === "kinerja") return punya(ctx, ["pm", "hr", "direktur"]) ? <Kinerja ctx={ctx} periode={periode} /> : <TanpaAkses />;
  if (tab === "pengumuman") return punya(ctx, ["pm", "hr", "hse", "finance", "direktur"]) ? <Pengumuman ctx={ctx} /> : <TanpaAkses />;
  if (!punya(ctx, ["pm", "hr", "direktur"])) return <TanpaAkses />;
  const dir = punyaGlobal(ctx, ["direktur"]);
  const hr = punyaGlobal(ctx, ["hr", "direktur"]);
  const hariIni = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
  const batas = new Date(Date.now() + 7 * 3_600_000 + 30 * 86_400_000).toISOString().slice(0, 10);

  let qe = ctx.sb.from("employees").select("id, nik, nama, jabatan, no_hp, email, status_kontrak, kontrak_sampai, sisa_cuti, aktif, auth_user_id").eq("jenis", "internal").order("nama");
  if (!nonaktif) qe = qe.eq("aktif", true);
  if (q) qe = qe.or(`nama.ilike.%${q.replace(/[%,()]/g, "")}%,nik.ilike.%${q.replace(/[%,()]/g, "")}%,jabatan.ilike.%${q.replace(/[%,()]/g, "")}%`);
  const [{ data: emp }, { data: sert }, { data: tugas }, { data: hadir }, { data: peran }] = await Promise.all([
    qe,
    ctx.sb.from("certificates").select("employee_id, jenis, berlaku_sampai").lte("berlaku_sampai", batas),
    ctx.sb.from("assignments").select("employee_id, sites(nama)").is("tanggal_selesai", null),
    ctx.sb.from("attendance").select("employee_id").eq("jenis", "masuk").gte("waktu_server", `${hariIni}T00:00:00+07:00`),
    hr ? ctx.sb.from("user_roles").select("employee_id, role") : Promise.resolve({ data: [] as { employee_id: string; role: string }[] }),
  ]);
  const hadirSet = new Set((hadir ?? []).map((h) => h.employee_id));
  const daftar = emp ?? [];

  return (
    <>
      <Kepala judul="Karyawan" keterangan={`${daftar.length} karyawan ${nonaktif ? "termasuk nonaktif" : "aktif"}. Sertifikat yang habis dalam 30 hari ditandai. Klik nama untuk mengubah data dan sertifikat.`} aksi={<TombolUnduh href="/api/kantor/ekspor/karyawan" />} />
      <form className="mb-5 flex flex-wrap items-center gap-3" role="search">
        <input
          name="q"
          defaultValue={q}
          placeholder="Cari nama, NIK, atau jabatan"
          aria-label="Cari karyawan"
          className="h-10 w-full max-w-xs rounded-lg border border-garis bg-kartu px-3 text-isi focus:border-aksen focus:outline-none"
        />
        <label className="flex items-center gap-2 text-label text-teks-2">
          <input type="checkbox" name="nonaktif" value="1" defaultChecked={Boolean(nonaktif)} className="size-4 accent-aksen" />
          Tampilkan yang nonaktif
        </label>
        <button className="tombol tombol-kedua !min-h-9 !px-3.5 text-label">Terapkan</button>
      </form>
      <Bagian rapat>
        {daftar.length === 0 ? (
          <div className="p-5">
            <Kosong>Tidak ada karyawan yang cocok.</Kosong>
          </div>
        ) : (
          <div className="px-5">
            <Tabel kepala={["Karyawan", "Kontrak", "Penugasan", "Sertifikat", hr ? "Peran" : "Cuti", ""]} ringkas={1}>
              {daftar.map((e) => {
                const s = (sert ?? []).filter((c) => c.employee_id === e.id);
                const t = (tugas ?? []).filter((a) => a.employee_id === e.id).map((a) => (a.sites as unknown as { nama: string } | null)?.nama).filter(Boolean);
                const pr = (peran ?? []).filter((r) => r.employee_id === e.id).map((r) => LABEL_PERAN[r.role as Peran]);
                return (
                  <tr key={e.id as string} className={e.aktif ? "" : "opacity-60"}>
                    <Sel>
                      <Link href={`/kantor/tim/${e.id}`} className="font-medium text-teks hover:text-aksen hover:underline">
                        {e.nama as string}
                      </Link>
                      <Sub>{[e.nik, e.jabatan, e.no_hp].filter(Boolean).join(" · ")}</Sub>
                    </Sel>
                    <Sel>
                      {KONTRAK[e.status_kontrak as string] ?? "–"}
                      {e.kontrak_sampai ? (
                        e.aktif && (e.kontrak_sampai as string) <= batas ? (
                          <span className="mt-1 block">
                            <Lencana nada={(e.kontrak_sampai as string) < hariIni ? "bahaya" : "peringatan"}>
                              {(e.kontrak_sampai as string) < hariIni ? "habis" : "s.d."} {formatTanggalPendek(e.kontrak_sampai as string, false)}
                            </Lencana>
                          </span>
                        ) : (
                          <Sub>sampai {formatTanggalPendek(e.kontrak_sampai as string)}</Sub>
                        )
                      ) : null}
                    </Sel>
                    <Sel>
                      {t.length ? t.join(", ") : <span className="text-samar">Kantor</span>}
                      {t.length > 0 && <Sub>{hadirSet.has(e.id) ? "Hadir hari ini" : "Belum absen hari ini"}</Sub>}
                    </Sel>
                    <Sel>
                      {s.length === 0 ? (
                        <span className="text-samar">Aman</span>
                      ) : (
                        <span className="flex flex-col items-start gap-1">
                          {s.map((c) => (
                            <Lencana key={c.jenis as string} nada={(c.berlaku_sampai as string) < hariIni ? "bahaya" : "peringatan"}>
                              {c.jenis as string} {(c.berlaku_sampai as string) < hariIni ? "habis" : `s.d. ${formatTanggalPendek(c.berlaku_sampai as string, false)}`}
                            </Lencana>
                          ))}
                        </span>
                      )}
                    </Sel>
                    <Sel>{hr ? (pr.length ? pr.join(", ") : <span className="text-samar">Belum ada</span>) : `${e.sisa_cuti ?? 0} hari`}</Sel>
                    <Sel kanan>
                      <span className="inline-flex flex-wrap items-center justify-end gap-2">
                      <Link href={`/kantor/tim/${e.id}`} className="tombol tombol-kedua !min-h-9 !px-3.5 text-label">
                        Kelola
                      </Link>
                      {hr && e.id !== ctx.pegawai.id && (dir || !pr.includes(LABEL_PERAN.direktur)) && (
                        <TombolAksi aksi="karyawan_aktif" payload={{ id: e.id, aktif: !e.aktif }} label={e.aktif ? "Nonaktifkan" : "Aktifkan"} varian={e.aktif ? "bahaya" : "kedua"} tahan={Boolean(e.aktif)} />
                      )}
                      {hr && !e.auth_user_id && <Kelola jenis="karyawan" id={e.id as string} label="Hapus" />}
                      </span>
                    </Sel>
                  </tr>
                );
              })}
            </Tabel>
          </div>
        )}
      </Bagian>
      {hr && (
        <div className="mt-5">
          <Bagian judul="Karyawan baru" keterangan="Setelah tersimpan, beri peran dan kata sandi aplikasi di Akun dan akses.">
            <FormAksi
              aksi="karyawan_tambah"
              tetap={{ jenis: "internal" }}
              bisaTutup="Tambah karyawan"
              tombol="Simpan karyawan"
              berhasil="Karyawan tersimpan"
              isian={[
                { nama: "nama", label: "Nama lengkap", wajib: true },
                { nama: "nik", label: "NIK karyawan" },
                { nama: "noHp", label: "Nomor HP", tipe: "hp", wajib: true, petunjuk: "Dipakai untuk masuk aplikasi, contoh 0812xxxx" },
                { nama: "email", label: "Email kantor", tipe: "email" },
                { nama: "jabatan", label: "Jabatan" },
                {
                  nama: "statusKontrak",
                  label: "Status kontrak",
                  tipe: "pilih",
                  wajib: true,
                  bawaan: "pkwt",
                  opsi: Object.entries(KONTRAK).filter(([k]) => k !== "eksternal").map(([nilai, label]) => ({ nilai, label })),
                },
              ]}
            />
          </Bagian>
        </div>
      )}
    </>
  );
}
