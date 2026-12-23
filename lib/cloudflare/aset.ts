/** Berkas skrip halaman; nama foldernya memuat tanda kurung, mis. `app/(situs)/page-….js`. */
export const AWALAN_SKRIP = "/_next/static/chunks/app/";

/**
 * Menyajikan skrip halaman untuk segala bentuk penulisan alamatnya. Penyaji berkas Cloudflare mengalihkan `%28situs%29`
 * ke `(situs)`; bila ada perantara (proxy kantor, penyaring jaringan) yang selalu menulis ulang tanda kurung, pengalihan
 * itu berputar tanpa henti, skrip gagal dimuat, dan halaman memuat ulang sendiri. Di sini pengalihannya diikuti di server.
 */
export async function sajikanSkrip(request: Request, ambil: (r: Request) => Promise<Response>): Promise<Response> {
  let r = await ambil(request);
  for (let i = 0; i < 2 && r.status >= 301 && r.status <= 308; i++) {
    const tujuan = r.headers.get("location");
    const u = tujuan ? new URL(tujuan, request.url) : null;
    if (!u || !u.pathname.startsWith(AWALAN_SKRIP)) break;
    r = await ambil(new Request(u, request));
  }
  return r;
}
