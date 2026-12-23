/**
 * Membuang data tersembunyi (lokasi GPS, tipe HP, waktu, gambar mini) dari foto JPG dan PNG sebelum disimpan.
 * Piksel tidak disentuh. Arah putar foto dipertahankan supaya foto tidak miring.
 */
const gabung = (b: Uint8Array[]) => {
  const h = new Uint8Array(b.reduce((n, x) => n + x.length, 0));
  let o = 0;
  for (const x of b) {
    h.set(x, o);
    o += x.length;
  }
  return h;
};

/** Nilai tag Orientation (0x0112) dari segmen APP1 Exif; 1 bila tidak ada. */
function arahPutar(app1: Uint8Array): number {
  const v = new DataView(app1.buffer, app1.byteOffset, app1.byteLength);
  if (app1.length < 26 || String.fromCharCode(...app1.subarray(4, 8)) !== "Exif") return 1;
  const t = 10;
  const kecil = v.getUint16(t) === 0x4949;
  const ifd = t + v.getUint32(t + 4, kecil);
  if (ifd + 2 > app1.length) return 1;
  const n = v.getUint16(ifd, kecil);
  for (let i = 0; i < n && ifd + 2 + i * 12 + 12 <= app1.length; i++) {
    const e = ifd + 2 + i * 12;
    if (v.getUint16(e, kecil) === 0x0112) {
      const a = v.getUint16(e + 8, kecil);
      return a >= 1 && a <= 8 ? a : 1;
    }
  }
  return 1;
}

const exifArah = (a: number) =>
  new Uint8Array([0xff, 0xe1, 0, 34, 0x45, 0x78, 0x69, 0x66, 0, 0, 0x4d, 0x4d, 0, 0x2a, 0, 0, 0, 8, 0, 1, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, a, 0, 0, 0, 0, 0, 0]);

function bersihJpg(b: Uint8Array): Uint8Array {
  const hasil: Uint8Array[] = [b.subarray(0, 2)];
  let arah = 1;
  let i = 2;
  while (i + 4 <= b.length && b[i] === 0xff) {
    const m = b[i + 1];
    if (m === 0xda) break; // awal data gambar
    const akhir = i + 2 + ((b[i + 2] << 8) | b[i + 3]);
    if (akhir > b.length || akhir < i + 4) return b;
    const seg = b.subarray(i, akhir);
    if (m === 0xe1) arah = arah === 1 ? arahPutar(seg) : arah;
    else if (m !== 0xed && m !== 0xfe) hasil.push(seg);
    i = akhir;
  }
  if (arah !== 1) hasil.splice(1, 0, exifArah(arah));
  hasil.push(b.subarray(i));
  return gabung(hasil);
}

function bersihPng(b: Uint8Array): Uint8Array {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const hasil: Uint8Array[] = [b.subarray(0, 8)];
  let i = 8;
  while (i + 12 <= b.length) {
    const akhir = i + 12 + v.getUint32(i);
    if (akhir > b.length) return b;
    if (!["eXIf", "tEXt", "iTXt", "zTXt", "tIME"].includes(String.fromCharCode(...b.subarray(i + 4, i + 8)))) hasil.push(b.subarray(i, akhir));
    i = akhir;
  }
  return gabung(hasil);
}

export function bersihkanFoto(b: Uint8Array): Uint8Array {
  if (b[0] === 0xff && b[1] === 0xd8) return bersihJpg(b);
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return bersihPng(b);
  return b;
}
