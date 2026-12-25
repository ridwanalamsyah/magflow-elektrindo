import Link from "next/link";
import { Angka, Bagian, Kepala, Kosong, Sel, Sub, Tabel } from "@/components/kantor/ui";
import { TombolUnduh } from "@/components/kantor/unduh";
import { KELOMPOK_UMUR } from "@/lib/barang";
import { formatRupiah, formatRupiahRingkas, formatTanggalPendek } from "@/lib/format";
import type { konteksKantor } from "@/lib/server/kantor";
import { muatPiutang } from "@/lib/server/piutang";
import { pesanPenagihan } from "@/lib/server/pesan-tagihan";

const NADA = { belum: "", h30: "text-peringatan", h60: "text-peringatan", h90: "text-bahaya", lebih: "font-semibold text-bahaya" } as const;

export async function UmurPiutang({ ctx }: { ctx: Awaited<ReturnType<typeof konteksKantor>> }) {
  const { daftar, kontak } = await muatPiutang(ctx.admin);
  const total = daftar.reduce((n, k) => n + k.total, 0);
  const lewat = total - daftar.reduce((n, k) => n + k.per.belum, 0);
  const lama = daftar.reduce((n, k) => n + k.per.h90 + k.per.lebih, 0);
  return (
    <>
      <Kepala
        judul="Umur piutang"
        keterangan="Tagihan yang belum masuk, dikelompokkan per klien menurut lamanya lewat jatuh tempo. Transfer sebagian dan potongan pajak sudah dikurangkan."
        aksi={<TombolUnduh href="/api/kantor/ekspor/piutang" />}
        angka={
          <>
            <Angka label="Belum dibayar" nilai={formatRupiahRingkas(total)} ket={`${daftar.reduce((n, k) => n + k.invoice.length, 0)} tagihan`} />
            <Angka label="Sudah lewat tempo" nilai={formatRupiahRingkas(lewat)} nada={lewat ? "peringatan" : undefined} />
            <Angka label="Lewat lebih dari 60 hari" nilai={formatRupiahRingkas(lama)} nada={lama ? "bahaya" : undefined} />
            <Angka label="Klien menunggak" nilai={daftar.filter((k) => k.terlama > 0).length} />
          </>
        }
      />
      {daftar.length === 0 ? (
        <Bagian>
          <Kosong>Semua tagihan sudah dibayar.</Kosong>
        </Bagian>
      ) : (
        <div className="space-y-5">
          <Bagian rapat judul="Per klien">
            <div className="px-5">
              <Tabel kepala={["Klien", ...KELOMPOK_UMUR.map((k) => k.label), "Total"]} kanan={[1, 2, 3, 4, 5, 6]}>
                {daftar.map((k) => (
                  <tr key={k.klien}>
                    <Sel>
                      {k.klien}
                      <Sub>{k.terlama > 0 ? `Paling lama lewat ${k.terlama} hari` : "Belum ada yang lewat tempo"}</Sub>
                    </Sel>
                    {KELOMPOK_UMUR.map((u) => (
                      <Sel key={u.kunci} kanan>
                        {k.per[u.kunci] ? <span className={NADA[u.kunci]}>{formatRupiah(k.per[u.kunci])}</span> : <span className="text-samar">–</span>}
                      </Sel>
                    ))}
                    <Sel kanan>
                      <span className="font-semibold">{formatRupiah(k.total)}</span>
                    </Sel>
                  </tr>
                ))}
              </Tabel>
            </div>
          </Bagian>
          <Bagian rapat judul="Tagihan yang perlu ditagih" keterangan="Paling lama lewat tempo di atas. Pesan WhatsApp sudah terisi; Anda membaca dan mengirimnya sendiri.">
            <div className="px-5">
              <Tabel kepala={["Tagihan", "Klien", "Sisa", "Jatuh tempo", ""]} kanan={[2]} ringkas={2}>
                {daftar
                  .flatMap((k) => k.invoice.map((i) => ({ ...i, klien: k.klien })))
                  .sort((a, b) => b.hari - a.hari)
                  .map((i) => {
                    const c = kontak.get(i.id);
                    return (
                      <tr key={i.id}>
                        <Sel>{i.nomor}</Sel>
                        <Sel>{i.klien}</Sel>
                        <Sel kanan>{formatRupiah(i.sisa)}</Sel>
                        <Sel>
                          {formatTanggalPendek(i.jatuhTempo)}
                          <Sub><span className={i.hari > 60 ? "text-bahaya" : i.hari > 0 ? "text-peringatan" : ""}>{i.hari > 0 ? `Lewat ${i.hari} hari` : i.hari === 0 ? "Hari ini" : `${-i.hari} hari lagi`}</span></Sub>
                        </Sel>
                        <Sel kanan>
                          <a href={pesanPenagihan({ nomor: i.nomor, nominal: i.sisa, jatuhTempo: i.jatuhTempo, lewat: i.hari > 0, kontak: c?.nama ?? null, hp: c?.hp ?? null })} target="_blank" rel="noreferrer" className="tombol tombol-kedua !min-h-9 !px-3.5 text-label whitespace-nowrap">
                            Ingatkan klien
                          </a>
                        </Sel>
                      </tr>
                    );
                  })}
              </Tabel>
            </div>
            <div className="border-t border-garis px-5 py-3 text-label text-samar">
              Pembayaran dicatat di <Link prefetch={false} href="/kantor/keuangan?tab=bank" className="text-aksen hover:underline">Mutasi bank</Link> atau <Link prefetch={false} href="/kantor/keuangan?saring=belum" className="text-aksen hover:underline">Tagihan</Link>.
            </div>
          </Bagian>
        </div>
      )}
    </>
  );
}
