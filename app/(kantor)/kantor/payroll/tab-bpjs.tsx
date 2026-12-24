import Link from "next/link";
import { FormAksi } from "@/components/kantor/aksi";
import { Angka, Bagian, Kosong, Lencana, Sel, Sub, Tabel } from "@/components/kantor/ui";
import { TombolUnduh } from "@/components/kantor/unduh";
import { PROGRAM_TK, programTkSah, TARIF_JKK, type ProgramTk } from "@/lib/bpjs";
import { formatRupiah, formatRupiahRingkas, formatTanggalPendek } from "@/lib/format";
import { konteksKantor } from "@/lib/server/kantor";

type R = Record<string, unknown>;
const n = (v: unknown) => Number(v ?? 0);
const KONTRAK: Record<string, string> = { tetap: "Tetap", pkwt: "PKWT", harian: "Harian" };
const RISIKO = ["sangat rendah", "rendah", "sedang", "tinggi", "sangat tinggi"];
const KOTAK = "rounded-daftar border border-peringatan/20 bg-lembut-waspada px-4 py-3 text-label text-peringatan";

export async function TabBpjs(p: {
  orang?: string;
  bulan: string;
  namaBulan: string;
  sebelum: string;
  sesudah: string;
  aturGaji: boolean;
  emp: R[];
  baris: R[];
  profil: R | null;
  saya: string;
}) {
  const ctx = await konteksKantor();
  const { data } = await ctx.sb.from("bpjs_peserta").select("employee_id, tk_program, kes, upah");
  const peserta = new Map((data ?? []).map((x) => [x.employee_id as string, x as R]));
  const hariIni = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
  const status = (e: R) => {
    const x = peserta.get(e.id as string);
    const program: ProgramTk = e.bpjs_tk && programTkSah(x?.tk_program) ? x.tk_program : "tidak";
    return { program, kes: Boolean(x?.kes && e.bpjs_kes), upah: n(x?.upah) };
  };
  const ikut = (e: R) => status(e).program !== "tidak" || status(e).kes;
  const berhenti = (e: R) => !e.aktif || (e.status_kontrak !== "tetap" && e.kontrak_sampai && String(e.kontrak_sampai) < hariIni);
  const daftar = p.emp.filter((e) => (e.aktif && e.status_kontrak !== "eksternal") || ikut(e));
  const perluStop = daftar.filter((e) => ikut(e) && berhenti(e));
  const belum = daftar.filter((e) => e.aktif && !ikut(e));
  const dipilih = p.aturGaji && p.orang !== p.saya ? daftar.find((e) => e.id === p.orang) : undefined;
  const s = dipilih && status(dipilih);
  const jum = (...k: string[]) => p.baris.reduce((t, b) => t + k.reduce((x, y) => x + n(b[y]), 0), 0);
  const tautan = (q: string) => `/kantor/payroll?tab=bpjs&${q}`;

  return (
    <div className="space-y-5">
      {p.profil?.bpjs_jkk_persen == null && (
        <p className={KOTAK}>Tarif kecelakaan kerja (JKK) belum dipilih, jadi iurannya masih dihitung nol. Pilih sesuai tagihan BPJS Ketenagakerjaan di bagian bawah halaman ini.</p>
      )}
      {perluStop.length > 0 && (
        <p className={KOTAK}>
          Kontrak habis atau sudah nonaktif, tetapi masih tercatat ikut BPJS: {perluStop.map((e) => e.nama as string).join(", ")}. Laporkan berhenti ke BPJS, lalu ubah statusnya di sini.
        </p>
      )}

      {dipilih && s && (
        <Bagian judul={`BPJS ${dipilih.nama as string}`} keterangan="Bisa diubah kapan saja, misalnya saat kontrak mulai, diperpanjang, atau berakhir. Berlaku saat gaji direkap berikutnya. Periode yang sudah dikunci tidak berubah.">
          <FormAksi
            aksi="bpjs_atur"
            tetap={{ employeeId: dipilih.id }}
            tombol="Simpan BPJS"
            berhasil="Status BPJS tersimpan"
            isian={[
              { nama: "tkProgram", label: "BPJS Ketenagakerjaan", tipe: "pilih", wajib: true, bawaan: s.program, opsi: Object.entries(PROGRAM_TK).map(([nilai, label]) => ({ nilai, label })) },
              { nama: "noTk", label: "Nomor BPJS Ketenagakerjaan", bawaan: (dipilih.bpjs_tk as string) ?? "", kosongNull: true },
              { nama: "kes", label: "BPJS Kesehatan", tipe: "pilih", wajib: true, bawaan: s.kes ? "ikut" : "tidak", opsi: [{ nilai: "ikut", label: "Ikut" }, { nilai: "tidak", label: "Tidak ikut" }] },
              { nama: "noKes", label: "Nomor BPJS Kesehatan", bawaan: (dipilih.bpjs_kes as string) ?? "", kosongNull: true },
              { nama: "upah", label: "Upah yang dilaporkan ke BPJS", tipe: "rupiah", bawaan: s.upah ? String(s.upah) : "", kosongNull: true, lebar: "penuh", petunjuk: "Kosongkan untuk memakai gaji pokok dan tunjangan jabatan. Isi untuk pekerja harian bila yang dilaporkan angka tetap per bulan." },
            ]}
          />
        </Bagian>
      )}

      <Bagian rapat judul="Peserta" keterangan={belum.length ? `${belum.length} karyawan aktif belum ikut BPJS dan gajinya tidak dipotong.` : "Semua karyawan aktif sudah ikut BPJS."}>
        <div className="px-5">
          <Tabel kepala={["Karyawan", "Kontrak", "Ketenagakerjaan", "Kesehatan", "Upah dilaporkan", ""]} kanan={[4]} ringkas={4}>
            {daftar.map((e) => {
              const x = status(e);
              return (
                <tr key={e.id as string}>
                  <Sel>
                    {e.nama as string}
                    <Sub>{e.aktif ? ((e.jabatan as string) ?? "") : "Nonaktif"}</Sub>
                  </Sel>
                  <Sel>
                    {KONTRAK[e.status_kontrak as string] ?? "–"}
                    {e.kontrak_sampai ? <Sub>sampai {formatTanggalPendek(e.kontrak_sampai as string)}</Sub> : null}
                  </Sel>
                  <Sel>
                    <Lencana nada={x.program === "tidak" ? "netral" : "baik"}>{x.program === "tidak" ? "Tidak ikut" : "Ikut"}</Lencana>
                    <Sub>{x.program === "tidak" ? (e.bpjs_tk ? "Nomor sudah ada" : "Nomor belum ada") : PROGRAM_TK[x.program]}</Sub>
                  </Sel>
                  <Sel>
                    <Lencana nada={x.kes ? "baik" : "netral"}>{x.kes ? "Ikut" : "Tidak ikut"}</Lencana>
                    {!x.kes && <Sub>{e.bpjs_kes ? "Nomor sudah ada" : "Nomor belum ada"}</Sub>}
                  </Sel>
                  <Sel kanan>{x.upah ? formatRupiah(x.upah) : "Ikut gaji"}</Sel>
                  <Sel kanan>
                    {p.aturGaji && e.id !== p.saya && (
                      <Link prefetch={false} href={tautan(`bulan=${p.bulan}&orang=${e.id}`)} className="text-label font-medium text-aksen hover:underline">
                        Ubah
                      </Link>
                    )}
                  </Sel>
                </tr>
              );
            })}
          </Tabel>
        </div>
      </Bagian>

      <Bagian judul={`Iuran ${p.namaBulan}`} keterangan="Diambil dari rekap gaji bulan ini. Cocokkan dengan tagihan BPJS sebelum membayar.">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Link prefetch={false} href={tautan(`bulan=${p.sebelum}`)} className="tombol tombol-kedua !min-h-9 !px-3 text-label">
            Bulan sebelumnya
          </Link>
          <Link prefetch={false} href={tautan(`bulan=${p.sesudah}`)} className="tombol tombol-kedua !min-h-9 !px-3 text-label">
            Bulan berikutnya
          </Link>
          {p.baris.length > 0 && <TombolUnduh href={`/api/kantor/ekspor/bpjs?bulan=${p.bulan}`} label="Unduh rekap BPJS" />}
        </div>
        {jum("bpjs_dasar") === 0 ? (
          <Kosong>{p.baris.length ? "Belum ada iuran yang dihitung. Pastikan status peserta sudah diisi, lalu rekap ulang gaji bulan ini." : "Gaji bulan ini belum direkap."}</Kosong>
        ) : (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Angka label="Dipotong dari gaji" nilai={formatRupiahRingkas(jum("bpjs_jht", "bpjs_jp", "bpjs_kes"))} />
              <Angka label="Dibayar perusahaan" nilai={formatRupiahRingkas(jum("bpjs_jht_p", "bpjs_jp_p", "bpjs_kes_p", "bpjs_jkk_p", "bpjs_jkm_p"))} />
              <Angka label="Setor Ketenagakerjaan" nilai={formatRupiahRingkas(jum("bpjs_jht", "bpjs_jp", "bpjs_jht_p", "bpjs_jp_p", "bpjs_jkk_p", "bpjs_jkm_p"))} />
              <Angka label="Setor Kesehatan" nilai={formatRupiahRingkas(jum("bpjs_kes", "bpjs_kes_p"))} />
            </div>
            <Tabel kepala={["Program", "Karyawan", "Perusahaan", "Jumlah"]} kanan={[1, 2, 3]}>
              {(
                [
                  ["Jaminan Hari Tua", "bpjs_jht", "bpjs_jht_p"],
                  ["Jaminan Pensiun", "bpjs_jp", "bpjs_jp_p"],
                  ["Jaminan Kecelakaan Kerja", "", "bpjs_jkk_p"],
                  ["Jaminan Kematian", "", "bpjs_jkm_p"],
                  ["Kesehatan", "bpjs_kes", "bpjs_kes_p"],
                ] as const
              ).map(([nama, k, pr]) => (
                <tr key={nama}>
                  <Sel>{nama}</Sel>
                  <Sel kanan>{formatRupiah(k ? jum(k) : 0)}</Sel>
                  <Sel kanan>{formatRupiah(jum(pr))}</Sel>
                  <Sel kanan>{formatRupiah((k ? jum(k) : 0) + jum(pr))}</Sel>
                </tr>
              ))}
            </Tabel>
          </div>
        )}
      </Bagian>

      {p.aturGaji && (
        <Bagian judul="Tarif dan batas upah" keterangan="Batas upah Jaminan Pensiun biasanya berubah setiap bulan Maret. Ganti angkanya di sini setelah diumumkan BPJS.">
          <FormAksi
            aksi="bpjs_setelan"
            tombol="Simpan tarif"
            berhasil="Tarif BPJS tersimpan"
            isian={[
              { nama: "jkkPersen", label: "Tarif kecelakaan kerja (JKK)", tipe: "pilih", bawaan: p.profil?.bpjs_jkk_persen == null ? "" : n(p.profil.bpjs_jkk_persen).toFixed(2), opsi: TARIF_JKK.map((t, i) => ({ nilai: t, label: `${t.replace(".", ",")}% · risiko ${RISIKO[i]}` })) },
              { nama: "batasJp", label: "Batas upah Jaminan Pensiun", tipe: "rupiah", wajib: true, bawaan: String(p.profil?.bpjs_batas_jp ?? "") },
              { nama: "batasKes", label: "Batas upah Kesehatan", tipe: "rupiah", wajib: true, bawaan: String(p.profil?.bpjs_batas_kes ?? "") },
              { nama: "upahMin", label: "Upah minimum daerah", tipe: "rupiah", bawaan: n(p.profil?.bpjs_upah_min) ? String(p.profil?.bpjs_upah_min) : "", kosongNull: true, petunjuk: "Batas bawah iuran Kesehatan. Kosongkan bila tidak dipakai." },
            ]}
          />
        </Bagian>
      )}
    </div>
  );
}
