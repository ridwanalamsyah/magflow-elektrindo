/** Dipanggil Next.js saat halaman server gagal dibuat; galat API dicatat di `tangani` (lib/server/konteks.ts). */
export async function onRequestError(e: unknown, req: { path?: string }) {
  const { catatGalatServer } = await import("./lib/server/galat.ts");
  await catatGalatServer(e, (req.path ?? "").split("?")[0]);
}
