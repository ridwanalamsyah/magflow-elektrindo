import { getCloudflareContext } from "@opennextjs/cloudflare";
import { VERSI_APLIKASI } from "@/lib/versi-aplikasi";

/** Tersedia di Workers: aliran dengan panjang tetap, supaya peramban tahu ukuran unduhan. */
declare const FixedLengthStream: new (panjang: number) => TransformStream<Uint8Array, Uint8Array>;

export const dynamic = "force-dynamic";

/**
 * Unduhan aplikasi Android. Satu berkas statis Cloudflare maksimal 25 MiB, jadi APK disimpan sebagai beberapa
 * potongan (`npm run pecah-apk`) dan disambung kembali di sini tanpa ditampung di memori.
 */
export async function GET(req: Request) {
  const { env } = await getCloudflareContext({ async: true });
  const aset = (env as unknown as { ASSETS: { fetch: (u: URL) => Promise<Response> } }).ASSETS;
  const { bagian, ukuran, nama } = VERSI_APLIKASI;
  const { readable, writable } = new FixedLengthStream(ukuran);

  const pertama = await aset.fetch(new URL("/unduh/bagian/1.bin", req.url));
  if (!pertama.ok || !pertama.body) return new Response("Berkas aplikasi tidak ditemukan.", { status: 404 });

  const alirkan = async () => {
    await pertama.body!.pipeTo(writable, { preventClose: true });
    for (let i = 2; i <= bagian; i++) {
      const r = await aset.fetch(new URL(`/unduh/bagian/${i}.bin`, req.url));
      if (!r.ok || !r.body) throw new Error(`Potongan aplikasi ${i} tidak ditemukan`);
      await r.body.pipeTo(writable, { preventClose: true });
    }
    await writable.close();
  };
  // Pengunjung yang membatalkan unduhan juga masuk ke sini; tidak perlu dicatat.
  alirkan().catch((e) => writable.abort(e).catch(() => undefined));

  return new Response(readable, {
    headers: {
      "Content-Type": "application/vnd.android.package-archive",
      "Content-Disposition": `attachment; filename="magflow-fieldops-${nama}.apk"`,
      "Content-Length": String(ukuran),
      "Cache-Control": "public, max-age=300, must-revalidate",
    },
  });
}
