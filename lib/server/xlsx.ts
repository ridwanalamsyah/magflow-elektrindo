/**
 * Penulis berkas Excel (.xlsx, Office Open XML) tanpa pustaka luar — jalan di Cloudflare Workers & Node.
 *
 * Tiap lembar berisi kop (nama perusahaan, judul, keterangan), kepala kolom berwarna, data dengan
 * format angka/Rupiah/tanggal asli Excel, baris total (rumus SUM), kolom kepala dibekukan, dan filter.
 */

export type TipeKolom = "teks" | "angka" | "rupiah" | "tanggal" | "waktu" | "persen" | "desimal";
export type Sel = string | number | boolean | null | undefined;

export interface Kolom {
  judul: string;
  tipe?: TipeKolom;
  /** Lebar dalam karakter; bila kosong dihitung dari isi. */
  lebar?: number;
  /** Jumlahkan kolom ini di baris total (hanya kolom angka). */
  total?: boolean;
}

export interface Lembar {
  nama: string;
  kolom: Kolom[];
  baris: Sel[][];
  keterangan?: string;
}

export interface Buku {
  perusahaan: string;
  judul: string;
  keterangan?: string;
  lembar: Lembar[];
}

const TIPE: TipeKolom[] = ["teks", "angka", "rupiah", "tanggal", "waktu", "persen", "desimal"];
const BARIS_KEPALA = 5;

// ---------- XML ----------

function esc(s: string): string {
  return s
    // Karakter kendali tidak sah di XML 1.0.
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function namaKolom(i: number): string {
  let s = "";
  for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
}

/** Tanggal/waktu → nomor seri Excel (zona Asia/Jakarta untuk stempel waktu). */
function seriExcel(v: string, tipe: "tanggal" | "waktu"): number | null {
  const tglSaja = /^\d{4}-\d{2}-\d{2}$/.test(v);
  const ms = Date.parse(tglSaja ? `${v}T00:00:00Z` : v);
  if (Number.isNaN(ms)) return null;
  const lokal = tglSaja ? ms : ms + 7 * 3_600_000;
  const seri = lokal / 86_400_000 + 25569;
  return tipe === "tanggal" ? Math.floor(seri) : Math.round(seri * 1440) / 1440;
}

// Gaya: 0 bawaan, 1 nama perusahaan, 2 judul, 3 keterangan, 4 kepala, lalu per tipe (biasa, total).
const idxGaya = (tipe: TipeKolom, total: boolean) => 5 + TIPE.indexOf(tipe) * 2 + (total ? 1 : 0);
const GAYA_KEPALA_KANAN = 5 + TIPE.length * 2;

function gayaXml(): string {
  const numFmt: Record<TipeKolom, number> = { teks: 49, angka: 3, rupiah: 164, tanggal: 165, waktu: 166, persen: 167, desimal: 4 };
  const xf = (fmt: number, font: number, border: number, bungkus: boolean) =>
    `<xf numFmtId="${fmt}" fontId="${font}" fillId="0" borderId="${border}" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment vertical="top"${bungkus ? ' wrapText="1"' : ""}/></xf>`;
  const dataXf = TIPE.flatMap((t) => [xf(numFmt[t], 0, 1, t === "teks"), xf(numFmt[t], 1, 2, false)]);
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<numFmts count="4"><numFmt numFmtId="164" formatCode="&quot;Rp&quot;#,##0"/><numFmt numFmtId="165" formatCode="dd mmm yyyy"/><numFmt numFmtId="166" formatCode="dd mmm yyyy hh:mm"/><numFmt numFmtId="167" formatCode="0.0&quot;%&quot;"/></numFmts>
<fonts count="6">
<font><sz val="10"/><color rgb="FF18181B"/><name val="Arial"/></font>
<font><b/><sz val="10"/><color rgb="FF18181B"/><name val="Arial"/></font>
<font><b/><sz val="14"/><color rgb="FF15499A"/><name val="Arial"/></font>
<font><b/><sz val="12"/><color rgb="FF0E1A33"/><name val="Arial"/></font>
<font><i/><sz val="9"/><color rgb="FF71717A"/><name val="Arial"/></font>
<font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Arial"/></font>
</fonts>
<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0E1A33"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="3">
<border><left/><right/><top/><bottom/><diagonal/></border>
<border><left/><right/><top/><bottom style="thin"><color rgb="FFE4E4E7"/></bottom><diagonal/></border>
<border><left/><right/><top style="medium"><color rgb="FF0E1A33"/></top><bottom style="medium"><color rgb="FF0E1A33"/></bottom><diagonal/></border>
</borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="${6 + dataXf.length}">
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/>
<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1"/>
<xf numFmtId="0" fontId="4" fillId="0" borderId="0" xfId="0" applyFont="1"/>
<xf numFmtId="0" fontId="5" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>
${dataXf.join("\n")}
<xf numFmtId="0" fontId="5" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="right" vertical="center" wrapText="1"/></xf>
</cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;
}

function selXml(ref: string, v: Sel, tipe: TipeKolom, total: boolean): string {
  const s = idxGaya(tipe, total);
  if (v === null || v === undefined || v === "") return `<c r="${ref}" s="${s}"/>`;
  if (tipe === "tanggal" || tipe === "waktu") {
    const n = typeof v === "number" ? v : seriExcel(String(v), tipe);
    if (n !== null) return `<c r="${ref}" s="${s}"><v>${n}</v></c>`;
  } else if (tipe !== "teks") {
    const bersih =
      tipe === "angka" || tipe === "rupiah"
        ? String(v).replace(/[^\d-]/g, "") // titik ribuan gaya Indonesia
        : String(v).replace(/\./g, "").replace(",", ".").replace(/[^\d.-]/g, "");
    const n = typeof v === "number" ? v : bersih === "" || bersih === "-" ? NaN : Number(bersih);
    if (Number.isFinite(n)) return `<c r="${ref}" s="${s}"><v>${n}</v></c>`;
  }
  const teks = typeof v === "boolean" ? (v ? "Ya" : "Tidak") : String(v);
  return `<c r="${ref}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${esc(teks)}</t></is></c>`;
}

function lembarXml(buku: Buku, l: Lembar, dibuat: string): string {
  const n = l.kolom.length;
  const akhir = namaKolom(Math.max(n - 1, 0));
  const lebar = l.kolom.map((k, i) => {
    if (k.lebar) return k.lebar;
    const isi = [k.judul.length, ...l.baris.slice(0, 300).map((b) => String(b[i] ?? "").length)];
    const dasar = k.tipe === "rupiah" ? 16 : k.tipe === "tanggal" ? 13 : k.tipe === "waktu" ? 17 : 8;
    return Math.min(60, Math.max(dasar, ...isi) + 2);
  });
  const baris: string[] = [];
  const kop = (r: number, teks: string, gaya: number) =>
    `<row r="${r}"><c r="A${r}" s="${gaya}" t="inlineStr"><is><t xml:space="preserve">${esc(teks)}</t></is></c></row>`;
  baris.push(kop(1, buku.perusahaan, 1));
  baris.push(kop(2, buku.judul + (buku.lembar.length > 1 ? ` — ${l.nama}` : ""), 2));
  baris.push(kop(3, [l.keterangan ?? buku.keterangan, `Dibuat ${dibuat}`].filter(Boolean).join(" · "), 3));
  baris.push(
    `<row r="${BARIS_KEPALA}" ht="22" customHeight="1">${l.kolom
      .map((k, i) => {
        const kanan = k.tipe && k.tipe !== "teks" && k.tipe !== "tanggal" && k.tipe !== "waktu";
        return `<c r="${namaKolom(i)}${BARIS_KEPALA}" s="${kanan ? GAYA_KEPALA_KANAN : 4}" t="inlineStr"><is><t>${esc(k.judul)}</t></is></c>`;
      })
      .join("")}</row>`,
  );
  l.baris.forEach((b, j) => {
    const r = BARIS_KEPALA + 1 + j;
    baris.push(`<row r="${r}">${l.kolom.map((k, i) => selXml(`${namaKolom(i)}${r}`, b[i], k.tipe ?? "teks", false)).join("")}</row>`);
  });
  const adaTotal = l.kolom.some((k) => k.total) && l.baris.length > 0;
  if (adaTotal) {
    const r = BARIS_KEPALA + 1 + l.baris.length;
    const dari = BARIS_KEPALA + 1;
    const sampai = r - 1;
    baris.push(
      `<row r="${r}">${l.kolom
        .map((k, i) => {
          const ref = `${namaKolom(i)}${r}`;
          const s = idxGaya(k.tipe ?? "teks", true);
          if (k.total) return `<c r="${ref}" s="${s}"><f>SUM(${namaKolom(i)}${dari}:${namaKolom(i)}${sampai})</f></c>`;
          if (i === 0) return `<c r="${ref}" s="${s}" t="inlineStr"><is><t>Total</t></is></c>`;
          return `<c r="${ref}" s="${s}"/>`;
        })
        .join("")}</row>`,
    );
  }
  const rTerakhir = BARIS_KEPALA + Math.max(l.baris.length, 1);
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>
<dimension ref="A1:${akhir}${rTerakhir + (adaTotal ? 1 : 0)}"/>
<sheetViews><sheetView workbookViewId="0" showGridLines="0"><pane ySplit="${BARIS_KEPALA}" topLeftCell="A${BARIS_KEPALA + 1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
<sheetFormatPr defaultRowHeight="15"/>
<cols>${lebar.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join("")}</cols>
<sheetData>${baris.join("")}</sheetData>
${l.baris.length ? `<autoFilter ref="A${BARIS_KEPALA}:${akhir}${rTerakhir}"/>` : ""}
<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/>
<pageSetup paperSize="9" orientation="${n > 6 ? "landscape" : "portrait"}" fitToWidth="1" fitToHeight="0"/>
<headerFooter><oddFooter>&amp;L${esc(buku.perusahaan)}&amp;RHalaman &amp;P dari &amp;N</oddFooter></headerFooter>
</worksheet>`;
}

function namaLembarAman(s: string, dipakai: Set<string>): string {
  let n = s.replace(/[\][:*?/\\]/g, " ").trim().slice(0, 31) || "Lembar";
  for (let i = 2; dipakai.has(n.toLowerCase()); i++) n = `${n.slice(0, 28)} ${i}`;
  dipakai.add(n.toLowerCase());
  return n;
}

// ---------- ZIP ----------

const TABEL_CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(d: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < d.length; i++) c = TABEL_CRC[(c ^ d[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

async function kempis(d: Uint8Array): Promise<Uint8Array | null> {
  if (typeof CompressionStream === "undefined") return null;
  try {
    const s = new Blob([d as BlobPart]).stream().pipeThrough(new CompressionStream("deflate-raw"));
    return new Uint8Array(await new Response(s).arrayBuffer());
  } catch {
    return null;
  }
}

async function zip(berkas: { nama: string; isi: string }[]): Promise<Uint8Array> {
  const enc = new TextEncoder();
  const lokal: Uint8Array[] = [];
  const pusat: Uint8Array[] = [];
  let ofset = 0;
  for (const b of berkas) {
    const nama = enc.encode(b.nama);
    const mentah = enc.encode(b.isi);
    const kecil = await kempis(mentah);
    const pakaiKempis = kecil !== null && kecil.length < mentah.length;
    const data = pakaiKempis ? kecil! : mentah;
    const crc = crc32(mentah);
    const metode = pakaiKempis ? 8 : 0;
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true);
    h.setUint16(4, 20, true);
    h.setUint16(6, 0x0800, true); // nama berkas UTF-8
    h.setUint16(8, metode, true);
    h.setUint16(10, 0, true);
    h.setUint16(12, 0x21, true); // 1980-01-01
    h.setUint32(14, crc, true);
    h.setUint32(18, data.length, true);
    h.setUint32(22, mentah.length, true);
    h.setUint16(26, nama.length, true);
    h.setUint16(28, 0, true);
    lokal.push(new Uint8Array(h.buffer), nama, data);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true);
    c.setUint16(4, 20, true);
    c.setUint16(6, 20, true);
    c.setUint16(8, 0x0800, true);
    c.setUint16(10, metode, true);
    c.setUint16(12, 0, true);
    c.setUint16(14, 0x21, true);
    c.setUint32(16, crc, true);
    c.setUint32(20, data.length, true);
    c.setUint32(24, mentah.length, true);
    c.setUint16(28, nama.length, true);
    c.setUint32(42, ofset, true);
    pusat.push(new Uint8Array(c.buffer), nama);
    ofset += 30 + nama.length + data.length;
  }
  const ukuranPusat = pusat.reduce((n, p) => n + p.length, 0);
  const e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true);
  e.setUint16(8, berkas.length, true);
  e.setUint16(10, berkas.length, true);
  e.setUint32(12, ukuranPusat, true);
  e.setUint32(16, ofset, true);
  const bagian = [...lokal, ...pusat, new Uint8Array(e.buffer)];
  const hasil = new Uint8Array(bagian.reduce((n, p) => n + p.length, 0));
  let i = 0;
  for (const p of bagian) {
    hasil.set(p, i);
    i += p.length;
  }
  return hasil;
}

// ---------- Buku kerja ----------

export async function buatXlsx(buku: Buku): Promise<Uint8Array> {
  const dibuat = new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeStyle: "short", timeZone: "Asia/Jakarta" }).format(new Date()) + " WIB";
  const dipakai = new Set<string>();
  const lembar = (buku.lembar.length ? buku.lembar : [{ nama: "Data", kolom: [{ judul: "Keterangan" }], baris: [["Tidak ada data"]] }]).map((l) => ({
    ...l,
    nama: namaLembarAman(l.nama, dipakai),
  }));
  const berkas = [
    {
      nama: "[Content_Types].xml",
      isi: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>${lembar
        .map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`)
        .join("")}</Types>`,
    },
    {
      nama: "_rels/.rels",
      isi: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`,
    },
    {
      nama: "docProps/core.xml",
      isi: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${esc(buku.judul)}</dc:title><dc:creator>${esc(buku.perusahaan)}</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${new Date().toISOString().slice(0, 19)}Z</dcterms:created></cp:coreProperties>`,
    },
    {
      nama: "xl/workbook.xml",
      isi: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView/></bookViews><sheets>${lembar
        .map((l, i) => `<sheet name="${esc(l.nama)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`)
        .join("")}</sheets><definedNames>${lembar
        .map((l, i) =>
          l.baris.length
            ? `<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">'${esc(l.nama).replace(/'/g, "''")}'!$A$${BARIS_KEPALA}:$${namaKolom(l.kolom.length - 1)}$${BARIS_KEPALA + l.baris.length}</definedName>`
            : "",
        )
        .join("")}</definedNames></workbook>`,
    },
    {
      nama: "xl/_rels/workbook.xml.rels",
      isi: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${lembar
        .map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`)
        .join("")}<Relationship Id="rId${lembar.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    },
    { nama: "xl/styles.xml", isi: gayaXml() },
    ...lembar.map((l, i) => ({ nama: `xl/worksheets/sheet${i + 1}.xml`, isi: lembarXml(buku, l, dibuat) })),
  ];
  return zip(berkas);
}

/** Nama berkas aman untuk header Content-Disposition. */
export function namaBerkas(dasar: string, ekstensi: string): string {
  const s = dasar
    .normalize("NFKD")
    .replace(/[^\w\s.-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 80);
  return `${s || "Magflow"}.${ekstensi}`;
}

export function responsXlsx(isi: Uint8Array, nama: string): Response {
  return new Response(isi as BodyInit, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${namaBerkas(nama, "xlsx")}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
