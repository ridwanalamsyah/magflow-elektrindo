import { TombolAksi } from "@/components/kantor/aksi";
import { formatTanggalPendek } from "@/lib/format";
import { buatKlienAdmin, buatKlienServer } from "@/lib/cloudflare/client";
import { daftarPerangkat } from "@/lib/server/perangkat-masuk";

const jam = (s: string) => `${formatTanggalPendek(s)}, ${new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit" }).format(new Date(s))}`;

/** Perangkat yang sedang masuk dengan akun ini, dengan tombol untuk mengeluarkannya. */
export async function PerangkatMasuk() {
  const { data } = await (await buatKlienServer()).auth.getClaims();
  if (!data?.claims.sub) return null;
  const daftar = await daftarPerangkat(await buatKlienAdmin(), data.claims.sub as string, data.claims.sid as string | undefined);
  return (
    <div className="space-y-4">
      <ul className="divide-y divide-garis">
        {daftar.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3 first:pt-0">
            <div className="min-w-0">
              <p className="text-isi font-medium text-teks">{p.nama}</p>
              <p className="text-[12px] text-samar">Masuk {jam(p.masuk)}{p.ini ? "" : `, terakhir dipakai ${jam(p.dilihat)}`}</p>
            </div>
            {p.ini ? <span className="text-label font-medium text-baik">Perangkat ini</span> : <TombolAksi aksi="sesi_keluarkan" payload={{ id: p.id }} label="Keluarkan" varian="bahaya" />}
          </li>
        ))}
      </ul>
      {daftar.filter((p) => !p.ini).length > 1 && <TombolAksi aksi="sesi_keluarkan_lain" payload={{}} label="Keluarkan semua perangkat lain" varian="bahaya" tahan />}
    </div>
  );
}
