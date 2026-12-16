/**
 * Pembatas laju sederhana per kunci (IP + akun) untuk endpoint masuk.
 * Berjalan per instans server; Supabase Auth tetap menerapkan batasnya sendiri.
 */
const catatan = new Map<string, { n: number; sampai: number }>();

export function cekBatasLaju(kunci: string, maks = 8, jendelaMs = 10 * 60_000): boolean {
  const kini = Date.now();
  const c = catatan.get(kunci);
  if (!c || c.sampai < kini) {
    catatan.set(kunci, { n: 1, sampai: kini + jendelaMs });
    return true;
  }
  c.n += 1;
  return c.n <= maks;
}

export function ipDari(req: Request): string {
  return (
    req.headers.get("cf-connecting-ip")?.trim() ||
    (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() ||
    "lokal"
  );
}
