import { TombolAksi } from "@/components/kantor/aksi";
import { FormLembar } from "@/components/kantor/form-lembar";
import { Kelola } from "@/components/kantor/kelola";
import { Bagian, Kosong, Lencana, Sel, Sub, Tabel } from "@/components/kantor/ui";
import { TombolUnduh } from "@/components/kantor/unduh";
import { formatRupiah, formatTanggalPendek } from "@/lib/format";
import { KOLOM_UBAH } from "@/lib/kolom-barang";

type R = Record<string, unknown>;
const STATUS = { draf: ["Draf", "netral"], diajukan: ["Menunggu klien", "peringatan"], disetujui: ["Disetujui klien", "baik"], ditolak: ["Ditolak klien", "bahaya"] } as const;

export function TambahKurang({ kontrakId, ubah, berjalan, adaProyek, hariIni }: { kontrakId: string; ubah: R[]; berjalan: boolean; adaProyek: boolean; hariIni: string }) {
  return (
    <Bagian
      id="tambah-kurang"
      judul="Pekerjaan tambah kurang"
      keterangan={adaProyek ? "Nilai kontrak baru berubah setelah klien menandatangani persetujuannya di Portal Klien." : "Kontrak ini belum dikaitkan ke proyek, jadi klien belum bisa menyetujui lewat portal. Catat persetujuannya di sini setelah suratnya ditandatangani."}
      aksi={
        berjalan ? (
          <FormLembar
            label="Tambah perubahan"
            judul="Pekerjaan tambah kurang"
            aksi="ubah_buat"
            tetap={{ kontrakId }}
            tombol="Simpan draf"
            berhasil="Perubahan tersimpan"
            isian={[
              { nama: "judul", label: "Judul perubahan", wajib: true, lebar: "penuh" },
              { nama: "tanggal", label: "Tanggal", tipe: "tanggal", wajib: true, bawaan: hariIni },
              { nama: "hariTambah", label: "Tambahan waktu (hari)", tipe: "desimal", petunjuk: "Isi minus bila waktunya berkurang" },
              { nama: "rincian", label: "Pekerjaan", tipe: "baris", wajib: true, kolom: KOLOM_UBAH, ringkas: "ubah", tambah: "Tambah pekerjaan" },
              { nama: "alasan", label: "Alasan perubahan", tipe: "panjang" },
            ]}
          />
        ) : undefined
      }
    >
      {ubah.length === 0 ? (
        <Kosong>Belum ada perubahan pekerjaan.</Kosong>
      ) : (
        <Tabel kepala={["Perubahan", "Nilai", "Status", ""]} kanan={[1]}>
          {ubah.map((u) => {
            const [l, n] = STATUS[u.status as keyof typeof STATUS];
            const nilai = Number(u.nilai);
            const hari = Number(u.hari_tambah);
            return (
              <tr key={u.id as string}>
                <Sel>
                  {u.judul as string}
                  <Sub>{u.nomor as string} · {formatTanggalPendek(u.tanggal as string)}{hari ? ` · ${hari > 0 ? "tambah" : "kurang"} ${Math.abs(hari)} hari` : ""}</Sub>
                </Sel>
                <Sel kanan>
                  <span className={nilai < 0 ? "text-bahaya" : ""}>{nilai < 0 ? "−" : "+"}{formatRupiah(Math.abs(nilai))}</span>
                </Sel>
                <Sel>
                  <Lencana nada={n}>{l}</Lencana>
                  {u.penandatangan ? <Sub>{u.penandatangan as string}{u.ditandatangani_at ? `, ${formatTanggalPendek(u.ditandatangani_at as string)}` : ""}</Sub> : null}
                  {u.catatan_klien ? <Sub>{u.catatan_klien as string}</Sub> : null}
                </Sel>
                <Sel kanan>
                  <span className="inline-flex flex-wrap justify-end gap-2">
                    <TombolUnduh href={`/api/dokumen/kontrak_ubah/${u.id}`} jenis="pdf" label="PDF" />
                    {u.status === "draf" && berjalan && <TombolAksi aksi="ubah_ajukan" payload={{ id: u.id }} label="Ajukan ke klien" varian="utama" />}
                    {u.status === "diajukan" && (
                      <TombolAksi aksi="ubah_catat_setuju" payload={{ id: u.id }} label="Klien sudah setuju" alasan={{ label: "Nama yang menandatangani dari pihak klien", wajib: true }} kunciAlasan="penandatangan" />
                    )}
                    <Kelola jenis="kontrak_ubah" id={u.id as string} terkunci={u.status !== "draf"} />
                  </span>
                </Sel>
              </tr>
            );
          })}
        </Tabel>
      )}
    </Bagian>
  );
}
