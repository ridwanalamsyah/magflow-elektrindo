import { NextResponse, type NextRequest } from "next/server";
import { NAMA_COOKIE_SESI, verifikasiJwt } from "@/lib/cloudflare/jwt";

/** Rute aplikasi lapangan versi web lama: kini hanya lewat Aplikasi Android. */
const RUTE_HP_LAMA = [
  "/masuk", "/beranda", "/akun", "/absen", "/absen-tim", "/laporan", "/k3", "/menu", "/periksa",
  "/pengajuan", "/persetujuan", "/notifikasi", "/uji", "/bast", "/timesheet", "/padam", "/reimburse",
  "/jadwal", "/temuan", "/survei", "/alat", "/bantuan", "/mode-lapangan", "/offline",
];

const cocok = (pathname: string, akar: string) => pathname === akar || pathname.startsWith(`${akar}/`);

/**
 * Memverifikasi JWT cookie `magflow_sesi` secara lokal memakai Web Crypto (tanpa perjalanan jaringan)
 * dan melindungi halaman `/kantor/*`, `/portal/*`, serta `/investor/*`.
 */
export async function perbaruiSesi(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (RUTE_HP_LAMA.some((r) => cocok(pathname, r))) {
    const tujuan = request.nextUrl.clone();
    tujuan.pathname = pathname === "/masuk" ? "/portal-masuk" : "/aplikasi";
    tujuan.search = "";
    return NextResponse.redirect(tujuan);
  }

  const butuhKantor = cocok(pathname, "/kantor");
  const butuhPortal = cocok(pathname, "/portal") || cocok(pathname, "/investor");
  if (!butuhKantor && !butuhPortal) {
    return NextResponse.next({ request });
  }

  const token = request.cookies.get(NAMA_COOKIE_SESI)?.value;
  const rahasia =
    process.env.AUTH_SECRET ?? "magflow-dev-secret-cloudflare-lokal-minimal-32-byte";
  const klaim = token ? await verifikasiJwt(token, rahasia) : null;

  if (!klaim?.sub) {
    const tujuan = request.nextUrl.clone();
    tujuan.pathname = "/portal-masuk";
    tujuan.search = `?tab=${butuhKantor ? "karyawan" : "klien"}`;
    return NextResponse.redirect(tujuan);
  }

  return NextResponse.next({ request });
}
