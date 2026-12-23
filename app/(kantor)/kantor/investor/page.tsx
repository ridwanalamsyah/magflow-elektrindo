import Link from "next/link";
import { FormAksi, TombolAksi } from "@/components/kantor/aksi";
import { Angka, Bagian, Kepala, Kosong, Lencana, Sel, Sub, Tab, Tabel, TanpaAkses } from "@/components/kantor/ui";
import { formatRupiah, formatRupiahRingkas, formatTanggalPendek } from "@/lib/format";
import { kalimatBagiHasil, LABEL_KELOMPOK_UMUM, posisiModal, UMUM, type PeriodeBagi, type SkemaBagi } from "@/lib/investor";
import { terbukaDanTerbaru } from "@/lib/server/daftar";
import { konteksKantor, punyaGlobal } from "@/lib/server/kantor";
import { hariIniWib } from "@/lib/server/investor";
import { isianPerjanjian } from "./isian";

export const dynamic = "force-dynamic";

const TAB = ["investor", "tanya", "kabar", "umum", "proyek"] as const;
const n = (v: unknown) => Number(v ?? 0);

export default async function Investor({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const ctx = await konteksKantor();
  if (!punyaGlobal(ctx, ["finance", "direktur"])) return <TanpaAkses />;
  const direktur = punyaGlobal(ctx, ["direktur"]);
  const { tab: t } = await searchParams;
  const tab = TAB.includes(t as (typeof TAB)[number]) ? (t as (typeof TAB)[number]) : "investor";
  const sb = ctx.sb;
  const [iv, dep, alo, mov, pay, tny, pr] = await Promise.all([
    sb.from("investors").select("*, employees(nama, email, aktif, auth_user_id)").order("created_at"),
    sb.from("investor_deposits").select("investor_id, nominal, status"),
    sb.from("investor_allocations").select("investor_id, project_id, nominal, status"),
    sb.from("investor_moves").select("investor_id, dari_project, ke_project, nominal, status"),
    sb.from("investor_payouts").select("investor_id, nominal, pajak, jadwal, status"),
    terbukaDanTerbaru(() => sb.from("investor_questions").select("*").order("created_at", { ascending: false }), (q) => q.is("jawab", null), 100),
    sb.from("projects").select("id, nama, status, nilai_kontrak").order("kode"),
  ]);
  const investor = (iv.data ?? []).map((i) => {
    const e = (Array.isArray(i.employees) ? i.employees[0] : i.employees) as { nama: string; email: string; aktif: boolean; auth_user_id: string | null } | null;
    const milik = (r: { data: Record<string, unknown>[] | null }, s: string) => (r.data ?? []).filter((x) => x.investor_id === i.id && x.status === s);
    return {
      id: i.id as string,
      nama: e?.nama ?? "",
      email: e?.email ?? "",
      aktif: Boolean(e?.aktif),
      punyaSandi: Boolean(e?.auth_user_id),
      ketentuan: kalimatBagiHasil({ skema: i.skema as SkemaBagi, persen: i.persen === null ? null : n(i.persen), periode: i.periode as PeriodeBagi }),
      modal: milik(dep, "disetujui").reduce((a, x) => a + n(x.nominal), 0),
      posisi: posisiModal(
        milik(alo, "disetujui").map((x) => ({ project_id: x.project_id as string | null, nominal: n(x.nominal) })),
        milik(mov, "selesai").map((x) => ({ dari_project: x.dari_project as string | null, ke_project: x.ke_project as string | null, nominal: n(x.nominal) })),
      ),
      dibayar: milik(pay, "dibayar").reduce((a, x) => a + n(x.nominal), 0),
      menunggu: [dep, alo, pay].reduce((a, r) => a + milik(r, "menunggu").length, 0) + milik(mov, "menunggu_direktur").length,
    };
  });
  const nama = new Map(investor.map((i) => [i.id, i.nama]));
  const namaProyek = new Map((pr.data ?? []).map((p) => [p.id as string, p.nama as string]));
  const perProyek = new Map<string, { modal: number; orang: number }>();
  for (const i of investor)
    for (const [p, v] of i.posisi) {
      const x = perProyek.get(p) ?? { modal: 0, orang: 0 };
      perProyek.set(p, { modal: x.modal + v, orang: x.orang + 1 });
    }
  const totalModal = investor.reduce((a, i) => a + i.modal, 0);
  const terjadwal = (pay.data ?? []).filter((p) => p.status === "terjadwal").sort((a, b) => String(a.jadwal).localeCompare(String(b.jadwal)));
  const belumDijawab = (tny.data ?? []).filter((q) => !q.jawab);
  const opsiProyek = [...perProyek.keys()].filter((p) => p !== UMUM).map((p) => ({ nilai: p, label: namaProyek.get(p) ?? "Proyek" }));

  return (
    <>
      <Kepala
        judul="Investor"
        keterangan="Finance mencatat, direktur memutuskan. Setelah disetujui, investor melihatnya di portal mereka."
        angka={
          <>
            <Angka label="Modal investor" nilai={formatRupiahRingkas(totalModal)} ikon="uang" ket={`${investor.length} investor`} />
            <Angka label="Ditempatkan di proyek" nilai={formatRupiahRingkas([...perProyek].filter(([p]) => p !== UMUM).reduce((a, [, v]) => a + v.modal, 0))} ikon="proyek" ket={`${opsiProyek.length} proyek`} />
            <Angka label="Bagi hasil dibayar" nilai={formatRupiahRingkas(investor.reduce((a, i) => a + i.dibayar, 0))} ikon="uang" />
            <Angka label="Bagi hasil dijadwalkan" nilai={formatRupiahRingkas(terjadwal.reduce((a, p) => a + n(p.nominal), 0))} ikon="kalender" ket={terjadwal[0] ? `terdekat ${formatTanggalPendek(terjadwal[0].jadwal as string)}` : "belum ada"} />
          </>
        }
      />
      <Tab
        aktif={tab}
        item={[
          { id: "investor", label: "Daftar investor", href: "/kantor/investor", jumlah: investor.reduce((a, i) => a + i.menunggu, 0) || undefined },
          { id: "tanya", label: "Pertanyaan", href: "/kantor/investor?tab=tanya", jumlah: belumDijawab.length || undefined },
          { id: "kabar", label: "Kabar", href: "/kantor/investor?tab=kabar" },
          { id: "umum", label: "Modal umum", href: "/kantor/investor?tab=umum" },
          { id: "proyek", label: "Proyek didanai", href: "/kantor/investor?tab=proyek" },
        ]}
      />
      <div className="space-y-5">
        {tab === "investor" && (
          <>
            <Bagian rapat>
              {investor.length === 0 ? (
                <div className="p-5">
                  <Kosong>Belum ada investor. Tambahkan yang pertama di bawah.</Kosong>
                </div>
              ) : (
                <div className="px-5">
                  <Tabel kepala={["Investor", "Bagi hasil", "Modal", "Sudah dibayar", ""]} kanan={[2, 3]}>
                    {investor.map((i) => (
                      <tr key={i.id}>
                        <Sel>
                          <Link prefetch={false} href={`/kantor/investor/${i.id}`} className="font-medium text-teks hover:text-aksen">
                            {i.nama}
                          </Link>
                          <Sub>{!i.aktif ? "Akun nonaktif" : i.punyaSandi ? i.email : "Belum punya kata sandi"}</Sub>
                        </Sel>
                        <Sel>{i.ketentuan}</Sel>
                        <Sel kanan>
                          {formatRupiahRingkas(i.modal)}
                          <Sub>{i.posisi.size ? `${i.posisi.size} tempat` : "belum ditempatkan"}</Sub>
                        </Sel>
                        <Sel kanan>{formatRupiahRingkas(i.dibayar)}</Sel>
                        <Sel kanan>
                          <span className="inline-flex items-center gap-3">
                            {i.menunggu > 0 && <Lencana nada="peringatan">{i.menunggu} menunggu</Lencana>}
                            <Link prefetch={false} href={`/kantor/investor/${i.id}`} className="tombol tombol-kedua !min-h-9 !px-3.5 text-label">
                              Buka
                            </Link>
                          </span>
                        </Sel>
                      </tr>
                    ))}
                  </Tabel>
                </div>
              )}
            </Bagian>
            <Bagian judul="Tambah investor" keterangan="Hanya untuk investor yang perjanjiannya sudah ditandatangani. Kata sandi portal dibuat direktur di halaman investornya.">
              <FormAksi
                aksi="investor_buat"
                tombol="Simpan investor"
                berhasil="Investor tersimpan"
                bisaTutup="Tambah investor"
                isian={[
                  { nama: "nama", label: "Nama atau badan usaha", wajib: true, lebar: "penuh" },
                  { nama: "email", label: "Email untuk masuk", tipe: "email", wajib: true },
                  { nama: "noHp", label: "Nomor HP", tipe: "hp", wajib: true },
                  ...isianPerjanjian(),
                ]}
              />
            </Bagian>
          </>
        )}

        {tab === "tanya" && (
          <Bagian judul="Pertanyaan investor" keterangan="Jawaban tersimpan dan tidak bisa diubah setelah dikirim.">
            {(tny.data ?? []).length === 0 ? (
              <Kosong>Belum ada pertanyaan dari investor.</Kosong>
            ) : (
              <ul className="divide-y divide-garis">
                {[...belumDijawab, ...(tny.data ?? []).filter((q) => q.jawab)].map((q) => (
                  <li key={q.id as string} className="py-4 first:pt-0 last:pb-0">
                    <p className="text-isi font-medium whitespace-pre-line text-teks">{q.tanya as string}</p>
                    <p className="mt-0.5 text-label text-samar">
                      {nama.get(q.investor_id as string)}, {formatTanggalPendek(q.created_at as string)}
                      {q.project_id ? `, ${namaProyek.get(q.project_id as string)}` : ""}
                    </p>
                    {q.jawab ? (
                      <p className="mt-2.5 max-w-3xl text-label whitespace-pre-line text-teks-2">{q.jawab as string}</p>
                    ) : (
                      <div className="mt-3 max-w-2xl">
                        <FormAksi aksi="investor_jawab" tetap={{ id: q.id }} tombol="Kirim jawaban" bisaTutup="Jawab" berhasil="Jawaban terkirim" isian={[{ nama: "jawab", label: "Jawaban", tipe: "panjang", wajib: true }]} />
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Bagian>
        )}

        {tab === "kabar" && <Kabar proyek={opsiProyek} investor={investor.map((i) => ({ nilai: i.id, label: i.nama }))} nama={nama} namaProyek={namaProyek} />}
        {tab === "umum" && <Umum masuk={perProyek.get(UMUM)?.modal ?? 0} orang={perProyek.get(UMUM)?.orang ?? 0} direktur={direktur} />}
        {tab === "proyek" && <Didanai perProyek={perProyek} proyek={pr.data ?? []} direktur={direktur} />}
      </div>
    </>
  );
}

type Opsi = { nilai: string; label: string }[];

async function Kabar({ proyek, investor, nama, namaProyek }: { proyek: Opsi; investor: Opsi; nama: Map<string, string>; namaProyek: Map<string, string> }) {
  const ctx = await konteksKantor();
  // batas-ok: kabar terbaru
  const { data } = await ctx.sb.from("investor_news").select("*").order("created_at", { ascending: false }).limit(50);
  return (
    <>
      <Bagian judul="Tulis kabar" keterangan="Keterlambatan, biaya berlebih, dan tagihan klien yang lewat tempo sudah tampil otomatis. Tulis di sini untuk penjelasan atau kabar lain.">
        <FormAksi
          aksi="investor_kabar"
          tombol="Kirim kabar"
          berhasil="Kabar terkirim"
          isian={[
            { nama: "judul", label: "Judul", wajib: true, lebar: "penuh" },
            { nama: "isi", label: "Isi", tipe: "panjang", wajib: true },
            { nama: "projectId", label: "Untuk pendana proyek", tipe: "pilih", opsi: proyek },
            { nama: "investorId", label: "Untuk satu investor", tipe: "pilih", opsi: investor, petunjuk: "Kosongkan keduanya untuk semua investor." },
          ]}
        />
      </Bagian>
      <Bagian judul="Kabar terkirim">
        {(data ?? []).length === 0 ? (
          <Kosong>Belum ada kabar yang dikirim.</Kosong>
        ) : (
          <ul className="divide-y divide-garis">
            {(data ?? []).map((k) => (
              <li key={k.id as string} className="flex flex-wrap items-start justify-between gap-3 py-4 first:pt-0 last:pb-0">
                <div className="min-w-0 max-w-3xl">
                  <p className="text-isi font-medium text-teks">{k.judul as string}</p>
                  <p className="mt-0.5 text-label whitespace-pre-line text-teks-2">{k.isi as string}</p>
                  <p className="mt-1 text-label text-samar">
                    {formatTanggalPendek(k.created_at as string)}, untuk {k.investor_id ? nama.get(k.investor_id as string) : k.project_id ? `pendana ${namaProyek.get(k.project_id as string)}` : "semua investor"}
                  </p>
                </div>
                <TombolAksi aksi="investor_kabar_hapus" payload={{ id: k.id }} label="Hapus" varian="bahaya" tahan />
              </li>
            ))}
          </ul>
        )}
      </Bagian>
    </>
  );
}

async function Umum({ masuk, orang, direktur }: { masuk: number; orang: number; direktur: boolean }) {
  const ctx = await konteksKantor();
  const { data } = await ctx.sb.from("investor_fund_use").select("*").order("tanggal", { ascending: false });
  const pakai = (data ?? []).reduce((a, x) => a + n(x.nominal), 0);
  return (
    <>
      <Bagian judul="Modal untuk perusahaan secara umum" keterangan="Investor hanya melihat persentase per kelompok, bukan rupiah atau uraiannya.">
        <dl className="grid gap-x-10 gap-y-4 sm:grid-cols-3">
          {[
            ["Modal umum", formatRupiah(masuk), `${orang} investor`],
            ["Sudah dipakai", formatRupiah(pakai), masuk ? `${Math.round((pakai / masuk) * 100)}%` : ""],
            ["Sisa", formatRupiah(masuk - pakai), ""],
          ].map(([a, b, c]) => (
            <div key={a}>
              <dt className="text-label text-samar">{a}</dt>
              <dd className="mt-1 text-[20px] font-semibold text-teks tabular-nums">{b}</dd>
              {c && <dd className="text-label text-teks-2">{c}</dd>}
            </div>
          ))}
        </dl>
      </Bagian>
      <Bagian judul="Catat pemakaian">
        <FormAksi
          aksi="investor_pakai"
          tombol="Simpan"
          berhasil="Pemakaian tercatat"
          isian={[
            { nama: "tanggal", label: "Tanggal", tipe: "tanggal", wajib: true, bawaan: hariIniWib() },
            { nama: "kelompok", label: "Kelompok", tipe: "pilih", wajib: true, opsi: Object.entries(LABEL_KELOMPOK_UMUM).map(([nilai, label]) => ({ nilai, label })) },
            { nama: "uraian", label: "Dipakai untuk", wajib: true },
            { nama: "nominal", label: "Nominal (Rp)", tipe: "rupiah", wajib: true },
          ]}
        />
      </Bagian>
      {(data ?? []).length > 0 && (
        <Bagian rapat>
          <div className="px-5">
            <Tabel kepala={["Tanggal", "Dipakai untuk", "Nominal", ""]} kanan={[2]}>
              {(data ?? []).map((x) => (
                <tr key={x.id as string}>
                  <Sel>{formatTanggalPendek(x.tanggal as string)}</Sel>
                  <Sel>
                    {x.uraian as string}
                    <Sub>{LABEL_KELOMPOK_UMUM[x.kelompok as string]}</Sub>
                  </Sel>
                  <Sel kanan>{formatRupiah(n(x.nominal))}</Sel>
                  <Sel kanan>{direktur && <TombolAksi aksi="investor_pakai_hapus" payload={{ id: x.id }} label="Hapus" varian="bahaya" tahan />}</Sel>
                </tr>
              ))}
            </Tabel>
          </div>
        </Bagian>
      )}
    </>
  );
}

async function Didanai({ perProyek, proyek, direktur }: { perProyek: Map<string, { modal: number; orang: number }>; proyek: Record<string, unknown>[]; direktur: boolean }) {
  const ctx = await konteksKantor();
  const [{ data }, { data: rab }] = await Promise.all([ctx.sb.from("investor_project_hidden").select("project_id"), ctx.sb.from("project_budget").select("project_id")]);
  const tutup = new Set((data ?? []).map((x) => x.project_id as string));
  const adaRab = new Set((rab ?? []).map((x) => x.project_id as string));
  const daftar = proyek.filter((p) => perProyek.has(p.id as string));
  return (
    <Bagian judul="Proyek yang didanai" keterangan="Nilai kontrak dan laba tampil untuk pendana proyek itu, kecuali direktur menyembunyikannya. Periksa dulu ketentuan rahasia di kontrak klien." rapat>
      {daftar.length === 0 ? (
        <div className="p-5">
          <Kosong>Belum ada proyek yang didanai investor.</Kosong>
        </div>
      ) : (
        <div className="px-5">
          <Tabel kepala={["Proyek", "Modal investor", "Nilai kontrak dan laba", ""]} kanan={[1]}>
            {daftar.map((p) => {
              const x = perProyek.get(p.id as string)!;
              const sembunyi = tutup.has(p.id as string);
              return (
                <tr key={p.id as string}>
                  <Sel>
                    <Link prefetch={false} href={`/kantor/proyek/${p.id}?tab=biaya`} className="font-medium text-teks hover:text-aksen">
                      {p.nama as string}
                    </Link>
                    {!adaRab.has(p.id as string) && <Sub>Rencana biaya belum diisi, jadi laba belum bisa diperkirakan</Sub>}
                  </Sel>
                  <Sel kanan>
                    {formatRupiah(x.modal)}
                    <Sub>{x.orang} investor</Sub>
                  </Sel>
                  <Sel>
                    <Lencana nada={sembunyi ? "netral" : "baik"}>{sembunyi ? "Disembunyikan" : "Ditampilkan"}</Lencana>
                  </Sel>
                  <Sel kanan>{direktur && <TombolAksi aksi="investor_nilai" payload={{ projectId: p.id, tampil: sembunyi }} label={sembunyi ? "Tampilkan" : "Sembunyikan"} />}</Sel>
                </tr>
              );
            })}
          </Tabel>
        </div>
      )}
    </Bagian>
  );
}
