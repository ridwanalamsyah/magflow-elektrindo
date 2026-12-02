/**
 * Kompres foto di HP (maksimal 400 KB) dan tempel watermark jam server,
 * nama site, serta koordinat langsung di canvas (PRD 1.2 & 1.5).
 */

const BATAS_BYTE = 400 * 1024;

export interface InfoWatermark {
  waktuTeks: string; // mis. "07.42 WIB · 1 Des 2026"
  namaSite: string; // mis. "GI 150 kV Sukarame"
  lat?: number | null;
  lng?: number | null;
  offline?: boolean;
}

/** Ambil frame dari <video> atau <HTMLImageElement>, beri watermark, kompres <= 400 KB. */
export async function buatFotoWatermark(
  sumber: HTMLVideoElement | HTMLImageElement,
  info: InfoWatermark,
): Promise<Blob> {
  const sw = "videoWidth" in sumber ? sumber.videoWidth : sumber.naturalWidth;
  const sh = "videoHeight" in sumber ? sumber.videoHeight : sumber.naturalHeight;

  const maksSisi = 960;
  const skala = sw && sh ? Math.min(1, maksSisi / Math.max(sw, sh)) : 1;
  const w = Math.max(320, Math.round((sw || 640) * skala));
  const h = Math.max(320, Math.round((sh || 480) * skala));

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas tidak tersedia");

  ctx.drawImage(sumber, 0, 0, w, h);
  gambarWatermark(ctx, w, h, info);
  return kompresCanvas(canvas);
}

/** Membuat foto bukti ringan saat kamera tidak tersedia (mode uji lokal). */
export async function buatFotoWatermarkPlaceholder(info: InfoWatermark): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = 480;
  canvas.height = 640;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#0E1A33";
  ctx.fillRect(0, 0, 480, 640);
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.font = "500 18px sans-serif";
  ctx.fillText("PT. Magflow Elektrindo Persada", 24, 52);
  ctx.font = "400 14px sans-serif";
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  ctx.fillText("Simulasi foto absen (mode uji lokal)", 24, 78);
  gambarWatermark(ctx, 480, 640, info);
  return kompresCanvas(canvas);
}

function gambarWatermark(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  info: InfoWatermark,
) {
  const pad = Math.round(w * 0.03);
  const tinggiPita = Math.max(58, Math.round(h * 0.13));
  ctx.fillStyle = "rgba(14, 26, 51, 0.72)";
  ctx.fillRect(0, h - tinggiPita, w, tinggiPita);

  const fontBesar = Math.max(13, Math.round(w * 0.026));
  const fontKecil = Math.max(11, Math.round(w * 0.021));

  ctx.fillStyle = "#FFFFFF";
  ctx.font = `600 ${fontBesar}px Inter, system-ui, sans-serif`;
  ctx.fillText(
    `${info.namaSite} · ${info.waktuTeks}${info.offline ? " (jam HP, offline)" : ""}`,
    pad,
    h - tinggiPita + fontBesar + 10,
  );

  const koord =
    info.lat != null && info.lng != null
      ? `${info.lat.toFixed(6)}, ${info.lng.toFixed(6)}`
      : "Koordinat tidak tersedia";
  ctx.fillStyle = "rgba(255, 255, 255, 0.82)";
  ctx.font = `400 ${fontKecil}px Inter, system-ui, sans-serif`;
  ctx.fillText(
    `PT. Magflow Elektrindo Persada · ${koord}`,
    pad,
    h - tinggiPita + fontBesar + fontKecil + 20,
  );
}

async function kompresCanvas(canvas: HTMLCanvasElement): Promise<Blob> {
  let kualitas = 0.82;
  let blob = await keBlob(canvas, kualitas);
  while (blob.size > BATAS_BYTE && kualitas > 0.35) {
    kualitas -= 0.12;
    blob = await keBlob(canvas, kualitas);
  }
  return blob;
}

function keBlob(canvas: HTMLCanvasElement, kualitas: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Gagal mengompres foto"))),
      "image/jpeg",
      kualitas,
    );
  });
}
