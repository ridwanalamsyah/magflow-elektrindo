import { headers } from "next/headers";
import { ArsipkanSekarang, PilihKelompok, PutusDrive } from "@/components/kantor/drive";
import { Bagian } from "@/components/kantor/ui";
import { formatTanggalPendek } from "@/lib/format";
import { statusDrive } from "@/lib/server/drive-arsip";
import type { Konteks } from "@/lib/server/konteks";

const waktu = (iso: string) => `${formatTanggalPendek(iso)}, ${new Date(iso).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" })} WIB`;

const HASIL: Record<string, { baik: boolean; teks: string }> = {
  sambung: { baik: true, teks: "Google Drive tersambung. Tekan Salin sekarang untuk menyalin semua dokumen yang sudah ada." },
  batal: { baik: false, teks: "Izin tidak diberikan, jadi Google Drive belum tersambung." },
  izin: { baik: false, teks: "Izin Google Drive belum dicentang di halaman Google. Hubungkan lagi, lalu centang izinnya." },
  ulang: { baik: false, teks: "Waktu menyambungkan habis. Hubungkan lagi dari halaman ini." },
  gagal: { baik: false, teks: "Google menolak sambungan. Periksa GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, dan Google Drive API, lalu hubungkan lagi." },
};

export async function BagianDrive({ ctx, hasil }: { ctx: Konteks; hasil?: string }) {
  const s = await statusDrive(ctx);
  const kabar = hasil && Object.hasOwn(HASIL, hasil) ? HASIL[hasil] : null;
  const h = await headers();
  const asal = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host") ?? "magflow.co.id"}`;
  const d = s.sambungan;
  return (
    <div id="drive" className="scroll-mt-24">
      <Bagian judul="Google Drive" keterangan="Dokumen resmi tersimpan sendiri ke Google Drive kantor setiap jam, tertata per folder. Tombol unduh tetap ada, dan di sebelahnya muncul tombol Simpan ke Drive.">
        <div className="space-y-6">
          {kabar && (
            <p role={kabar.baik ? "status" : "alert"} className={`text-isi ${kabar.baik ? "text-baik" : "text-bahaya"}`}>
              {kabar.teks}
            </p>
          )}
          {!s.siap ? (
            <div className="space-y-4">
              <p className="text-isi text-teks">Belum disiapkan. Pemilik akun Google kantor perlu membuat kunci sambungan satu kali.</p>
              <details className="group">
                <summary className="cursor-pointer text-label font-medium text-aksen">Lihat langkahnya</summary>
                <ol className="mt-4 max-w-2xl list-decimal space-y-3 pl-5 text-label text-teks-2">
                  <li>Buka console.cloud.google.com dengan akun Google kantor, buat proyek bernama Magflow, lalu aktifkan Google Drive API.</li>
                  <li>Di Google Auth Platform, isi nama aplikasi dan email. Pada bagian Audience pilih External, lalu tekan Publish app.</li>
                  <li>
                    Pada bagian Clients, buat client jenis Web application. Isi Authorized redirect URI dengan:
                    <code className="mt-1.5 block rounded-lg bg-latar break-all px-3 py-2 text-teks">{asal}/api/kantor/drive/kembali</code>
                  </li>
                  <li>Di Cloudflare, buka Worker magflow, Settings, Variables and Secrets. Simpan Client ID sebagai GOOGLE_CLIENT_ID dan Client secret sebagai GOOGLE_CLIENT_SECRET, keduanya jenis Secret.</li>
                  <li>Muat ulang halaman ini, lalu tekan Hubungkan Google Drive.</li>
                </ol>
              </details>
            </div>
          ) : !d ? (
            <div className="space-y-3">
              <p className="max-w-2xl text-isi text-teks">Pilih akun Google kantor saat diminta. Panel hanya bisa membuka berkas yang dibuatnya sendiri, tidak isi Drive lainnya.</p>
              <a href="/api/kantor/drive/hubung" className="tombol tombol-utama">
                Hubungkan Google Drive
              </a>
            </div>
          ) : (
            <>
              {(d.putus || d.kendala) && (
                <p role="alert" className="text-isi text-bahaya">
                  {d.putus ? `${d.putus} Arsip berhenti sampai disambungkan ulang.` : `${d.kendala} Dicoba lagi tiap jam.`}
                </p>
              )}
              <dl className="grid gap-x-10 gap-y-4 sm:grid-cols-3">
                <div>
                  <dt className="text-label text-samar">Akun</dt>
                  <dd className="break-words text-isi text-teks">{d.email}</dd>
                  <dd className="text-label text-teks-2">Disambungkan {d.oleh}</dd>
                </div>
                <div>
                  <dt className="text-label text-samar">Tersimpan</dt>
                  <dd className="text-isi text-teks">{s.tersimpan.toLocaleString("id-ID")} berkas</dd>
                  <dd className="text-label text-teks-2">{s.terakhir ? `Terakhir ${waktu(s.terakhir)}` : "Menunggu giliran pertama"}</dd>
                </div>
                <div>
                  <dt className="text-label text-samar">Folder</dt>
                  <dd className="text-isi">
                    <a href={`https://drive.google.com/drive/folders/${encodeURIComponent(d.akar)}`} target="_blank" rel="noreferrer" className="font-medium text-aksen hover:underline">
                      Buka Magflow Panel
                    </a>
                  </dd>
                </div>
              </dl>
              <div className="flex flex-wrap gap-2">
                {d.putus ? (
                  <a href="/api/kantor/drive/hubung" className="tombol tombol-utama">
                    Sambungkan ulang
                  </a>
                ) : (
                  <ArsipkanSekarang />
                )}
                <PutusDrive />
              </div>
              {s.gagal.length > 0 && (
                <div>
                  <p className="text-label font-medium text-teks">Belum berhasil disalin</p>
                  <ul className="mt-2 space-y-1.5 text-label text-teks-2">
                    {s.gagal.map((g, i) => (
                      <li key={i}>
                        <span className="text-teks">{g.nama}</span>. {g.pesan}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <PilihKelompok key={d.kelompok.join()} awal={d.kelompok} />
            </>
          )}
        </div>
      </Bagian>
    </div>
  );
}
