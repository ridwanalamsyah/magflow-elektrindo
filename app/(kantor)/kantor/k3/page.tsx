import { Kelola } from "@/components/kantor/kelola";
import { bolehKelola } from "@/lib/server/kelola-data";
import { FormAksi, TombolAksi } from "@/components/kantor/aksi";
import { namaInsiden } from "@/lib/kontrak/hp";
import { Angka, Bagian, Kepala, Kosong, Lencana, Sel, Sub, Tab, Tabel, TanpaAkses } from "@/components/kantor/ui";
import { formatJam, formatTanggalPendek } from "@/lib/format";
import { terbukaDanTerbaru } from "@/lib/server/daftar";
import { konteksKantor, proyekSaya, punya, punyaGlobal } from "@/lib/server/kantor";
import { BuktiSmk3 } from "./smk3";
import { TombolUnduh } from "@/components/kantor/unduh";

export const dynamic = "force-dynamic";

const INS = { draf: ["Draf", "netral"], dilaporkan: ["Dilaporkan", "peringatan"], diselidiki: ["Diselidiki", "aksen"], ditutup: ["Ditutup", "baik"] } as const;
type N = "netral" | "baik" | "peringatan" | "bahaya" | "aksen";
const lb = (m: Record<string, readonly [string, string]>, k: unknown) => (m[k as string] ?? [String(k), "netral"]) as readonly [string, N];
const waktu = (s: string) => `${formatTanggalPendek(s, false)}, ${formatJam(s)}`;

export default async function K3({ searchParams }: { searchParams: Promise<{ tab?: string; tahun?: string }> }) {
  const ctx = await konteksKantor();
  if (!punya(ctx, ["hse", "pm", "direktur"])) return <TanpaAkses />;
  const { tab: t, tahun } = await searchParams;
  if (t === "smk3") {
    if (!punyaGlobal(ctx, ["hse", "direktur"])) return <TanpaAkses />;
    const th = Number(tahun);
    return <BuktiSmk3 ctx={ctx} tahun={th >= 2020 && th <= 2100 ? th : new Date(Date.now() + 7 * 3_600_000).getUTCFullYear()} />;
  }
  const tab = t === "izin" || t === "harian" ? t : "insiden";
  const ids = proyekSaya(ctx);
  let qs = ctx.sb.from("sites").select("id, nama, project_id");
  if (ids) qs = qs.in("project_id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]);
  const { data: sites } = await qs;
  const sid = (sites ?? []).map((s) => s.id as string);
  const sidQ = sid.length ? sid : ["00000000-0000-0000-0000-000000000000"];
  const namaSite = new Map((sites ?? []).map((s) => [s.id as string, s.nama as string]));
  const proyekSite = new Map((sites ?? []).map((s) => [s.id as string, s.project_id as string]));
  const { data: emp } = await ctx.admin.from("employees").select("id, nama");
  const nama = new Map((emp ?? []).map((e) => [e.id as string, e.nama as string]));
  const kelola = punya(ctx, ["hse", "direktur"]);

  const sebulanLalu = new Date(Date.now() - 30 * 86_400_000).toISOString();
  const [{ data: cederaTerakhir }, { data: sebulan }, { data: insiden }, { data: sos }] = await Promise.all([
    ctx.sb.from("incidents").select("created_at").in("site_id", sidQ).eq("cedera", true).order("created_at", { ascending: false }).limit(1).maybeSingle(),
    ctx.sb.from("incidents").select("id").in("site_id", sidQ).gte("created_at", sebulanLalu),
    terbukaDanTerbaru(() => ctx.sb.from("incidents").select("id, site_id, jenis, cedera, kronologi, foto_url, pelapor_id, status, tindakan_diambil, created_at").in("site_id", sidQ).order("created_at", { ascending: false }), (q) => q.neq("status", "ditutup"), 100),
    terbukaDanTerbaru(() => ctx.sb.from("sos_events").select("id, employee_id, site_id, jenis, lat, lng, waktu, status").order("waktu", { ascending: false }), (q) => q.in("status", ["terkirim", "ditangani"]), 50),
  ]);
  const hariAman = cederaTerakhir ? Math.floor((Date.now() - Date.parse(cederaTerakhir.created_at as string)) / 86_400_000) : null;

  return (
    <>
      <Kepala judul="K3" keterangan="Laporan dari aplikasi lapangan: insiden, SOS, izin kerja, toolbox meeting, dan cek kesiapan kerja." aksi={<TombolUnduh href="/api/kantor/ekspor/k3" />}
        angka={
          <>
        <Angka label="Hari tanpa cedera" nilai={hariAman ?? "–"} ket={hariAman === null ? "Belum ada cedera tercatat" : `sejak ${formatTanggalPendek(cederaTerakhir!.created_at as string)}`} />
        <Angka label="Insiden terbuka" nilai={(insiden ?? []).filter((i) => i.status !== "ditutup").length} nada={(insiden ?? []).some((i) => i.status === "dilaporkan") ? "peringatan" : undefined} />
        <Angka label="SOS aktif" nilai={(sos ?? []).filter((s) => s.status === "terkirim" || s.status === "ditangani").length} nada={(sos ?? []).some((s) => s.status === "terkirim") ? "bahaya" : undefined} />
        <Angka label="Insiden 30 hari" nilai={(sebulan ?? []).length} />
          </>
        }
      />
      <Tab
        aktif={tab}
        item={[
          { id: "insiden", label: "Insiden dan SOS", href: "/kantor/k3" },
          { id: "izin", label: "Izin kerja dan padam", href: "/kantor/k3?tab=izin" },
          { id: "harian", label: "Toolbox dan kesiapan", href: "/kantor/k3?tab=harian" },
          ...(punyaGlobal(ctx, ["hse", "direktur"]) ? [{ id: "smk3", label: "Bukti SMK3", href: "/kantor/k3?tab=smk3" }] : []),
        ]}
      />

      {tab === "insiden" && (
        <div className="space-y-5">
          {(sos ?? []).length > 0 && (
            <Bagian judul="SOS">
              <ul className="divide-y divide-garis">
                {(sos ?? []).slice(0, 10).map((s) => (
                  <li key={s.id as string} className="flex flex-wrap items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div>
                      <p className="text-label font-medium text-teks">
                        {nama.get(s.employee_id as string)} · {s.site_id ? namaSite.get(s.site_id as string) ?? "site" : "lokasi HP"}
                      </p>
                      <p className="text-[12px] text-samar">
                        {waktu(s.waktu as string)} WIB · {(s.jenis as string) ?? "darurat"}
                        {s.lat != null && s.lng != null ? (
                          <>
                            {" · "}
                            <a href={`https://www.google.com/maps?q=${s.lat},${s.lng}`} target="_blank" rel="noreferrer" className="text-aksen hover:underline">
                              buka peta
                            </a>
                          </>
                        ) : null}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Lencana nada={s.status === "terkirim" ? "bahaya" : s.status === "ditangani" ? "peringatan" : "baik"}>
                        {s.status === "terkirim" ? "Belum ditangani" : s.status === "ditangani" ? "Ditangani" : s.status === "selesai" ? "Selesai" : "Dibatalkan"}
                      </Lencana>
                      {s.status === "terkirim" && <TombolAksi aksi="sos_status" payload={{ id: s.id, status: "ditangani" }} label="Saya tangani" varian="utama" />}
                      {s.status === "ditangani" && <TombolAksi aksi="sos_status" payload={{ id: s.id, status: "selesai" }} label="Selesai" />}
                    </div>
                  </li>
                ))}
              </ul>
            </Bagian>
          )}
          <Bagian judul="Insiden" rapat aksi={bolehKelola(ctx, "insiden") ? <Kelola jenis="insiden" label="Catat insiden" utama /> : undefined}>
            {(insiden ?? []).length === 0 ? (
              <div className="px-5 pb-5">
                <Kosong>Belum ada insiden dilaporkan.</Kosong>
              </div>
            ) : (
              <ul className="divide-y divide-garis border-t border-garis">
                {(insiden ?? []).map((i) => {
                  const [l, n] = lb(INS, i.status);
                  const foto = (i.foto_url as string[] | null) ?? [];
                  return (
                    <li key={i.id as string} className="flex flex-col gap-3 px-5 py-4 md:flex-row md:items-start md:justify-between">
                      <div className="min-w-0 space-y-1">
                        <p className="text-isi font-medium text-teks">
                          {namaInsiden(i.jenis)}
                          {i.cedera ? <span className="text-bahaya"> · ada cedera</span> : null}
                        </p>
                        {i.kronologi ? <p className="text-label text-teks-2">{i.kronologi as string}</p> : null}
                        {i.tindakan_diambil ? <p className="text-label text-teks-2">Tindakan: {i.tindakan_diambil as string}</p> : null}
                        <p className="text-[12px] text-samar">
                          {namaSite.get(i.site_id as string)} · {nama.get(i.pelapor_id as string)} · {waktu(i.created_at as string)} WIB
                          {foto.map((f, k) => (
                            <span key={f}>
                              {" · "}
                              <a href={`/api/kantor/berkas?path=${encodeURIComponent(f)}`} target="_blank" rel="noreferrer" className="text-aksen hover:underline">
                                foto {k + 1}
                              </a>
                            </span>
                          ))}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <Lencana nada={n}>{l}</Lencana>
                        <TombolUnduh href={`/api/dokumen/insiden/${i.id}`} jenis="pdf" label="Laporan PDF" />
                        {kelola && i.status === "dilaporkan" && <TombolAksi aksi="insiden_status" payload={{ id: i.id, status: "diselidiki" }} label="Mulai selidiki" />}
                        {kelola && i.status !== "ditutup" && (
                          <TombolAksi aksi="insiden_status" payload={{ id: i.id, status: "ditutup" }} label="Tutup" alasan={{ label: "Tindakan perbaikan yang sudah dilakukan", wajib: true }} kunciAlasan="tindakan" />
                        )}
                        {bolehKelola(ctx, "insiden", proyekSite.get(i.site_id as string)) && <Kelola jenis="insiden" id={i.id as string} terkunci={i.status === "ditutup"} />}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Bagian>
        </div>
      )}

      {tab === "izin" && <Izin ctx={ctx} sidQ={sidQ} namaSite={namaSite} nama={nama} sites={(sites ?? []) as { id: string; nama: string }[]} />}
      {tab === "harian" && <Harian ctx={ctx} sidQ={sidQ} namaSite={namaSite} nama={nama} />}
    </>
  );
}

const butirGagal = (b: unknown) => (Array.isArray(b) ? b.filter((x) => x && typeof x === "object" && (x as { ok?: boolean }).ok === false).length : 0);

type Ctx = Awaited<ReturnType<typeof konteksKantor>>;

async function Izin({
  ctx,
  sidQ,
  namaSite,
  nama,
  sites,
}: {
  ctx: Ctx;
  sidQ: string[];
  namaSite: Map<string, string>;
  nama: Map<string, string>;
  sites: { id: string; nama: string }[];
}) {
  const [{ data: izin }, { data: padam }] = await Promise.all([
    terbukaDanTerbaru(() => ctx.sb.from("work_permits").select("id, site_id, nomor, jenis, pemasang_id, mulai, selesai, status").in("site_id", sidQ).order("mulai", { ascending: false }), (q) => q.eq("status", "aktif").gte("selesai", new Date().toISOString()), 60),
    terbukaDanTerbaru(() => ctx.sb.from("outage_windows").select("id, site_id, nomor_izin, batas_padam, cek_orang_1, cek_orang_2, siap_energize, dilaporkan_at").in("site_id", sidQ).order("batas_padam", { ascending: false }), (q) => q.eq("siap_energize", false), 30),
  ]);
  const ck = (c: unknown) => (c as { nama?: string } | null)?.nama;
  return (
    <div className="space-y-5">
      <Bagian judul="Jendela padam" keterangan="Siap energize hanya setelah dua orang berbeda memeriksa dari aplikasi.">
        {(padam ?? []).length === 0 ? (
          <Kosong>Belum ada jendela padam.</Kosong>
        ) : (
          <Tabel kepala={["Izin", "Batas padam", "Pemeriksa", "Status", ""]}>
            {(padam ?? []).map((p) => (
              <tr key={p.id as string}>
                <Sel>
                  {p.nomor_izin as string}
                  <Sub>{namaSite.get(p.site_id as string)}</Sub>
                </Sel>
                <Sel>{waktu(p.batas_padam as string)} WIB</Sel>
                <Sel>{[ck(p.cek_orang_1), ck(p.cek_orang_2)].filter(Boolean).join(" dan ") || <span className="text-samar">Belum ada</span>}</Sel>
                <Sel>
                  <Lencana nada={p.siap_energize ? "baik" : Date.parse(p.batas_padam as string) < Date.now() ? "bahaya" : "peringatan"}>
                    {p.siap_energize ? "Siap energize" : Date.parse(p.batas_padam as string) < Date.now() ? "Lewat batas" : "Menunggu pemeriksaan"}
                  </Lencana>
                </Sel>
                <Sel kanan>
                  {!p.siap_energize && !ck(p.cek_orang_1) && bolehKelola(ctx, "padam") && <Kelola jenis="padam" id={p.id as string} />}
                </Sel>
              </tr>
            ))}
          </Tabel>
        )}
      </Bagian>
      {sites.length > 0 && (
        <Bagian judul="Jendela padam baru" keterangan="Tim site menerima kabar dan memeriksa dari aplikasi. Batas padam dalam WIB.">
          <FormAksi
            aksi="padam_buat"
            bisaTutup="Buat jendela padam"
            tombol="Simpan jendela padam"
            berhasil="Jendela padam dibuat, tim site sudah dikabari"
            isian={[
              { nama: "siteId", label: "Site", tipe: "pilih", wajib: true, opsi: sites.map((s) => ({ nilai: s.id, label: s.nama })) },
              { nama: "nomorIzin", label: "Nomor izin padam (dari PLN)", wajib: true },
              { nama: "batasPadam", label: "Batas padam (WIB)", tipe: "waktu", wajib: true },
            ]}
          />
        </Bagian>
      )}
      <Bagian judul="Izin kerja" keterangan="Pemasang gembok menandai dicabut dari aplikasi. HSE bisa mencabut dari sini bila pemasang berhalangan." aksi={bolehKelola(ctx, "izin_kerja") ? <Kelola jenis="izin_kerja" label="Buat izin kerja" utama /> : undefined}>
        {(izin ?? []).length === 0 ? (
          <Kosong>Belum ada izin kerja.</Kosong>
        ) : (
          <Tabel kepala={["Izin", "Pemasang LOTO", "Berlaku", "Status", ""]}>
            {(izin ?? []).map((w) => (
              <tr key={w.id as string}>
                <Sel>
                  {w.jenis as string}
                  <Sub>
                    {(w.nomor as string) ?? ""} · {namaSite.get(w.site_id as string)}
                  </Sub>
                </Sel>
                <Sel>{nama.get(w.pemasang_id as string) ?? "–"}</Sel>
                <Sel>{w.mulai ? `${waktu(w.mulai as string)}${w.selesai ? ` sampai ${waktu(w.selesai as string)}` : ""}` : "–"}</Sel>
                <Sel>
                  <Lencana nada={w.status === "aktif" ? "aksen" : "netral"}>{w.status === "aktif" ? "Aktif" : "Dicabut"}</Lencana>
                </Sel>
                <Sel kanan>
                  {w.status === "aktif" && (
                    <span className="inline-flex flex-wrap justify-end gap-2">
                      {punya(ctx, ["hse", "direktur"]) && <TombolAksi aksi="izin_kerja_cabut" payload={{ id: w.id }} label="Cabut" varian="bahaya" alasan={{ label: "Alasan dan siapa yang memastikan gembok sudah dilepas", wajib: true }} />}
                      {bolehKelola(ctx, "izin_kerja") && <Kelola jenis="izin_kerja" id={w.id as string} />}
                    </span>
                  )}
                </Sel>
              </tr>
            ))}
          </Tabel>
        )}
      </Bagian>
    </div>
  );
}

async function Harian({ ctx, sidQ, namaSite, nama }: { ctx: Ctx; sidQ: string[]; namaSite: Map<string, string>; nama: Map<string, string> }) {
  const tujuh = new Date(Date.now() + 7 * 3_600_000 - 7 * 86_400_000).toISOString().slice(0, 10);
  const [{ data: tbm }, { data: ftw }, { data: insp }] = await Promise.all([
    ctx.sb.from("toolbox_meetings").select("id, site_id, tanggal, topik, pemimpin_id, peserta, nomor_izin, loto_terpasang, pembumian_terpasang").in("site_id", sidQ).gte("tanggal", tujuh).order("tanggal", { ascending: false }),
    ctx.sb.from("fit_to_work_checks").select("id, employee_id, site_id, tanggal, tidur_cukup, tidak_sakit, tidak_obat_kantuk, siap_ketinggian, perlu_perhatian_hse").in("site_id", sidQ).gte("tanggal", tujuh).eq("perlu_perhatian_hse", true).order("tanggal", { ascending: false }),
    // batas-ok: riwayat terbaru, tidak ada yang perlu diputuskan
    ctx.sb.from("inspections").select("id, site_id, jenis, butir, catatan, petugas_id, created_at").in("site_id", sidQ).order("created_at", { ascending: false }).limit(20),
  ]);
  const JENIS: Record<string, string> = { k3: "Inspeksi K3", tamu: "Tamu proyek", limbah_b3: "Limbah B3" };
  return (
    <div className="space-y-5">
      <Bagian judul="Perlu perhatian HSE" keterangan="Cek kesiapan kerja 7 hari terakhir dengan jawaban tidak siap.">
        {(ftw ?? []).length === 0 ? (
          <Kosong>Semua pekerja menyatakan siap bekerja.</Kosong>
        ) : (
          <ul className="divide-y divide-garis">
            {(ftw ?? []).map((f) => (
              <li key={f.id as string} className="py-2.5 first:pt-0 last:pb-0">
                <p className="text-label font-medium text-teks">
                  {nama.get(f.employee_id as string)} · {namaSite.get(f.site_id as string)}
                </p>
                <p className="text-[12px] text-peringatan">
                  {[!f.tidur_cukup && "kurang tidur", !f.tidak_sakit && "sedang sakit", !f.tidak_obat_kantuk && "minum obat penyebab kantuk", !f.siap_ketinggian && "tidak siap kerja di ketinggian"].filter(Boolean).join(", ")}
                  <span className="text-samar"> · {formatTanggalPendek(f.tanggal as string, false)}</span>
                </p>
              </li>
            ))}
          </ul>
        )}
      </Bagian>
      <Bagian judul="Toolbox meeting 7 hari terakhir" aksi={bolehKelola(ctx, "toolbox") ? <Kelola jenis="toolbox" label="Catat toolbox" utama /> : undefined}>
        {(tbm ?? []).length === 0 ? (
          <Kosong>Belum ada toolbox meeting minggu ini.</Kosong>
        ) : (
          <Tabel kepala={["Topik", "Pemimpin", "Peserta", "Isolasi", ""]}>
            {(tbm ?? []).map((m) => (
              <tr key={m.id as string}>
                <Sel>
                  {m.topik as string}
                  <Sub>
                    {formatTanggalPendek(m.tanggal as string, false)} · {namaSite.get(m.site_id as string)}
                    {m.nomor_izin ? ` · ${m.nomor_izin}` : ""}
                  </Sub>
                </Sel>
                <Sel>{nama.get(m.pemimpin_id as string)}</Sel>
                <Sel>{((m.peserta as string[]) ?? []).length} orang</Sel>
                <Sel>{m.nomor_izin ? [m.loto_terpasang ? "LOTO" : null, m.pembumian_terpasang ? "pembumian" : null].filter(Boolean).join(" dan ") || <span className="text-bahaya">Belum lengkap</span> : "–"}</Sel>
                <Sel kanan>{bolehKelola(ctx, "toolbox") && <Kelola jenis="toolbox" id={m.id as string} />}</Sel>
              </tr>
            ))}
          </Tabel>
        )}
      </Bagian>
      <Bagian judul="Inspeksi terbaru" aksi={bolehKelola(ctx, "inspeksi") ? <Kelola jenis="inspeksi" label="Catat inspeksi" utama /> : undefined}>
        {(insp ?? []).length === 0 ? (
          <Kosong>Belum ada inspeksi.</Kosong>
        ) : (
          <ul className="divide-y divide-garis">
            {(insp ?? []).map((i) => (
              <li key={i.id as string} className="flex flex-wrap items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                <div className="min-w-0 flex-1">
                <p className="text-label font-medium text-teks">
                  {JENIS[i.jenis as string] ?? i.jenis} · {namaSite.get(i.site_id as string)}
                </p>
                <p className="text-[12px] text-samar">
                  {nama.get(i.petugas_id as string)} · {formatTanggalPendek(i.created_at as string, false)}
                  {butirGagal(i.butir) ? <span className="text-bahaya"> · {butirGagal(i.butir)} temuan</span> : null}
                  {i.catatan ? ` · ${i.catatan}` : ""}
                </p>
                </div>
                {bolehKelola(ctx, "inspeksi") && <Kelola jenis="inspeksi" id={i.id as string} />}
              </li>
            ))}
          </ul>
        )}
      </Bagian>
    </div>
  );
}
