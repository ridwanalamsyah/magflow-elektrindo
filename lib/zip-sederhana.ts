/**
 * Pembuat dan pembaca ZIP tanpa kompresi (foto dan .gz memang sudah terkompres). Dipakai di peramban
 * untuk cadangan lengkap, sehingga server cukup mengirim berkas satu per satu.
 */
const TABEL = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[i] = c >>> 0;
  }
  return t;
})();

export function crc32(b: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) c = TABEL[(c ^ b[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

const MAKS = 0xffffffff;

export class PenulisZip {
  private bagian: BlobPart[] = [];
  private pusat: Uint8Array<ArrayBuffer>[] = [];
  private posisi = 0;

  tambah(nama: string, isi: Uint8Array<ArrayBuffer>) {
    const n = new TextEncoder().encode(nama);
    const crc = crc32(isi);
    const kepala = (pusat: boolean) => {
      const b = new Uint8Array((pusat ? 46 : 30) + n.length);
      const v = new DataView(b.buffer);
      v.setUint32(0, pusat ? 0x02014b50 : 0x04034b50, true);
      const o = pusat ? 6 : 4;
      if (pusat) v.setUint16(4, 20, true);
      v.setUint16(o, 20, true);
      v.setUint16(o + 2, 0x0800, true); // nama UTF-8
      v.setUint16(o + 8, 0x21, true); // tanggal 1 Jan 1980
      v.setUint32(o + 10, crc, true);
      v.setUint32(o + 14, isi.length, true);
      v.setUint32(o + 18, isi.length, true);
      v.setUint16(o + 22, n.length, true);
      if (pusat) v.setUint32(42, this.posisi, true);
      b.set(n, pusat ? 46 : 30);
      return b;
    };
    const lokal = kepala(false);
    this.pusat.push(kepala(true));
    this.bagian.push(lokal, isi);
    this.posisi += lokal.length + isi.length;
    if (this.posisi > MAKS || this.pusat.length > 65_000) throw new Error("Cadangan terlalu besar untuk satu berkas ZIP.");
  }

  selesai(): Blob {
    const besar = this.pusat.reduce((n, p) => n + p.length, 0);
    const akhir = new Uint8Array(22);
    const v = new DataView(akhir.buffer);
    v.setUint32(0, 0x06054b50, true);
    v.setUint16(8, this.pusat.length, true);
    v.setUint16(10, this.pusat.length, true);
    v.setUint32(12, besar, true);
    v.setUint32(16, this.posisi, true);
    return new Blob([...this.bagian, ...this.pusat, akhir], { type: "application/zip" });
  }
}

export interface IsiZip {
  nama: string;
  ukuran: number;
  baca: () => Promise<Uint8Array<ArrayBuffer>>;
}

/** Membaca ZIP buatan PenulisZip. Tiap berkas baru dimuat saat diminta dan dicek CRC-nya. */
export async function bacaZip(z: Blob): Promise<IsiZip[]> {
  const ambil = async (a: number, b: number) => new Uint8Array(await z.slice(a, b).arrayBuffer());
  const ekor = await ambil(Math.max(0, z.size - 65_557), z.size);
  const ve = new DataView(ekor.buffer);
  let e = ekor.length - 22;
  while (e >= 0 && ve.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error("Berkas ini bukan ZIP yang utuh.");
  const jumlah = ve.getUint16(e + 10, true);
  const awal = ve.getUint32(e + 16, true);
  const p = await ambil(awal, awal + ve.getUint32(e + 12, true));
  const v = new DataView(p.buffer);
  const hasil: IsiZip[] = [];
  for (let i = 0, o = 0; i < jumlah; i++) {
    if (v.getUint32(o, true) !== 0x02014b50) throw new Error("Daftar isi ZIP rusak.");
    if (v.getUint16(o + 10, true) !== 0) throw new Error("ZIP ini bukan buatan Panel Kantor.");
    const [crc, ukuran] = [v.getUint32(o + 16, true), v.getUint32(o + 24, true)];
    const [n, x, k] = [v.getUint16(o + 28, true), v.getUint16(o + 30, true), v.getUint16(o + 32, true)];
    const lokal = v.getUint32(o + 42, true);
    hasil.push({
      nama: new TextDecoder().decode(p.subarray(o + 46, o + 46 + n)),
      ukuran,
      baca: async () => {
        const h = new DataView((await ambil(lokal, lokal + 30)).buffer);
        const mulai = lokal + 30 + h.getUint16(26, true) + h.getUint16(28, true);
        const isi = await ambil(mulai, mulai + ukuran);
        if (crc32(isi) !== crc) throw new Error("Ada berkas yang rusak di dalam cadangan.");
        return isi;
      },
    });
    o += 46 + n + x + k;
  }
  return hasil;
}
