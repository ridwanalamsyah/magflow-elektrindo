import { NextResponse, type NextRequest } from "next/server";
import { perbaruiSesi } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  // Tidak ada PWA: /masuk langsung diarahkan ke halaman masuk Panel Kantor & Portal Klien.
  if (request.nextUrl.pathname === "/masuk") {
    return NextResponse.redirect(new URL("/portal-masuk", request.url));
  }
  return perbaruiSesi(request);
}

export const config = {
  matcher: [
    // Lewati aset statis dan ikon.
    "/((?!_next/static|_next/image|favicon.ico|icons/|assets/|logo.svg|.*\\.(?:png|jpg|jpeg|svg|webp|pdf)$).*)",
  ],
};
