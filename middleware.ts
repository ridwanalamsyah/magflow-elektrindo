import { type NextRequest } from "next/server";
import { perbaruiSesi } from "@/lib/cloudflare/middleware";

export async function middleware(request: NextRequest) {
  return perbaruiSesi(request);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|api/|favicon.ico|icons/|assets/|logo.svg|.*\\.(?:png|jpg|jpeg|svg|webp|pdf|glb|apk)$).*)",
  ],
};
