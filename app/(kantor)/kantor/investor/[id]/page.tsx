import Link from "next/link";
import { notFound } from "next/navigation";
import { FormAksi, TombolAksi } from "@/components/kantor/aksi";
import { FormSandi } from "@/components/kantor/form-sandi";
import { UnggahBerkas } from "@/components/kantor/unggah-berkas";
import { Angka, Bagian, Kepala, Kosong, Lencana, Sel, Sub, Tabel, TanpaAkses, type Nada } from "@/components/kantor/ui";
import { formatRupiah, formatRupiahRingkas, formatTanggalPendek } from "@/lib/format";
import { kalimatBagiHasil } from "@/lib/investor";
import { konteksKantor, punyaGlobal } from "@/lib/server/kantor";
import { GalatApi } from "@/lib/server/konteks";
import { hariIniWib, muatInvestor } from "@/lib/server/investor";
import { isianPerjanjian } from "../isian";

export const dynamic = "force-dynamic";

const STATUS: Record<string, [string, Nada]> = {
  menunggu: ["Menunggu direktur", "peringatan"],
  menunggu_direktur: ["Menunggu direktur", "peringatan"],
  menunggu_investor: ["Menunggu investor", "aksen"],
  disetujui: ["Disetujui", "baik"],
  selesai: ["Disetujui investor", "baik"],
  terjadwal: ["Dijadwalkan", "aksen"],
  dibayar: ["Dibayar", "baik"],
  ditolak: ["Ditolak", "bahaya"],
  ditolak_direktur: ["Ditolak direktur", "bahaya"],
  ditolak_investor: ["Ditolak investor", "bahaya"],
  dibatalkan: ["Dibatalkan", "netral"],
};
const Status = ({ s }: { s: string }) => <Lencana nada={STATUS[s]?.[1] ?? "netral"}>{STATUS[s]?.[0] ?? s}</Lencana>;

/** Setujui dengan ditahan, tolak dengan alasan. Hanya tampil untuk direktur. */
function Putusan({ aksi, id }: { aksi: string; id: string }) {
  return (
    <span className="inline-flex flex-wrap justify-end gap-2">
      <TombolAksi aksi={aksi} payload={{ id, setuju: true }} label="Setujui" tahan />
      <TombolAksi aksi={aksi} payload={{ id, setuju: false }} label="Tolak" varian="bahaya" alasan={{ label: "Alasan ditolak", wajib: true }} />
    </span>
  );
}
const Berkas = ({ href, label }: { href: string; label: string }) => (
  <a href={href} target="_blank" rel="noopener" className="text-label font-medium text-aksen hover:underline">
    {label}
  </a>
);

export default async function DetailInvestor({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await konteksKantor();
  if (!punyaGlobal(ctx, ["finance", "direktur"])) return <TanpaAkses />;
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const direktur = punyaGlobal(ctx, ["direktur"]);
  const [d, { data: alo }, { data: pr }, { data: e }] = await Promise.all([
    muatInvestor(ctx, id, { semuaStatus: true }).catch((x) => {
      if (x instanceof GalatApi && x.status === 404) return null;
      throw x;
    }),
    ctx.sb.from("investor_allocations").select("*").eq("investor_id", id).order("created_at", { ascending: false }),
    ctx.sb.from("projects").select("id, nama, status").order("kode"),
    ctx.admin.from("investors").select("employees(auth_user_id, no_hp)").eq("id", id).maybeSingle(),
  ]);
  if (!d) notFound();
  const akun = (Array.isArray(e?.employees) ? e?.employees[0] : e?.employees) as { auth_user_id: string | null; no_hp: string } | null;
  const nama = new Map((pr ?? []).map((p) => [p.id as string, p.nama as string]));
  const UMUM = { nilai: "umum", label: "Perusahaan secara umum" };
  const opsiProyek = [UMUM, ...(pr ?? []).filter((p) => p.status !== "selesai").map((p) => ({ nilai: p.id as string, label: p.nama as string }))];
  const opsiAsal = [...d.proyek.map((p) => ({ nilai: p.id, label: `${p.nama} (${formatRupiahRingkas(p.modal)})` })), ...(d.modalUmum ? [{ nilai: "umum", label: `${UMUM.label} (${formatRupiahRingkas(d.modalUmum)})` }] : [])];
  const menungguTempat = (alo ?? []).filter((a) => a.status === "menunggu").reduce((a, x) => a + Number(x.nominal), 0);
  const sisa = d.belumDitempatkan - menungguTempat;
  const hari = hariIniWib();

  return (
    <>
      <Kepala
        judul={d.nama}
        atas={<Link href="/kantor/investor">Investor</Link>}
        keterangan={`${kalimatBagiHasil(d.perjanjian)}.${d.aktif ? "" : " Akun nonaktif."}`}
        aksi={
          <Link prefetch={false} href={`/investor?investor=${id}`} className="tombol tombol-kedua !min-h-9 !px-3.5 text-label">
            Lihat seperti investor
          </Link>
        }
        angka={
          <>
            <Angka label="Modal disetor" nilai={formatRupiahRingkas(d.totalSetoran)} ikon="uang" />
            <Angka label="Belum ditempatkan" nilai={formatRupiahRingkas(sisa)} ikon="antrean" nada={sisa > 0 ? "peringatan" : undefined} ket={menungguTempat ? `${formatRupiahRingkas(menungguTempat)} menunggu disetujui` : undefined} />
            <Angka label="Bagi hasil dibayar" nilai={formatRupiahRingkas(d.sudahDibayar)} ikon="uang" />
            <Angka
              label={d.perjanjian.skema === "tetap_tahunan" ? "Terkumpul, belum dibayar" : "Perkiraan bagi hasil"}
              nilai={d.perkiraan ?? d.terkumpul ? formatRupiahRingkas((d.perkiraan ?? d.terkumpul)!) : "–"}
              ikon="kalender"
              ket={d.perjanjian.skema === "laba_proyek" && d.perkiraan === null ? "perlu rencana biaya proyek" : undefined}
            />
          </>
        }
      />
      <div className="space-y-5">
        <Bagian judul="Setoran" rapat>
          {d.setoran.length > 0 && (
            <div className="px-5">
              <Tabel kepala={["Tanggal", "Nominal", "Bukti", "Status", ""]} kanan={[1]}>
                {d.setoran.map((x) => (
                  <tr key={x.id}>
                    <Sel>
                      {formatTanggalPendek(x.tanggal)}
                      {x.keterangan && <Sub>{x.keterangan}</Sub>}
                    </Sel>
                    <Sel kanan>{formatRupiah(x.nominal)}</Sel>
                    <Sel>
                      {x.bukti ? (
                        <Berkas href={`/api/investor/berkas?jenis=setoran&id=${x.id}&investor=${id}`} label="Lihat bukti" />
                      ) : x.status === "menunggu" || x.status === "disetujui" ? (
                        <UnggahBerkas tetap={{ tujuan: "investor-setoran", id: x.id }} label="Unggah bukti" />
                      ) : null}
                    </Sel>
                    <Sel>
                      <Status s={x.status} />
                      {x.alasan && <Sub>{x.alasan}</Sub>}
                    </Sel>
                    <Sel kanan>
                      {direktur && x.status === "menunggu" && <Putusan aksi="investor_setoran_putus" id={x.id} />}
                      {direktur && x.status === "disetujui" && x.nominal <= sisa && <TombolAksi aksi="investor_setoran_batal" payload={{ id: x.id }} label="Batalkan" varian="bahaya" alasan={{ label: "Alasan dibatalkan", wajib: true }} />}
                    </Sel>
                  </tr>
                ))}
              </Tabel>
            </div>
          )}
          <div className="p-5">
            <FormAksi
              aksi="investor_setoran"
              tetap={{ investorId: id }}
              tombol="Ajukan ke direktur"
              bisaTutup="Catat setoran"
              berhasil="Setoran tercatat, menunggu direktur"
              isian={[
                { nama: "tanggal", label: "Tanggal uang diterima", tipe: "tanggal", wajib: true, bawaan: hari },
                { nama: "nominal", label: "Nominal (Rp)", tipe: "rupiah", wajib: true },
                { nama: "keterangan", label: "Keterangan", lebar: "penuh" },
              ]}
            />
          </div>
        </Bagian>

        <Bagian judul="Penempatan modal" keterangan={sisa > 0 ? `${formatRupiah(sisa)} belum ditempatkan.` : undefined} rapat>
          {(alo ?? []).length > 0 && (
            <div className="px-5">
              <Tabel kepala={["Tempat", "Tanggal", "Nominal", "Status", ""]} kanan={[2]}>
                {(alo ?? []).map((a) => (
                  <tr key={a.id as string}>
                    <Sel>
                      {a.project_id ? nama.get(a.project_id as string) : UMUM.label}
                      {a.keterangan ? <Sub>{a.keterangan as string}</Sub> : null}
                    </Sel>
                    <Sel>{formatTanggalPendek(a.tanggal as string)}</Sel>
                    <Sel kanan>{formatRupiah(Number(a.nominal))}</Sel>
                    <Sel>
                      <Status s={a.status as string} />
                      {a.alasan ? <Sub>{a.alasan as string}</Sub> : null}
                    </Sel>
                    <Sel kanan>{direktur && a.status === "menunggu" && <Putusan aksi="investor_tempatkan_putus" id={a.id as string} />}</Sel>
                  </tr>
                ))}
              </Tabel>
            </div>
          )}
          <div className="p-5">
            {sisa > 0 ? (
              <FormAksi
                aksi="investor_tempatkan"
                tetap={{ investorId: id }}
                tombol="Ajukan ke direktur"
                bisaTutup="Tempatkan modal"
                berhasil="Penempatan tercatat, menunggu direktur"
                isian={[
                  { nama: "tempat", label: "Untuk", tipe: "pilih", wajib: true, opsi: opsiProyek, lebar: "penuh" },
                  { nama: "tanggal", label: "Tanggal", tipe: "tanggal", wajib: true, bawaan: hari },
                  { nama: "nominal", label: "Nominal (Rp)", tipe: "rupiah", wajib: true, petunjuk: `Paling banyak ${formatRupiah(sisa)}` },
                  { nama: "keterangan", label: "Keterangan", lebar: "penuh" },
                ]}
              />
            ) : (
              <p className="text-label text-samar">Semua setoran yang disetujui sudah ditempatkan.</p>
            )}
          </div>
        </Bagian>

        <Bagian judul="Pindah modal" keterangan="Berlaku setelah direktur dan investor sama-sama setuju." rapat>
          {d.pindah.length > 0 && (
            <div className="px-5">
              <Tabel kepala={["Perpindahan", "Nominal", "Status", ""]} kanan={[1]}>
                {d.pindah.map((m) => (
                  <tr key={m.id}>
                    <Sel>
                      {m.dari} ke {m.ke}
                      <Sub>
                        {formatTanggalPendek(m.diajukan)}, {m.keterangan}
                      </Sub>
                    </Sel>
                    <Sel kanan>{formatRupiah(m.nominal)}</Sel>
                    <Sel>
                      <Status s={m.status} />
                      {m.investorNama && (
                        <Sub>
                          {m.investorNama}, {m.investorAt ? formatTanggalPendek(m.investorAt) : ""}
                          {m.investorCatatan ? `. ${m.investorCatatan}` : ""}
                        </Sub>
                      )}
                    </Sel>
                    <Sel kanan>
                      <span className="inline-flex flex-wrap justify-end gap-2">
                        {direktur && m.status === "menunggu_direktur" && <Putusan aksi="investor_pindah_putus" id={m.id} />}
                        {(m.status === "menunggu_direktur" || (direktur && m.status === "menunggu_investor")) && <TombolAksi aksi="investor_pindah_batal" payload={{ id: m.id }} label="Batalkan" />}
                      </span>
                    </Sel>
                  </tr>
                ))}
              </Tabel>
            </div>
          )}
          <div className="p-5">
            {opsiAsal.length ? (
              <FormAksi
                aksi="investor_pindah"
                tetap={{ investorId: id }}
                tombol="Ajukan ke direktur"
                bisaTutup="Usulkan pindah modal"
                berhasil="Usulan tercatat, menunggu direktur"
                isian={[
                  { nama: "dari", label: "Dari", tipe: "pilih", wajib: true, opsi: opsiAsal },
                  { nama: "ke", label: "Ke", tipe: "pilih", wajib: true, opsi: opsiProyek },
                  { nama: "nominal", label: "Nominal (Rp)", tipe: "rupiah", wajib: true },
                  { nama: "keterangan", label: "Alasan untuk investor", tipe: "panjang", wajib: true },
                ]}
              />
            ) : (
              <p className="text-label text-samar">Belum ada modal yang ditempatkan.</p>
            )}
          </div>
        </Bagian>

        <Bagian judul="Bagi hasil" rapat>
          {d.bagiHasil.length > 0 && (
            <div className="px-5">
              <Tabel kepala={["Periode", "Jadwal bayar", "Diterima investor", "Status", ""]} kanan={[2]}>
                {d.bagiHasil.map((b) => (
                  <tr key={b.id}>
                    <Sel>
                      {b.periode}
                      <Sub>{b.proyek}</Sub>
                    </Sel>
                    <Sel>{formatTanggalPendek(b.jadwal)}</Sel>
                    <Sel kanan>
                      {formatRupiah(b.nominal - b.pajak)}
                      {b.pajak > 0 && <Sub>pajak {formatRupiah(b.pajak)}</Sub>}
                    </Sel>
                    <Sel>
                      <Status s={b.status} />
                      {b.dibayar && <Sub>{formatTanggalPendek(b.dibayar)}</Sub>}
                      {b.bukti && (
                        <Sub>
                          <Berkas href={`/api/investor/berkas?jenis=bagi&id=${b.id}&investor=${id}`} label="Lihat bukti" />
                        </Sub>
                      )}
                    </Sel>
                    <Sel kanan>
                      {direktur && b.status === "menunggu" && <Putusan aksi="investor_bagi_putus" id={b.id} />}
                      {b.status === "terjadwal" && <TombolAksi aksi="investor_bagi_bayar" payload={{ id: b.id }} label="Tandai dibayar" varian="utama" alasan={{ label: "Tanggal transfer", wajib: true, tipe: "tanggal" }} kunciAlasan="tanggal" />}
                      {b.status === "dibayar" && !b.bukti && <UnggahBerkas tetap={{ tujuan: "investor-bagi", id: b.id }} label="Unggah bukti" />}
                    </Sel>
                  </tr>
                ))}
              </Tabel>
            </div>
          )}
          <div className="p-5">
            <FormAksi
              aksi="investor_bagi"
              tetap={{ investorId: id }}
              tombol="Ajukan ke direktur"
              bisaTutup="Jadwalkan bagi hasil"
              berhasil="Bagi hasil tercatat, menunggu direktur"
              isian={[
                { nama: "periode", label: "Periode", wajib: true, petunjuk: "Contoh: Triwulan IV 2026" },
                { nama: "tempat", label: "Sumber", tipe: "pilih", wajib: true, opsi: [UMUM, ...(pr ?? []).map((p) => ({ nilai: p.id as string, label: p.nama as string }))] },
                { nama: "nominal", label: "Bagi hasil sebelum pajak (Rp)", tipe: "rupiah", wajib: true },
                { nama: "pajak", label: "Potongan pajak (Rp)", tipe: "rupiah" },
                { nama: "jadwal", label: "Tanggal bayar", tipe: "tanggal", wajib: true },
                { nama: "keterangan", label: "Keterangan", petunjuk: "Terlihat oleh investor." },
              ]}
            />
          </div>
        </Bagian>

        <div className="grid items-start gap-5 xl:grid-cols-2">
          <Bagian judul="Perjanjian" aksi={d.perjanjian.berkas ? <Berkas href={`/api/investor/berkas?jenis=perjanjian&investor=${id}`} label="Buka salinan" /> : undefined}>
            <p className="text-isi text-teks">
              {d.perjanjian.nomor}, {formatTanggalPendek(d.perjanjian.tanggal)}
            </p>
            {d.perjanjian.ketentuan && <p className="mt-2 text-label whitespace-pre-line text-teks-2">{d.perjanjian.ketentuan}</p>}
            <div className="mt-4 flex flex-wrap items-start gap-2">
              {(direktur || !d.perjanjian.berkas) && <UnggahBerkas tetap={{ tujuan: "investor-perjanjian", id }} label={d.perjanjian.berkas ? "Ganti salinan" : "Unggah salinan"} />}
              {direktur && (
                <FormAksi
                  aksi="investor_ubah"
                  tetap={{ id }}
                  tombol="Simpan perjanjian"
                  bisaTutup="Ubah perjanjian"
                  berhasil="Perjanjian tersimpan"
                  isian={isianPerjanjian({
                    nomor: d.perjanjian.nomor,
                    tanggal: d.perjanjian.tanggal,
                    skema: d.perjanjian.skema,
                    persen: d.perjanjian.persen === null ? "" : String(d.perjanjian.persen).replace(".", ","),
                    periode: d.perjanjian.periode,
                    ketentuan: d.perjanjian.ketentuan ?? "",
                  })}
                />
              )}
            </div>
          </Bagian>
          <Bagian judul="Akun portal" keterangan={`${d.email}, ${akun?.no_hp ?? ""}`}>
            {direktur ? (
              <div className="flex flex-wrap items-start gap-2">
                {d.aktif && <FormSandi employeeId={d.employeeId} nama={d.nama} sudahAda={Boolean(akun?.auth_user_id)} />}
                <TombolAksi aksi="investor_aktif" payload={{ id, aktif: !d.aktif }} label={d.aktif ? "Nonaktifkan akun" : "Aktifkan akun"} varian={d.aktif ? "bahaya" : "kedua"} tahan />
              </div>
            ) : (
              <Kosong>Kata sandi dan status akun investor diatur direktur.</Kosong>
            )}
          </Bagian>
        </div>
      </div>
    </>
  );
}
