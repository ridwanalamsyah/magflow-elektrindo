import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/** Rute aplikasi lapangan versi web lama: kini hanya lewat Aplikasi Android. */
const RUTE_HP_LAMA = [
  "/masuk", "/beranda", "/akun", "/absen", "/absen-tim", "/laporan", "/k3", "/menu", "/periksa",
  "/pengajuan", "/persetujuan", "/notifikasi", "/uji", "/bast", "/timesheet", "/padam", "/reimburse",
  "/jadwal", "/temuan", "/survei", "/alat", "/bantuan", "/mode-lapangan", "/offline",
];

const cocok = (pathname: string, akar: string) => pathname === akar || pathname.startsWith(`${akar}/`);

/**
 * Menyegarkan sesi dan menegakkan batas akses:
 * - /kantor/* dan /portal/* hanya untuk akun yang masuk; jenis akun dan peran dicek di server.
 */
export async function perbaruiSesi(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (RUTE_HP_LAMA.some((r) => cocok(pathname, r))) {
    const tujuan = request.nextUrl.clone();
    tujuan.pathname = pathname === "/masuk" ? "/portal-masuk" : "/aplikasi";
    tujuan.search = "";
    return NextResponse.redirect(tujuan);
  }

  let response = NextResponse.next({ request });
  const butuhKantor = cocok(pathname, "/kantor");
  const butuhPortal = cocok(pathname, "/portal");

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    if (butuhKantor || butuhPortal) {
      const tujuan = request.nextUrl.clone();
      tujuan.pathname = "/portal-masuk";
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

  // Jangan taruh kode apa pun di antara createServerClient dan getClaims().
  // getClaims memverifikasi JWT secara lokal (kunci ES256 dari JWKS, di-cache) dan menyegarkan sesi
  // bila kedaluwarsa, jadi tidak ada perjalanan ke server Auth pada setiap klik.
  const { data } = await supabase.auth.getClaims();
  const masuk = Boolean(data?.claims?.sub);

  if (!butuhKantor && !butuhPortal) return response;
  if (!masuk) {
    const tujuan = request.nextUrl.clone();
    tujuan.pathname = "/portal-masuk";
    tujuan.search = `?tab=${butuhKantor ? "karyawan" : "klien"}`;
    return NextResponse.redirect(tujuan);
  }
  // Jenis akun, status aktif, dan peran kantor dicek di server (konteksKantor / muatPortal),
  // yang mengalihkan ke /portal, /aplikasi, atau halaman masuk. Tidak diulang di sini supaya
  // tiap halaman tidak menunggu empat kueri tambahan dari edge.
  return response;
}
