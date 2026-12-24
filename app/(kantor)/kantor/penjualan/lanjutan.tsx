import { saranKlien } from "@/lib/server/klien-tersimpan";
import { Kelola } from "@/components/kantor/kelola";
import { bolehKelola } from "@/lib/server/kelola-data";
import { FormAksi, TombolAksi } from "@/components/kantor/aksi";
import { Bagian, Kosong, Lencana, Sel, Sub, Tabel } from "@/components/kantor/ui";
import { formatRupiah, formatRupiahRingkas, formatTanggalPendek } from "@/lib/format";
import { terbukaDanTerbaru } from "@/lib/server/daftar";
import type { konteksKantor } from "@/lib/server/kantor";

type Ctx = Awaited<ReturnType<typeof konteksKantor>>;
type R = Record<string, unknown>;
type N = "netral" | "baik" | "peringatan" | "bahaya" | "aksen";

const STATUS: Record<string, readonly [string, N]> = {
  pantau: ["Dipantau", "netral"],
  daftar: ["Mendaftar", "aksen"],
  submit: ["Dokumen masuk", "peringatan"],
  menang: ["Menang", "baik"],
  kalah: ["Kalah", "netral"],
  batal: ["Batal", "netral"],
};
const LANJUT: Record<string, { ke: string; label: string }[]> = {
  pantau: [{ ke: "daftar", label: "Ikut daftar" }],
  daftar: [{ ke: "submit", label: "Dokumen sudah masuk" }],
  submit: [
    { ke: "menang", label: "Menang" },
    { ke: "kalah", label: "Kalah" },
  ],
};

export async function Tender({ ctx }: { ctx: Ctx }) {
  const [{ data }, { data: tutup }] = await Promise.all([
    terbukaDanTerbaru(() => ctx.sb.from("tenders").select("id, nama, pemberi, nilai_hps, batas, status, catatan, created_at").order("batas", { ascending: false }), (q) => q.in("status", ["pantau", "daftar", "submit"]), 200),
    ctx.sb.from("tenders").select("status").in("status", ["menang", "kalah"]),
  ]);
  const rows = (data ?? []) as R[];
  const kini = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
  const seminggu = new Date(Date.now() + 7 * 3_600_000 + 7 * 86_400_000).toISOString().slice(0, 10);
  const aktif = rows.filter((r) => ["pantau", "daftar", "submit"].includes(r.status as string)).sort((a, b) => String(a.batas ?? "").localeCompare(String(b.batas ?? "")));
  const selesai = rows.filter((r) => !["pantau", "daftar", "submit"].includes(r.status as string));
  const tertutup = tutup ?? [];
  const menang = tertutup.filter((r) => r.status === "menang");

  const tabel = (daftar: R[], bisaUbah: boolean) => (
    <Tabel kepala={["Paket", "Nilai HPS", "Batas pemasukan", "Status", ""]} kanan={[1]}>
      {daftar.map((r) => {
        const [l, n] = STATUS[r.status as string] ?? [String(r.status), "netral"];
        const batas = r.batas as string | null;
        const lewat = batas && batas < kini && bisaUbah;
        const dekat = batas && !lewat && batas <= seminggu && bisaUbah;
        return (
          <tr key={r.id as string}>
            <Sel>
              <span className="font-medium">{r.nama as string}</span>
              <Sub>{[r.pemberi, r.catatan].filter(Boolean).join(" · ")}</Sub>
            </Sel>
            <Sel kanan>{r.nilai_hps ? formatRupiah(Number(r.nilai_hps)) : "–"}</Sel>
            <Sel>
              {batas ? <span className={lewat ? "text-bahaya" : dekat ? "font-medium text-peringatan" : ""}>{formatTanggalPendek(batas)}</span> : <span className="text-samar">–</span>}
              {lewat ? <Sub>Sudah lewat</Sub> : dekat ? <Sub>Kurang dari 7 hari</Sub> : null}
            </Sel>
            <Sel>
              <Lencana nada={n}>{l}</Lencana>
            </Sel>
            <Sel kanan>
              {(bisaUbah || bolehKelola(ctx, "tender")) && (
                <span className="inline-flex flex-wrap justify-end gap-2">
                  {(LANJUT[r.status as string] ?? []).map((x) => (
                    <TombolAksi key={x.ke} aksi="tender_status" payload={{ id: r.id, status: x.ke }} label={x.label} varian={x.ke === "kalah" ? "kedua" : undefined} />
                  ))}
                  {bolehKelola(ctx, "tender") && <Kelola jenis="tender" id={r.id as string} />}
                </span>
              )}
            </Sel>
          </tr>
        );
      })}
    </Tabel>
  );

  return (
    <div className="space-y-5">
      <p className="text-label text-teks-2">
          {aktif.length} tender berjalan · nilai HPS {formatRupiahRingkas(aktif.reduce((a, r) => a + Number(r.nilai_hps ?? 0), 0))} · menang {menang.length} dari {tertutup.length || 0} yang selesai. Pengingat otomatis dikirim mulai 3 hari sebelum batas.
      </p>
      <Bagian judul="Tender berjalan" rapat={aktif.length > 0}>
        {aktif.length === 0 ? <Kosong>Belum ada tender yang dipantau.</Kosong> : <div className="px-5">{tabel(aktif, true)}</div>}
      </Bagian>
      <Bagian judul="Catat tender baru" keterangan="Dari LPSE, undangan PLN, atau info mitra.">
        <FormAksi
          aksi="tender_buat"
          bisaTutup="Tambah tender"
          tombol="Simpan tender"
          berhasil="Tender tersimpan"
          isian={[
            { nama: "nama", label: "Nama paket", wajib: true, petunjuk: "Mis. Pekerjaan uji proteksi GI 150 kV Cikarang" },
            { nama: "pemberi", label: "Pemberi kerja", wajib: true, saran: await saranKlien(ctx), petunjuk: "Mis. PLN UIT JBT, PT Siemens" },
            { nama: "nilaiHps", label: "Nilai HPS", tipe: "rupiah" },
            { nama: "batas", label: "Batas pemasukan dokumen", tipe: "tanggal" },
            { nama: "catatan", label: "Catatan", tipe: "panjang", petunjuk: "Syarat SBU/KBLI, link LPSE, jadwal aanwijzing" },
          ]}
        />
      </Bagian>
      {selesai.length > 0 && (
        <Bagian judul="Selesai" rapat>
          <div className="px-5">{tabel(selesai, false)}</div>
        </Bagian>
      )}
    </div>
  );
}

/** Survei atap PLTS yang dikirim teknisi dari aplikasi, bahan untuk membuat penawaran. */
export async function SurveiAtap({ ctx }: { ctx: Ctx }) {
  const [{ data }, { data: emp }] = await Promise.all([
    // batas-ok: riwayat survei terbaru
    ctx.sb.from("roof_surveys").select("id, nama_lokasi, klien, lat, lng, luas_atap_m2, jenis_atap, orientasi, kemiringan_deg, catatan, foto_url, surveyor_id, created_at").order("created_at", { ascending: false }).limit(200),
    ctx.admin.from("employees").select("id, nama"),
  ]);
  const nama = new Map((emp ?? []).map((e) => [e.id as string, e.nama as string]));
  const kelola = bolehKelola(ctx, "survei");
  if (!data?.length)
    return (
      <Bagian>
        <Kosong>Belum ada survei atap. Survei diisi teknisi dari aplikasi, menu Survei PLTS.</Kosong>
      </Bagian>
    );
  return (
    <Bagian rapat>
      <div className="px-5">
        <Tabel kepala={["Lokasi", "Atap", "Foto", "Surveyor", ""]}>
          {data.map((r) => {
            const foto = (r.foto_url as string[] | null) ?? [];
            return (
              <tr key={r.id as string}>
                <Sel>
                  <span className="font-medium">{r.nama_lokasi as string}</span>
                  {r.klien ? <Sub>{r.klien as string}</Sub> : null}
                  {r.lat !== null && r.lng !== null && (
                    <Sub>
                      <a href={`https://www.google.com/maps?q=${r.lat},${r.lng}`} target="_blank" rel="noreferrer" className="text-aksen hover:underline">
                        Buka peta
                      </a>
                    </Sub>
                  )}
                </Sel>
                <Sel>
                  {Number(r.luas_atap_m2).toLocaleString("id-ID")} m², {r.jenis_atap as string}
                  <Sub>
                    Hadap {r.orientasi as string}, miring {Number(r.kemiringan_deg).toLocaleString("id-ID")}°
                  </Sub>
                  {r.catatan ? <Sub>{r.catatan as string}</Sub> : null}
                </Sel>
                <Sel>
                  {foto.length === 0 ? (
                    <span className="text-samar">–</span>
                  ) : (
                    <span className="flex flex-wrap gap-x-3 gap-y-1">
                      {foto.map((f, i) => (
                        <a key={f} href={`/api/kantor/berkas?path=${encodeURIComponent(f)}`} target="_blank" rel="noreferrer" className="text-aksen hover:underline">
                          Foto {i + 1}
                        </a>
                      ))}
                    </span>
                  )}
                </Sel>
                <Sel>
                  {nama.get(r.surveyor_id as string) ?? "–"}
                  <Sub>{formatTanggalPendek(r.created_at as string)}</Sub>
                </Sel>
                <Sel kanan>{kelola && <Kelola jenis="survei" id={r.id as string} />}</Sel>
              </tr>
            );
          })}
        </Tabel>
      </div>
    </Bagian>
  );
}
