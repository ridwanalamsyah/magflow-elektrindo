import { FormAksi, TombolAksi } from "@/components/kantor/aksi";
import { Bagian, Kosong, Lencana, Sel, Sub, Tabel } from "@/components/kantor/ui";
import { TombolUnduh } from "@/components/kantor/unduh";
import { formatRupiah, formatRupiahRingkas, formatTanggalPendek } from "@/lib/format";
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
  const { data } = await ctx.sb.from("tenders").select("id, nama, pemberi, nilai_hps, batas, status, catatan, created_at").order("batas", { ascending: true }).limit(200);
  const rows = (data ?? []) as R[];
  const kini = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
  const seminggu = new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10);
  const aktif = rows.filter((r) => ["pantau", "daftar", "submit"].includes(r.status as string));
  const selesai = rows.filter((r) => !["pantau", "daftar", "submit"].includes(r.status as string));
  const menang = selesai.filter((r) => r.status === "menang");
  const tertutup = selesai.filter((r) => r.status === "menang" || r.status === "kalah");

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
              {bisaUbah && (
                <span className="inline-flex flex-wrap justify-end gap-2">
                  {(LANJUT[r.status as string] ?? []).map((x) => (
                    <TombolAksi key={x.ke} aksi="tender_status" payload={{ id: r.id, status: x.ke }} label={x.label} varian={x.ke === "kalah" ? "kedua" : undefined} />
                  ))}
                  <TombolAksi aksi="tender_status" payload={{ id: r.id, status: "batal" }} label="Batal" varian="bahaya" tahan />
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-label text-teks-2">
          {aktif.length} tender berjalan · nilai HPS {formatRupiahRingkas(aktif.reduce((a, r) => a + Number(r.nilai_hps ?? 0), 0))} · menang {menang.length} dari {tertutup.length || 0} yang selesai. Pengingat otomatis dikirim mulai 3 hari sebelum batas.
        </p>
        <TombolUnduh href="/api/kantor/ekspor/tender" />
      </div>
      <Bagian judul="Tender berjalan" rapat={aktif.length > 0}>
        {aktif.length === 0 ? <Kosong>Belum ada tender yang dipantau.</Kosong> : <div className="px-5 pt-2">{tabel(aktif, true)}</div>}
      </Bagian>
      <Bagian judul="Catat tender baru" keterangan="Dari LPSE, undangan PLN, atau info mitra.">
        <FormAksi
          aksi="tender_buat"
          bisaTutup="Tambah tender"
          tombol="Simpan tender"
          berhasil="Tender tersimpan"
          isian={[
            { nama: "nama", label: "Nama paket", wajib: true, petunjuk: "Mis. Pekerjaan uji proteksi GI 150 kV Cikarang" },
            { nama: "pemberi", label: "Pemberi kerja", wajib: true, petunjuk: "Mis. PLN UIT JBT, PT Siemens" },
            { nama: "nilaiHps", label: "Nilai HPS", tipe: "rupiah" },
            { nama: "batas", label: "Batas pemasukan dokumen", tipe: "tanggal" },
            { nama: "catatan", label: "Catatan", tipe: "panjang", petunjuk: "Syarat SBU/KBLI, link LPSE, jadwal aanwijzing" },
          ]}
        />
      </Bagian>
      {selesai.length > 0 && (
        <Bagian judul="Selesai" rapat>
          <div className="px-5 pt-2">{tabel(selesai, false)}</div>
        </Bagian>
      )}
    </div>
  );
}
