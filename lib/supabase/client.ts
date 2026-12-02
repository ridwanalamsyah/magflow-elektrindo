import { createBrowserClient } from "@supabase/ssr";

/** Client Supabase untuk komponen di browser (HP dan web). */
export function buatClientBrowser() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}
