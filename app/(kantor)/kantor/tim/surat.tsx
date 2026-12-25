import { FormLembar } from "@/components/kantor/form-lembar";
import { Kelola } from "@/components/kantor/kelola";
import { Bagian, Kepala, Kosong, Lencana, Saring, Sel, Sub, Tabel } from "@/components/kantor/ui";
import { TombolUnduh } from "@/components/kantor/unduh";
import { formatTanggalPendek } from "@/lib/format";
import { hariIniWib } from "@/lib/server/buku";
import type { konteksKantor } from "@/lib/server/kantor";

const JENIS = { tugas: "Surat tugas", keterangan: "Keterangan kerja", peringatan: "Surat peringatan" } as const;
const ROMAWI = ["", "I", "II", "III"];

export async function SuratKaryawan({ ctx, jenis }: { ctx: Awaited<ReturnType<typeof konteksKantor>>; jenis?: string }) {
  const pilihan = jenis && Object.hasOwn(JENIS, jenis) ? jenis : "";
  let q = ctx.sb.from("surat_karyawan").select("id, nomor, jenis, tanggal, perihal, tempat, mulai, sampai, tingkat, employees(nama, jabatan)").order("tanggal", { ascending: false }).order("created_at", { ascending: false }).limit(300); // batas-ok: surat terbaru
  if (pilihan) q = q.eq("jenis", pilihan);
  const [{ data }, { data: emp }] = await Promise.all([q, ctx.sb.from("employees").select("id, nama, jabatan").eq("jenis", "internal").eq("aktif", true).order("nama")]);
  const karyawan = { nama: "employeeId", label: "Karyawan", tipe: "pilih" as const, wajib: true, lebar: "penuh" as const, opsi: (emp ?? []).map((e) => ({ nilai: e.id as string, label: `${e.nama}${e.jabatan ? ` · ${e.jabatan}` : ""}` })) };
  const tanggal = { nama: "tanggal", label: "Tanggal surat", tipe: "tanggal" as const, wajib: true, bawaan: hariIniWib() };
  return (
    <>
      <Kepala
        judul="Surat karyawan"
        keterangan="Surat resmi berkop dengan nomor otomatis. Identitas, jabatan, dan masa kerja diambil dari data karyawan."
        aksi={
          <>
            <TombolUnduh href="/api/kantor/ekspor/surat_karyawan" />
            <FormLembar
              label="Surat tugas" varian="utama" judul="Surat tugas" aksi="surat_karyawan_buat" tetap={{ jenis: "tugas" }} tombol="Buat surat" berhasil="Surat tugas dibuat"
              isian={[
                karyawan,
                { nama: "perihal", label: "Tugas", wajib: true, lebar: "penuh", petunjuk: "Misalnya pengujian trafo GI 150 kV" },
                { nama: "tempat", label: "Tempat", wajib: true },
                tanggal,
                { nama: "mulai", label: "Mulai", tipe: "tanggal", wajib: true },
                { nama: "sampai", label: "Sampai", tipe: "tanggal" },
                { nama: "isi", label: "Uraian tambahan", tipe: "panjang" },
              ]}
            />
            <FormLembar
              label="Keterangan kerja" judul="Surat keterangan kerja" aksi="surat_karyawan_buat" tetap={{ jenis: "keterangan" }} tombol="Buat surat" berhasil="Surat keterangan dibuat"
              isian={[karyawan, { nama: "perihal", label: "Untuk keperluan", wajib: true, lebar: "penuh", petunjuk: "Misalnya pengajuan KPR" }, tanggal, { nama: "isi", label: "Keterangan tambahan", tipe: "panjang" }]}
            />
            <FormLembar
              label="Surat peringatan" judul="Surat peringatan" aksi="surat_karyawan_buat" tetap={{ jenis: "peringatan" }} tombol="Buat surat" berhasil="Surat peringatan dibuat"
              isian={[
                karyawan,
                { nama: "tingkat", label: "Tingkat", tipe: "pilih", wajib: true, opsi: [1, 2, 3].map((n) => ({ nilai: String(n), label: `SP ${ROMAWI[n]}` })) },
                tanggal,
                { nama: "perihal", label: "Pelanggaran", wajib: true, lebar: "penuh" },
                { nama: "isi", label: "Uraian kejadian", tipe: "panjang", wajib: true },
                { nama: "sampai", label: "Berlaku sampai", tipe: "tanggal", petunjuk: "Kosongkan untuk 6 bulan" },
              ]}
            />
          </>
        }
      />
      <Saring label="Jenis surat" aktif={pilihan} item={[{ id: "", label: "Semua", href: "/kantor/tim?tab=surat" }, ...Object.entries(JENIS).map(([k, l]) => ({ id: k, label: l, href: `/kantor/tim?tab=surat&jenis=${k}` }))]} />
      <Bagian rapat>
        {(data ?? []).length === 0 ? (
          <div className="p-5">
            <Kosong>Belum ada surat.</Kosong>
          </div>
        ) : (
          <div className="px-5">
            <Tabel kepala={["Karyawan", "Surat", "Perihal", "Tanggal", ""]} ringkas={1}>
              {(data ?? []).map((s) => {
                const e = s.employees as unknown as { nama: string; jabatan: string | null } | null;
                return (
                  <tr key={s.id as string}>
                    <Sel>{e?.nama ?? "–"}<Sub>{e?.jabatan ?? ""}</Sub></Sel>
                    <Sel>
                      <Lencana nada={s.jenis === "peringatan" ? "peringatan" : "aksen"}>{s.jenis === "peringatan" ? `SP ${ROMAWI[Number(s.tingkat)]}` : JENIS[s.jenis as keyof typeof JENIS]}</Lencana>
                      <Sub>{s.nomor as string}</Sub>
                    </Sel>
                    <Sel>
                      {s.perihal as string}
                      {s.tempat || s.mulai ? <Sub>{[s.tempat, s.mulai ? `${formatTanggalPendek(s.mulai as string)}${s.sampai ? ` sampai ${formatTanggalPendek(s.sampai as string)}` : ""}` : null].filter(Boolean).join(" · ")}</Sub> : null}
                    </Sel>
                    <Sel>{formatTanggalPendek(s.tanggal as string)}</Sel>
                    <Sel kanan>
                      <span className="inline-flex flex-wrap justify-end gap-2">
                        <TombolUnduh href={`/api/dokumen/surat_karyawan/${s.id}`} jenis="pdf" label="PDF" />
                        <Kelola jenis="surat_karyawan" id={s.id as string} />
                      </span>
                    </Sel>
                  </tr>
                );
              })}
            </Tabel>
          </div>
        )}
      </Bagian>
    </>
  );
}
