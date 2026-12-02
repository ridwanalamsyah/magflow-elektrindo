import type { NextRequest } from "next/server";
import { perbaruiSesi } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  return perbaruiSesi(request);
}

export const config = {
  matcher: [
    // Lewati aset statis, ikon, manifest, dan service worker.
    "/((?!_next/static|_next/image|favicon.ico|sw.js|manifest.webmanifest|icons/|logo.svg|.*\\.(?:png|jpg|jpeg|svg|webp)$).*)",
  ],
};
