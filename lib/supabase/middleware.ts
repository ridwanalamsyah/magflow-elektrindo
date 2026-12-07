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
 * - /kantor/* hanya untuk akun karyawan internal (dicek dari tabel employees, bukan cookie).
 * - /portal/* hanya untuk akun yang masuk; isi dibatasi ke proyek klien di server.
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

  // Jangan taruh kode apa pun di antara createServerClient dan getUser().
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!butuhKantor && !butuhPortal) return response;

  const keMasuk = (tab: "karyawan" | "klien") => {
    const tujuan = request.nextUrl.clone();
    tujuan.pathname = "/portal-masuk";
    tujuan.search = `?tab=${tab}`;
    return NextResponse.redirect(tujuan);
  };
  if (!user) return keMasuk(butuhKantor ? "karyawan" : "klien");

  // RLS employees_select mengizinkan membaca baris diri sendiri.
  const { data: emp } = await supabase
    .from("employees")
    .select("jenis, aktif")
    .eq("auth_user_id", user.id)
    .maybeSingle();
  if (!emp?.aktif) return keMasuk(butuhKantor ? "karyawan" : "klien");

  if (butuhKantor) {
    const ke = (path: string) => {
      const tujuan = request.nextUrl.clone();
      tujuan.pathname = path;
      tujuan.search = "";
      return NextResponse.redirect(tujuan);
    };
    if (emp.jenis !== "internal") return ke("/portal");
    // Teknisi tanpa peran kantor bekerja lewat Aplikasi Android.
    const { data: peran } = await supabase.from("user_roles").select("role").eq("employee_id", (await supabase.rpc("me")).data);
    const kantor = (peran ?? []).some((p) => ["hse", "pm", "finance", "hr", "direktur"].includes(p.role as string));
    if (!kantor) return ke("/aplikasi");
  }
  return response;
}
