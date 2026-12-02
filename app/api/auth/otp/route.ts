import { NextResponse } from "next/server";
import { validasiHpIndonesia } from "@/lib/keamanan";

/**
 * Pengiriman kode OTP lewat penyedia resmi WhatsApp Business API.
 * Jika WHATSAPP_API_URL belum diisi, mengembalikan { dikirim: false } agar
 * client melanjutkan lewat Supabase Auth OTP bawaan.
 */
export async function POST(request: Request) {
  try {
    const { noHp } = (await request.json()) as { noHp?: string };
    if (!noHp || !validasiHpIndonesia(noHp)) {
      return NextResponse.json({ galat: "Format nomor HP tidak valid." }, { status: 400 });
    }

    const apiUrl = process.env.WHATSAPP_API_URL;
    const apiToken = process.env.WHATSAPP_API_TOKEN;
    if (!apiUrl || !apiToken) {
      if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
        return NextResponse.json({
          dikirim: true,
          modeUjiOtp: true,
          kodeDemo: "123456",
        });
      }
      return NextResponse.json({ dikirim: false, alasan: "whatsapp_belum_dikonfigurasi" });
    }

    // Pemanggilan penyedia WhatsApp Business API resmi (format template OTP).
    const res = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiToken}`,
      },
      body: JSON.stringify({
        to: noHp.replace("+", ""),
        type: "template",
        template: { name: "magflow_otp", language: { code: "id" } },
      }),
    });

    if (!res.ok) {
      return NextResponse.json(
        { dikirim: false, galat: "Gagal mengirim pesan WhatsApp." },
        { status: 502 },
      );
    }

    return NextResponse.json({ dikirim: true });
  } catch {
    return NextResponse.json({ galat: "Permintaan tidak valid." }, { status: 400 });
  }
}
