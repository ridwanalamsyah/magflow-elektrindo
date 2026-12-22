/** Mengecilkan foto di peramban sebelum diunggah (sisi terpanjang 1600 px, JPG). PDF dikirim apa adanya. */
export async function kecilkanFoto(b: File, sisi = 1600): Promise<File> {
  if (!b.type.startsWith("image/")) return b;
  try {
    const g = await createImageBitmap(b, { imageOrientation: "from-image" });
    const skala = Math.min(1, sisi / Math.max(g.width, g.height));
    if (skala === 1 && b.size < 500_000 && /jpeg|png/.test(b.type)) return b;
    const c = document.createElement("canvas");
    c.width = Math.round(g.width * skala);
    c.height = Math.round(g.height * skala);
    const x = c.getContext("2d");
    if (!x) return b;
    x.fillStyle = "#fff";
    x.fillRect(0, 0, c.width, c.height);
    x.drawImage(g, 0, 0, c.width, c.height);
    g.close();
    const hasil = await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/jpeg", 0.82));
    return hasil ? new File([hasil], b.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" }) : b;
  } catch {
    return b;
  }
}
