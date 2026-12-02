import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const RUTE_TERLINDUNGI_HP = [
  "/beranda",
  "/akun",
  "/absen",
  "/laporan",
  "/k3",
  "/menu",
  "/periksa",
  "/pengajuan",
  "/persetujuan",
  "/notifikasi",
  "/uji",
  "/bast",
  "/timesheet",
  "/padam",
  "/reimburse",
  "/jadwal",
  "/temuan",
  "/survei",
  "/alat",
  "/bantuan",
  "/absen-tim",
  "/mode-lapangan",
];

function butuhMasukHp(pathname: string): boolean {
  return RUTE_TERLINDUNGI_HP.some((r) => pathname === r || pathname.startsWith(`${r}/`));
}

function butuhMasukKantor(pathname: string): boolean {
  return pathname === "/kantor" || pathname.startsWith("/kantor/");
}

function butuhMasukPortal(pathname: string): boolean {
  return pathname === "/portal" || pathname.startsWith("/portal/");
}

/**
 * Menyegarkan sesi Supabase di setiap permintaan dan menegakkan batas akses 3 zona:
 * 1) Aplikasi HP teknisi (/beranda, /absen, dll.) -> /masuk
 * 2) Web Kantor (/kantor/*) -> /portal-masuk?tab=karyawan (klien dilarang masuk kantor)
 * 3) Portal Klien (/portal) -> /portal-masuk?tab=klien
 */
export async function perbaruiSesi(request: NextRequest) {
  let response = NextResponse.next({ request });
  const { pathname } = request.nextUrl;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // Mode uji lokal (.env.local belum diisi)
  if (!url || !key || url.includes("xxxxxxxxxxxx")) {
    if (butuhMasukHp(pathname) && !request.cookies.get("magflow_demo_session")) {
      const tujuan = request.nextUrl.clone();
      tujuan.pathname = "/masuk";
      return NextResponse.redirect(tujuan);
    }
    return response;
  }

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(daftar) {
        daftar.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        daftar.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  // Jangan taruh kode apa pun di antara createServerClient dan getUser().
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const jenisPortal = request.cookies.get("magflow_portal_jenis")?.value;

  if (butuhMasukHp(pathname)) {
    if (!user) {
      const tujuan = request.nextUrl.clone();
      tujuan.pathname = "/masuk";
      return NextResponse.redirect(tujuan);
    }
    if (jenisPortal === "klien") {
      const tujuan = request.nextUrl.clone();
      tujuan.pathname = "/portal";
      return NextResponse.redirect(tujuan);
    }
  }

  if (butuhMasukKantor(pathname)) {
    if (!user) {
      const tujuan = request.nextUrl.clone();
      tujuan.pathname = "/portal-masuk";
      tujuan.searchParams.set("tab", "karyawan");
      return NextResponse.redirect(tujuan);
    }
    if (jenisPortal === "klien") {
      const tujuan = request.nextUrl.clone();
      tujuan.pathname = "/portal";
      return NextResponse.redirect(tujuan);
    }
  }

  if (butuhMasukPortal(pathname) && !user) {
    const tujuan = request.nextUrl.clone();
    tujuan.pathname = "/portal-masuk";
    tujuan.searchParams.set("tab", "klien");
    return NextResponse.redirect(tujuan);
  }

  return response;
}
