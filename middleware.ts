import type { NextRequest } from "next/server";
import { perbaruiSesi } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  return perbaruiSesi(request);
}

export const config = {
  matcher: [
    // Lewati aset statis dan ikon.
    "/((?!_next/static|_next/image|favicon.ico|icons/|assets/|logo.svg|.*\\.(?:png|jpg|jpeg|svg|webp|pdf)$).*)",
  ],
};
