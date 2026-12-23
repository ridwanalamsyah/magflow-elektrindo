import { NextResponse, type NextRequest } from "next/server";
import { NAMA_COOKIE_SESI, verifikasiJwt } from "@/lib/cloudflare/jwt";
import { kunciLayak } from "@/lib/cloudflare/rahasia";

/** Rute aplikasi lapangan versi web lama: kini hanya lewat Aplikasi Android. */
const RUTE_HP_LAMA = [
  "/masuk", "/beranda", "/akun", "/absen", "/absen-tim", "/laporan", "/k3", "/menu", "/periksa",
  "/pengajuan", "/persetujuan", "/notifikasi", "/uji", "/bast", "/timesheet", "/padam", "/reimburse",
  "/jadwal", "/temuan", "/survei", "/alat", "/bantuan", "/mode-lapangan", "/offline",
];

const cocok = (pathname: string, akar: string) => pathname === akar || pathname.startsWith(`${akar}/`);

/**
 * Saringan awal `/kantor/*`, `/portal/*`, dan `/investor/*`: tanpa cookie sesi langsung ke halaman masuk.
 * Tanda tangan ikut diperiksa di sini bila AUTH_SECRET terpasang. Pemeriksaan penuh (tanda tangan, sesi
 * dicabut, peran, dua langkah) selalu dilakukan `bacaKonteks` di setiap halaman dan rute.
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
  const rahasia = kunciLayak(process.env.AUTH_SECRET);
  const lolos = token ? (rahasia ? Boolean(await verifikasiJwt(token, rahasia)) : true) : false;

  if (!lolos) {
    const tujuan = request.nextUrl.clone();
    tujuan.pathname = "/portal-masuk";
    tujuan.search = `?tab=${butuhKantor ? "karyawan" : "klien"}`;
    return NextResponse.redirect(tujuan);
  }

  return NextResponse.next({ request });
}
