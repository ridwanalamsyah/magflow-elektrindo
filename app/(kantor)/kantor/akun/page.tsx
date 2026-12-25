import Link from "next/link";
import { DuaLangkah } from "@/components/kantor/dua-langkah";
import { PerangkatMasuk } from "@/components/web/perangkat-masuk";
import { GantiSandi } from "@/components/web/ganti-sandi";
import { PilihTema } from "@/components/kantor/tema";
import { Bagian, Kepala } from "@/components/kantor/ui";
import { LABEL_PERAN } from "@/lib/peran";
import { konteksKantor, punyaGlobal } from "@/lib/server/kantor";
import { peranWajibDuaLangkah } from "@/lib/server/konteks";

export const dynamic = "force-dynamic";

export default async function AkunSaya() {
  const ctx = await konteksKantor();
  const { data: totp } = await ctx.admin.from("employee_totp").select("aktif, kode_cadangan").eq("employee_id", ctx.pegawai.id).maybeSingle();
  const peran = [...new Set(ctx.peran.map((p) => LABEL_PERAN[p.role]))];

  return (
    <>
      <Kepala judul="Akun saya" keterangan="Data akun dan keamanan masuk Panel Kantor." />
      <div className="space-y-5">
        <Bagian judul="Profil">
          <dl className="grid gap-x-8 gap-y-3 text-isi sm:grid-cols-2">
            {[
              ["Nama", ctx.pegawai.nama],
              ["Jabatan", ctx.pegawai.jabatan ?? "–"],
              ["Email", ctx.pegawai.email ?? "–"],
              ["Nomor HP", ctx.pegawai.no_hp ?? "–"],
              ["Peran", peran.join(", ") || "–"],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="text-label text-samar">{k}</dt>
                <dd className="text-teks">{v}</dd>
              </div>
            ))}
          </dl>
          {punyaGlobal(ctx, ["hr", "direktur"]) ? (
            <div className="mt-4 flex flex-wrap gap-2">
              <Link prefetch={false} href={`/kantor/tim/${ctx.pegawai.id}`} className="tombol tombol-kedua !min-h-9 !px-3.5 text-label">
                Ubah data saya
              </Link>
              <Link prefetch={false} href="/kantor/akses" className="tombol tombol-kedua !min-h-9 !px-3.5 text-label">
                Atur akun dan peran
              </Link>
            </div>
          ) : (
            <p className="mt-4 text-label text-samar">Data diri diubah oleh HR atau direktur.</p>
          )}
        </Bagian>
        <Bagian judul="Tampilan" keterangan="Berlaku di perangkat ini saja. Situs dan portal tidak ikut berubah.">
          <PilihTema />
        </Bagian>
        <Bagian judul="Kata sandi" keterangan="Ganti bila Anda masih memakai kata sandi awal.">
          <GantiSandi />
        </Bagian>
        <Bagian
          judul="Verifikasi dua langkah"
          keterangan="Lapisan pengaman tambahan: selain kata sandi, masuk Panel Kantor meminta 6 angka dari aplikasi autentikator di HP Anda. Wajib untuk direktur, keuangan, dan HR."
        >
          <DuaLangkah aktif={Boolean(totp?.aktif)} wajib={peranWajibDuaLangkah(ctx.peran)} sisaCadangan={((totp?.kode_cadangan as string[] | null) ?? []).length} />
        </Bagian>
        <Bagian id="perangkat" judul="Perangkat yang sedang masuk" keterangan="Anda mendapat pemberitahuan bila akun ini dipakai masuk dari perangkat baru. Keluarkan yang tidak Anda kenal, lalu ganti kata sandi.">
          <PerangkatMasuk />
        </Bagian>
      </div>
    </>
  );
}
