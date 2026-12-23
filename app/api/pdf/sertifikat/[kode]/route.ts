import { rapikanTanggal } from "@/lib/format";
import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { buatKlienAdmin } from "@/lib/cloudflare/client";
import { urlDasarSitus } from "@/lib/cloudflare/env";
import { normalisasiKolom, type HasilKolom } from "@/lib/kontrak/uji";
import { buatDokumenResmi, namaPdf, responsPdf, type Blok } from "@/lib/server/pdf-dokumen";
import { cekBatasLajuPersisten, ipDari } from "@/lib/server/batas-laju";
import type { Profil } from "@/lib/server/pdf-tagihan";

const angka = (v: unknown) => (typeof v === "number" ? v.toLocaleString("id-ID", { maximumFractionDigits: 3 }) : String(v ?? "-"));

/**
 * GET /api/pdf/sertifikat/[kode]
 * Laporan hasil uji berkop resmi, satu template dengan dokumen perusahaan lain,
 * dengan QR ke halaman verifikasi publik. Tanpa cap/tanda tangan perusahaan karena rute ini publik.
 */
export async function GET(req: Request, context: { params: Promise<{ kode: string }> }) {
  const { kode } = await context.params;
  const kodeBersih = decodeURIComponent(kode).trim();
  if (!kodeBersih || kodeBersih.length > 80) {
    return NextResponse.json({ galat: "Kode laporan tidak valid." }, { status: 400 });
  }

  if (!(await cekBatasLajuPersisten(`sertifikat:${ipDari(req)}`, 30))) {
    return NextResponse.json({ galat: "Terlalu banyak permintaan. Tunggu 10 menit." }, { status: 429 });
  }

  let admin;
  try {
    admin = await buatKlienAdmin();
  } catch {
    return NextResponse.json({ galat: "Layanan belum siap." }, { status: 503 });
  }

  const [{ data: rec }, { data: profil }] = await Promise.all([
    admin
      .from("test_records")
      .select("kode_verif, template_id, judul, alat_ukur, saksi_klien, lulus, tanggal, hasil_json, sites(nama)")
      .eq("kode_verif", kodeBersih)
      .maybeSingle(),
    admin.from("profil_perusahaan").select("*").maybeSingle(),
  ]);
  if (!rec) return NextResponse.json({ galat: "Laporan uji tidak ditemukan." }, { status: 404 });
  if (!profil) return NextResponse.json({ galat: "Profil perusahaan belum diisi." }, { status: 500 });

  const { data: tpl } = rec.template_id
    ? await admin.from("test_templates").select("kolom, batas_galat").eq("id", rec.template_id as string).maybeSingle()
    : { data: null };
  const kolom = new Map(normalisasiKolom(tpl?.kolom, Number(tpl?.batas_galat ?? 0.5)).map((k) => [k.kode, k]));

  const relasi = rec.sites as unknown as { nama?: string } | { nama?: string }[] | null;
  const lokasi = (Array.isArray(relasi) ? relasi[0]?.nama : relasi?.nama) ?? "-";
  const nomor = rec.kode_verif as string;
  const tanggal = rec.tanggal
    ? new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" }).format(new Date(rec.tanggal as string))
    : "-";

  const json = (rec.hasil_json && typeof rec.hasil_json === "object" ? rec.hasil_json : {}) as Record<string, unknown>;
  const blok: Blok[] = [
    {
      tipe: "ringkasan",
      item: [
        { label: "Hasil", nilai: rec.lulus ? "Lulus" : "Perlu tindak lanjut" },
        { label: "Tanggal uji", nilai: tanggal },
        { label: "Lokasi", nilai: lokasi },
      ],
    },
    {
      tipe: "kv",
      baris: [
        ["Pengujian", String(rec.judul ?? "-")],
        ["Alat uji", rapikanTanggal(String(rec.alat_ukur ?? "-"))],
        ["Saksi klien", String(rec.saksi_klien ?? "-")],
      ],
    },
    { tipe: "judul", teks: "Hasil pengukuran" },
  ];

  if (Array.isArray(json.hasil)) {
    blok.push({
      tipe: "tabel",
      kolom: [
        { judul: "No", lebar: 26, tengah: true },
        { judul: "Butir uji", lebar: 180 },
        { judul: "Nilai terukur", lebar: 90, kanan: true },
        { judul: "Penilaian", lebar: 150 },
        { judul: "Hasil", lebar: 60 },
      ],
      baris: (json.hasil as HasilKolom[]).map((h, i) => {
        const satuan = kolom.get(h.kode)?.satuan;
        const isian = h.masukan?.map((m) => `${m.label}: ${angka(m.nilai)}${m.satuan ? ` ${m.satuan}` : ""}`).join(" · ");
        return [String(i + 1), isian ? `${h.label}\n${isian}` : h.label, `${angka(h.nilai)}${satuan ? ` ${satuan}` : ""}`, h.keterangan, h.lulus ? "Lulus" : "Tidak lulus"];
      }),
    });
  } else {
    // Catatan lama hanya menyimpan pasangan nama dan nilai.
    blok.push({
      tipe: "tabel",
      kolom: [
        { judul: "No", lebar: 26, tengah: true },
        { judul: "Butir uji", lebar: 300 },
        { judul: "Nilai", lebar: 120, kanan: true },
      ],
      baris: Object.entries(json).map(([k, v], i) => {
        const nama = kolom.get(k)?.label ?? k.replace(/_/g, " ");
        return [String(i + 1), nama.charAt(0).toUpperCase() + nama.slice(1), angka(v)];
      }),
      kosong: "Rincian nilai pengukuran tidak tercatat.",
    });
  }

  const tautan = `${urlDasarSitus(req)}/verifikasi/${encodeURIComponent(nomor)}`;
  blok.push(
    { tipe: "jarak", tinggi: 6 },
    {
      tipe: "qr",
      gambar: new Uint8Array(await QRCode.toBuffer(tautan, { width: 300, margin: 0 })),
      judul: "Periksa keaslian laporan",
      teks: `Pindai kode ini, lalu cocokkan isinya dengan catatan kami.\n${tautan}`,
    },
  );

  const isi = await buatDokumenResmi({ profil: profil as unknown as Profil, judul: "Laporan Hasil Uji", nomor, blok });
  return responsPdf(isi, namaPdf("Laporan-uji", nomor), true);
}
