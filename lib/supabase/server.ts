import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/** Client Supabase untuk Server Component, Server Action, dan Route Handler. */
export async function buatClientServer() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(daftar) {
          try {
            daftar.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // Dipanggil dari Server Component: abaikan, middleware yang menyegarkan sesi.
          }
        },
      },
    },
  );
}
