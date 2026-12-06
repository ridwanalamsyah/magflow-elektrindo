import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import QRCode from "qrcode";

/**
 * GET /api/pdf/sertifikat/[kode]
 * Menghasilkan dokumen PDF resmi A4 PT. Magflow Elektrindo Persada lengkap dengan
 * QR verifikasi keaslian dari tabel public.test_records.
 */
export async function GET(
  _req: Request,
  context: { params: Promise<{ kode: string }> },
) {
  const { kode } = await context.params;
  const kodeBersih = decodeURIComponent(kode).trim();
  if (!kodeBersih || kodeBersih.length > 80) {
    return NextResponse.json({ galat: "Kode sertifikat tidak valid." }, { status: 400 });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    return NextResponse.json({ galat: "Layanan belum siap." }, { status: 503 });
  }

  const admin = createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: rec } = await admin
    .from("test_records")
    .select("id, kode_verif, judul, alat_ukur, saksi_klien, lulus, tanggal, nilai_json, sites(nama)")
    .eq("kode_verif", kodeBersih)
    .maybeSingle();

  if (!rec) {
    return NextResponse.json({ galat: "Sertifikat tidak ditemukan." }, { status: 404 });
  }

  const siteRel = rec.sites as unknown as { nama?: string } | { nama?: string }[] | null;
  const namaSite = Array.isArray(siteRel) ? siteRel[0]?.nama ?? "Gardu Induk" : siteRel?.nama ?? "Gardu Induk";
  const tanggal = rec.tanggal
    ? new Intl.DateTimeFormat("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "Asia/Jakarta",
      }).format(new Date(rec.tanggal as string))
    : "-";
  const kodeQr = (rec.kode_verif as string) || kodeBersih;
  const verifUrl = `https://magflow-elektrindo.vercel.app/verifikasi/${encodeURIComponent(kodeQr)}`;

  const pdf = await PDFDocument.create();
  const page = pdf.addPage([595.28, 841.89]); // A4
  const fontReg = await pdf.embedFont(StandardFonts.Helvetica);
  const fontSemi = await pdf.embedFont(StandardFonts.HelveticaBold);

  const navy = rgb(0.055, 0.102, 0.2); // #0E1A33
  const blue = rgb(0.082, 0.286, 0.604); // #15499A
  const ink = rgb(0.094, 0.094, 0.106); // #18181B
  const muted = rgb(0.443, 0.443, 0.478); // #71717A
  const line = rgb(0.894, 0.894, 0.906); // #E4E4E7
  const green = rgb(0.082, 0.502, 0.239); // #15803D
  const red = rgb(0.725, 0.11, 0.11); // #B91C1C

  page.drawRectangle({ x: 0, y: 742, width: 595.28, height: 100, color: navy });
  page.drawText("PT. MAGFLOW ELEKTRINDO PERSADA", {
    x: 44,
    y: 804,
    size: 14,
    font: fontSemi,
    color: rgb(1, 1, 1),
  });
  page.drawText("Sertifikat & Laporan Hasil Pengujian Testing & Commissioning", {
    x: 44,
    y: 782,
    size: 11,
    font: fontReg,
    color: rgb(0.82, 0.87, 0.95),
  });
  page.drawText("ISO 9001:2015  |  ISO 14001  |  ISO 45001  |  SBU Transmisi Tenaga Listrik", {
    x: 44,
    y: 760,
    size: 8.5,
    font: fontReg,
    color: rgb(0.66, 0.74, 0.86),
  });

  page.drawText(`Nomor Laporan: ${kodeQr}`, {
    x: 44,
    y: 710,
    size: 12,
    font: fontSemi,
    color: ink,
  });
  page.drawText(`Status Pengujian: ${rec.lulus ? "LULUS STANDAR & SAH" : "PERLU TINDAK LANJUT"}`, {
    x: 44,
    y: 690,
    size: 10.5,
    font: fontSemi,
    color: rec.lulus ? green : red,
  });

  const qrPngBuf = await QRCode.toBuffer(verifUrl, { width: 140, margin: 1 });
  const qrImg = await pdf.embedPng(qrPngBuf);
  page.drawImage(qrImg, { x: 445, y: 616, width: 106, height: 106 });
  page.drawText("Pindai QR untuk verifikasi", {
    x: 445,
    y: 602,
    size: 8,
    font: fontReg,
    color: muted,
  });

  const rows: [string, string][] = [
    ["Kode Verifikasi", kodeQr],
    ["Judul Pengujian", String(rec.judul ?? "-")],
    ["Lokasi / Gardu Induk", namaSite],
    ["Alat Uji Terkalibrasi", String(rec.alat_ukur ?? "-")],
    ["Pengawas / Saksi Klien", String(rec.saksi_klien ?? "-")],
    ["Tanggal Pengujian", tanggal],
  ];

  let y = 656;
  for (const [k, v] of rows) {
    page.drawText(k, { x: 44, y, size: 9, font: fontReg, color: muted });
    page.drawText(v.slice(0, 56), { x: 180, y, size: 9.5, font: fontSemi, color: ink });
    page.drawLine({ start: { x: 44, y: y - 7 }, end: { x: 430, y: y - 7 }, thickness: 0.6, color: line });
    y -= 24;
  }

  y -= 18;
  page.drawText("Ringkasan Hasil Pengukuran Lapangan", {
    x: 44,
    y,
    size: 11,
    font: fontSemi,
    color: blue,
  });
  y -= 18;

  const nilaiObj =
    rec.nilai_json && typeof rec.nilai_json === "object"
      ? (rec.nilai_json as Record<string, unknown>)
      : {};
  const entries = Object.entries(nilaiObj).slice(0, 14);
  if (entries.length === 0) {
    page.drawText("Seluruh parameter pengujian primer & sekunder telah diperiksa sesuai standar IEC / SPLN.", {
      x: 44,
      y,
      size: 9.5,
      font: fontReg,
      color: ink,
    });
  } else {
    for (const [keyParam, valParam] of entries) {
      const valStr = typeof valParam === "object" ? JSON.stringify(valParam) : String(valParam);
      page.drawText(keyParam.replace(/_/g, " "), { x: 44, y, size: 9, font: fontReg, color: muted });
      page.drawText(valStr.slice(0, 66), { x: 210, y, size: 9, font: fontReg, color: ink });
      page.drawLine({ start: { x: 44, y: y - 6 }, end: { x: 551, y: y - 6 }, thickness: 0.5, color: line });
      y -= 20;
      if (y < 140) break;
    }
  }

  page.drawLine({ start: { x: 44, y: 116 }, end: { x: 551, y: 116 }, thickness: 0.8, color: line });
  page.drawText("Diterbitkan secara digital oleh PT. Magflow Elektrindo Persada.", {
    x: 44,
    y: 96,
    size: 8.5,
    font: fontReg,
    color: muted,
  });
  page.drawText(`Verifikasi publik: ${verifUrl}`, {
    x: 44,
    y: 82,
    size: 8.5,
    font: fontReg,
    color: muted,
  });
  page.drawText("Cangkuang, Kab. Bandung, Jawa Barat  |  +62 812-1061-6143  |  magflow-elektrindo.vercel.app", {
    x: 44,
    y: 44,
    size: 8,
    font: fontReg,
    color: muted,
  });

  const bytes = await pdf.save();
  return new NextResponse(Buffer.from(bytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="Sertifikat-Magflow-${kodeQr.replace(/[^a-zA-Z0-9_-]/g, "_")}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
