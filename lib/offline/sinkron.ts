"use client";

import { dbLokal, type ItemAntrean, type StatusSinkron, type TabelTujuan } from "./db";
import { buatClientBrowser } from "@/lib/supabase/client";

export interface RingkasanSinkron {
  tersimpan: number;
  dikirim: number;
  gagal: number;
  terkirim: number;
  statusUtama: StatusSinkron;
}

/** Ringkasan status antrean lokal untuk badge sinkron yang selalu terlihat di HP. */
export async function ambilRingkasanSinkron(): Promise<RingkasanSinkron> {
  if (typeof window === "undefined") {
    return { tersimpan: 0, dikirim: 0, gagal: 0, terkirim: 0, statusUtama: "terkirim" };
  }
  const semua = await dbLokal.antrean.toArray();
  let tersimpan = 0;
  let dikirim = 0;
  let gagal = 0;
  let terkirim = 0;
  for (const item of semua) {
    if (item.status === "tersimpan") tersimpan++;
    else if (item.status === "dikirim") dikirim++;
    else if (item.status === "gagal") gagal++;
    else terkirim++;
  }
  const statusUtama: StatusSinkron =
    dikirim > 0 ? "dikirim" : tersimpan + gagal > 0 ? "tersimpan" : "terkirim";
  return { tersimpan, dikirim, gagal, terkirim, statusUtama };
}

/** Simpan data ke antrean lokal, lalu coba kirim bila ada sinyal. */
export async function simpanKeAntrean(
  tabel: TabelTujuan,
  data: Record<string, unknown>,
  opsi: { cobaKirim?: boolean } = { cobaKirim: true },
): Promise<string> {
  const id = (data.id as string) ?? crypto.randomUUID();
  await dbLokal.antrean.add({
    id,
    tabel,
    data: { ...data, id },
    dibuat: Date.now(),
    status: "tersimpan",
    percobaan: 0,
  });
  if (opsi.cobaKirim !== false && typeof navigator !== "undefined" && navigator.onLine) {
    void kirimAntrean();
  }
  return id;
}

let sedangMengirim = false;

/**
 * Kirim antrean berurutan (foto dulu, lalu baris datanya).
 * Konflik: data server menang (upsert ignoreDuplicates), kecuali waktu absen
 * offline yang tetap memakai waktu_hp dari HP.
 */
export async function kirimAntrean(): Promise<void> {
  if (sedangMengirim || typeof window === "undefined" || !navigator.onLine) return;
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return;
  sedangMengirim = true;
  const supabase = buatClientBrowser();
  try {
    const daftar = await dbLokal.antrean
      .where("status")
      .anyOf("tersimpan", "gagal")
      .sortBy("dibuat");

    for (const item of daftar) {
      await dbLokal.antrean.update(item.id, { status: "dikirim" });
      try {
        await kirimFoto(item, supabase);
        const { error } = await supabase
          .from(item.tabel)
          .upsert(item.data, { onConflict: "id", ignoreDuplicates: true });
        if (error) throw error;
        await dbLokal.antrean.update(item.id, { status: "terkirim", galat: undefined });
      } catch (e) {
        await dbLokal.antrean.update(item.id, {
          status: "gagal",
          percobaan: item.percobaan + 1,
          galat: e instanceof Error ? e.message : String(e),
        });
      }
    }
  } finally {
    sedangMengirim = false;
  }
}

async function kirimFoto(
  item: ItemAntrean,
  supabase: ReturnType<typeof buatClientBrowser>,
) {
  const fotos = await dbLokal.foto.where("antreanId").equals(item.id).toArray();
  for (const f of fotos) {
    if (f.status === "terkirim") continue;
    const { error } = await supabase.storage
      .from(f.bucket)
      .upload(f.path, f.blob, { contentType: "image/jpeg", upsert: false });
    if (error && !/exists/i.test(error.message)) throw error;
    await dbLokal.foto.update(f.id, { status: "terkirim" });
  }
}
